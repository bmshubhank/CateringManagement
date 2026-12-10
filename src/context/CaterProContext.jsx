import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_SETTINGS,
  INITIAL_CUSTOMERS,
  INITIAL_EVENTS,
  INITIAL_MENU_ITEMS,
  INITIAL_ORDERS,
  INITIAL_PAYMENTS,
  SAMPLE_MENU_ITEMS,
} from '../data/initialData';
import {
  generateId,
  computeOrderFinancials,
  getEventEndTime,
  getEventStartTime,
  normalizePhoneNumber,
  timeRangesOverlap,
} from '../utils/formatters';

const STORAGE_KEY = 'caterpro_store_v1';
const MENU_SCHEMA_VERSION = 2;

const CaterProContext = createContext(null);

function normalizeMenuItem(item) {
  const legacyMealTypes = {
    Starters: 'Evening Snacks',
    Snacks: 'Evening Snacks',
    'Main Course': 'Lunch',
  };
  const mealType = item.mealType || legacyMealTypes[item.category] || item.category || 'Lunch';
  const isVeg =
    item.isVeg !== undefined
      ? Boolean(item.isVeg)
      : !['Non-Vegetarian', 'Non-Veg'].includes(item.foodType);
  return {
    ...item,
    name: String(item.name || 'Unnamed Dish'),
    category: item.category || mealType,
    mealType,
    foodType: isVeg ? 'Vegetarian' : 'Non-Vegetarian',
    isVeg,
    pricePerPerson: Number(item.pricePerPerson) || 0,
    available: item.available !== false,
    description: item.description || '',
    imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : '',
  };
}

function loadInitialState() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Stored CaterPro data is not an object.');
      }
      const savedMenu = Array.isArray(parsed.menuItems)
        ? parsed.menuItems
            .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
            .map(normalizeMenuItem)
        : [];
      const menuItems =
        (Number(parsed.menuSchemaVersion) || 0) < MENU_SCHEMA_VERSION && savedMenu.length > 0
          ? [
              ...savedMenu,
              ...SAMPLE_MENU_ITEMS.filter(
                (sample) =>
                  !savedMenu.some(
                    (item) =>
                      item.id === sample.id ||
                      item.name.trim().toLowerCase() === sample.name.toLowerCase()
                  )
              ),
            ]
          : savedMenu;
      return {
        customers: Array.isArray(parsed.customers) ? parsed.customers : [],
        events: Array.isArray(parsed.events) ? parsed.events : [],
        menuItems,
        menuSchemaVersion: MENU_SCHEMA_VERSION,
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        payments: Array.isArray(parsed.payments) ? parsed.payments : [],
        settings:
          parsed.settings && typeof parsed.settings === 'object'
            ? { ...DEFAULT_SETTINGS, ...parsed.settings }
            : DEFAULT_SETTINGS,
      };
    }
  } catch (err) {
    console.error('Failed to read localStorage:', err);
  }
  if (raw) {
    return {
      customers: [],
      events: [],
      menuItems: [],
      menuSchemaVersion: MENU_SCHEMA_VERSION,
      orders: [],
      payments: [],
      settings: DEFAULT_SETTINGS,
    };
  }
  return {
    customers: INITIAL_CUSTOMERS,
    events: INITIAL_EVENTS,
    menuItems: [...INITIAL_MENU_ITEMS, ...SAMPLE_MENU_ITEMS].map(normalizeMenuItem),
    menuSchemaVersion: MENU_SCHEMA_VERSION,
    orders: INITIAL_ORDERS,
    payments: INITIAL_PAYMENTS,
    settings: DEFAULT_SETTINGS,
  };
}

function findEventConflicts(events, date, startTime, endTime, excludeEventId = null) {
  if (!date) return [];
  return events.filter((event) => {
    if (
      event.date !== date ||
      event.status === 'Cancelled' ||
      event.status === 'Completed' ||
      event.id === excludeEventId
    ) {
      return false;
    }
    return timeRangesOverlap(
      startTime,
      endTime,
      getEventStartTime(event),
      getEventEndTime(event)
    );
  });
}

function isValidEventTimeRange(startTime, endTime) {
  const validTime = (time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time || '');
  return validTime(startTime) && validTime(endTime) && endTime > startTime;
}

function upsertEventCustomer(customers, eventData, existingEvent) {
  const phone = String(eventData.customerPhone || '').trim();
  const normalizedPhone = normalizePhoneNumber(phone);
  const matchedCustomer =
    customers.find(
      (customer) =>
        normalizedPhone && normalizePhoneNumber(customer.phone) === normalizedPhone
    ) || customers.find((customer) => customer.id === existingEvent?.customerId);

  if (matchedCustomer) {
    const customer = {
      ...matchedCustomer,
      fullName: eventData.customerName.trim(),
      phone,
      email: String(eventData.customerEmail || '').trim(),
    };
    return {
      customer,
      customers: customers.map((item) => (item.id === customer.id ? customer : item)),
    };
  }

  const customer = {
    id: generateId('CUST'),
    fullName: eventData.customerName.trim(),
    phone,
    email: String(eventData.customerEmail || '').trim(),
    address: '',
    notes: '',
    createdAt: new Date().toISOString().slice(0, 10),
  };
  return { customer, customers: [customer, ...customers] };
}

export function CaterProProvider({ children }) {
  const [store, setStore] = useState(loadInitialState);
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [storageReady, setStorageReady] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return true;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && typeof parsed === 'object' && !Array.isArray(parsed));
    } catch (error) {
      console.error('Unable to validate stored CaterPro data:', error);
      return false;
    }
  });

  useEffect(() => {
    if (!storageReady) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
    }
  }, [store, storageReady]);

  const notify = useCallback((message, type = 'success') => {
    if (type !== 'error') setStorageReady(true);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const requestConfirm = useCallback(
    ({ title, message, confirmLabel = 'Delete', infoOnly = false, onConfirm }) => {
      setConfirmState({ title, message, confirmLabel, infoOnly, onConfirm });
    },
    []
  );

  const closeConfirm = useCallback(() => {
    setConfirmState(null);
  }, []);

  // Customers CRUD
  const addCustomer = useCallback(
    (data) => {
      const newCustomer = {
        ...data,
        id: generateId('CUST'),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setStore((prev) => ({
        ...prev,
        customers: [newCustomer, ...prev.customers],
      }));
      notify(`Customer "${newCustomer.fullName}" added successfully.`);
      return newCustomer;
    },
    [notify]
  );

  const getCustomerDependencies = useCallback(
    (customerId) => {
      const linkedEvents = store.events.filter((e) => e.customerId === customerId);
      const linkedOrders = store.orders.filter((o) => o.customerId === customerId);
      return { linkedEvents, linkedOrders };
    },
    [store.events, store.orders]
  );

  const getEventDependencies = useCallback(
    (eventId) => {
      const linkedOrders = store.orders.filter((o) => o.eventId === eventId);
      const linkedOrderIds = new Set(linkedOrders.map((o) => o.id));
      const linkedPayments = store.payments.filter((p) => linkedOrderIds.has(p.orderId));
      return { linkedOrders, linkedPayments };
    },
    [store.orders, store.payments]
  );

  const updateCustomer = useCallback(
    (id, data) => {
      setStore((prev) => {
        const nextName = data.fullName?.trim();
        const customerOrderIds = new Set(
          prev.orders.filter((o) => o.customerId === id).map((o) => o.id)
        );
        return {
          ...prev,
          customers: prev.customers.map((c) => (c.id === id ? { ...c, ...data } : c)),
          events: prev.events.map((e) =>
            e.customerId === id
              ? {
                  ...e,
                  customerName: nextName || e.customerName,
                  customerPhone: data.phone || e.customerPhone,
                  customerEmail: data.email || '',
                }
              : e
          ),
          orders: prev.orders.map((o) =>
            o.customerId === id ? { ...o, customerName: nextName || o.customerName } : o
          ),
          payments: prev.payments.map((p) =>
            customerOrderIds.has(p.orderId)
              ? { ...p, customerName: nextName || p.customerName }
              : p
          ),
        };
      });
      notify('Customer details and linked records updated.');
    },
    [notify]
  );

  const deleteCustomer = useCallback(
    (id) => {
      const linkedEvents = store.events.filter((e) => e.customerId === id);
      const linkedOrders = store.orders.filter((o) => o.customerId === id);
      if (linkedEvents.length > 0 || linkedOrders.length > 0) {
        notify(
          `Cannot delete customer: ${linkedEvents.length} event(s) and ${linkedOrders.length} order(s) are linked.`,
          'error'
        );
        return false;
      }
      setStore((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
      }));
      notify('Customer record deleted.', 'info');
      return true;
    },
    [store.events, store.orders, notify]
  );

  // Events CRUD
  const addEvent = useCallback(
    (data) => {
      if (!isValidEventTimeRange(data.startTime, data.endTime)) {
        notify('Event end time must be later than its start time.', 'error');
        return null;
      }
      if (
        data.status !== 'Cancelled' &&
        data.status !== 'Completed' &&
        findEventConflicts(store.events, data.date, data.startTime, data.endTime).length > 0
      ) {
        notify('This event overlaps another active booking. Choose a different time.', 'error');
        return null;
      }

      const { customer, customers: updatedCustomers } = upsertEventCustomer(
        store.customers,
        data,
        null
      );
      const newEvent = {
        ...data,
        id: generateId('EVT'),
        customerId: customer.id,
        customerName: customer.fullName,
        customerPhone: customer.phone,
        customerEmail: customer.email,
        time: data.startTime,
        guests: Number(data.guests) || 0,
      };
      setStore((prev) => {
        const linkedOrderIds = new Set(
          prev.orders.filter((order) => order.customerId === customer.id).map((order) => order.id)
        );
        return {
          ...prev,
          customers: updatedCustomers,
          events: [
            newEvent,
            ...prev.events.map((event) =>
              event.customerId === customer.id
                ? {
                    ...event,
                    customerName: customer.fullName,
                    customerPhone: customer.phone,
                    customerEmail: customer.email,
                  }
                : event
            ),
          ],
          orders: prev.orders.map((order) =>
            order.customerId === customer.id
              ? { ...order, customerName: customer.fullName }
              : order
          ),
          payments: prev.payments.map((payment) =>
            linkedOrderIds.has(payment.orderId)
              ? { ...payment, customerName: customer.fullName }
              : payment
          ),
        };
      });
      notify(`Event "${newEvent.name}" scheduled.`);
      return newEvent;
    },
    [notify, store.customers, store.events]
  );

  const updateEvent = useCallback(
    (id, data) => {
      const existingEvent = store.events.find((event) => event.id === id);
      if (!existingEvent) {
        notify('Cannot update an event that no longer exists.', 'error');
        return false;
      }
      if (!isValidEventTimeRange(data.startTime, data.endTime)) {
        notify('Event end time must be later than its start time.', 'error');
        return false;
      }
      if (
        data.status !== 'Cancelled' &&
        data.status !== 'Completed' &&
        findEventConflicts(store.events, data.date, data.startTime, data.endTime, id).length > 0
      ) {
        notify('This event overlaps another active booking. Choose a different time.', 'error');
        return false;
      }

      const { customer } = upsertEventCustomer(store.customers, data, existingEvent);
      setStore((prev) => {
        const currentEvent = prev.events.find((event) => event.id === id);
        if (!currentEvent) return prev;
        const customers = prev.customers.some((item) => item.id === customer.id)
          ? prev.customers.map((item) => (item.id === customer.id ? customer : item))
          : [customer, ...prev.customers];
        const updatedEvent = {
          ...currentEvent,
          ...data,
          id,
          customerId: customer.id,
          customerName: customer.fullName,
          customerPhone: customer.phone,
          customerEmail: customer.email,
          time: data.startTime,
          guests: Number(data.guests ?? currentEvent.guests),
        };
        const nextOrders = prev.orders.map((order) => {
          if (order.eventId !== id && order.customerId !== customer.id) return order;
          return {
            ...order,
            ...(order.eventId === id
              ? {
                  eventName: updatedEvent.name,
                  eventDate: updatedEvent.date,
                  eventStartTime: updatedEvent.startTime,
                  eventEndTime: updatedEvent.endTime,
                  eventLocation: updatedEvent.location,
                  customerId: customer.id,
                }
              : {}),
            customerName: customer.fullName,
          };
        });
        const nextEvents = prev.events.map((event) =>
          event.id === id
            ? updatedEvent
            : event.customerId === customer.id
            ? {
                ...event,
                customerName: customer.fullName,
                customerPhone: customer.phone,
                customerEmail: customer.email,
              }
            : event
        );
        const nextCustomers =
          currentEvent.customerId && currentEvent.customerId !== customer.id
            ? customers.filter(
                (item) =>
                  item.id !== currentEvent.customerId ||
                  nextEvents.some((event) => event.customerId === item.id) ||
                  nextOrders.some((order) => order.customerId === item.id)
              )
            : customers;
        const linkedOrderIds = new Set(
          nextOrders
            .filter(
              (order, index) =>
                order !== prev.orders[index] && order.customerId === customer.id
            )
            .map((order) => order.id)
        );
        return {
          ...prev,
          customers: nextCustomers,
          events: nextEvents,
          orders: nextOrders,
          payments: prev.payments.map((p) =>
            linkedOrderIds.has(p.orderId) ? { ...p, customerName: customer.fullName } : p
          ),
        };
      });
      notify('Event details and linked orders updated.');
      return true;
    },
    [notify, store.customers, store.events]
  );

  const deleteEvent = useCallback(
    (id) => {
      const linkedOrders = store.orders.filter((o) => o.eventId === id);
      if (linkedOrders.length > 0) {
        notify(
          `Cannot delete event: ${linkedOrders.length} catering order(s) are linked to this event.`,
          'error'
        );
        return false;
      }
      setStore((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== id),
      }));
      notify('Event removed.', 'info');
      return true;
    },
    [store.orders, notify]
  );

  // Menu Items CRUD
  const addMenuItem = useCallback(
    (data) => {
      const newItem = normalizeMenuItem({
        ...data,
        id: generateId('MENU'),
      });
      setStore((prev) => ({
        ...prev,
        menuItems: [newItem, ...prev.menuItems],
      }));
      notify(`"${newItem.name}" added to menu.`);
      return newItem;
    },
    [notify]
  );

  const updateMenuItem = useCallback(
    (id, data) => {
      setStore((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((m) =>
          m.id === id
            ? normalizeMenuItem({ ...m, ...data })
            : m
        ),
      }));
      notify('Menu item updated.');
    },
    [notify]
  );

  const deleteMenuItem = useCallback(
    (id) => {
      setStore((prev) => ({
        ...prev,
        menuItems: prev.menuItems.filter((m) => m.id !== id),
      }));
      notify('Menu item deleted.', 'info');
    },
    [notify]
  );

  // Orders CRUD
  const addOrder = useCallback(
    (data, initialAdvance = 0) => {
      const orderId = generateId('ORD');
      const newOrder = {
        ...data,
        id: orderId,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      const extraPayments = [];
      const adv = Number(initialAdvance);
      if (!Number.isFinite(adv) || adv < 0) {
        notify('Initial advance cannot be negative or invalid.', 'error');
        return null;
      }
      if (adv > 0) {
        if (newOrder.status === 'Cancelled') {
          notify('Cannot record an advance for a cancelled order.', 'error');
          return null;
        }
        if (adv > (Number(newOrder.totalAmount) || 0)) {
          notify('Initial advance cannot exceed total order amount.', 'error');
          return null;
        }
        extraPayments.push({
          id: generateId('PAY'),
          orderId,
          customerName: newOrder.customerName,
          amount: adv,
          date: new Date().toISOString().slice(0, 10),
          method: data.paymentMethod || 'UPI',
          type: adv >= newOrder.totalAmount ? 'Final Settlement' : 'Advance',
          note: 'Initial booking advance',
        });
      }

      setStore((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        payments: [...extraPayments, ...prev.payments],
      }));
      notify(`Order ${orderId} created successfully.`);
      return newOrder;
    },
    [notify]
  );

  const updateOrder = useCallback(
    (id, data) => {
      const order = store.orders.find((item) => item.id === id);
      if (!order) {
        notify('Cannot update an order that no longer exists.', 'error');
        return false;
      }
      const financials = computeOrderFinancials(order, store.payments);
      if ((Number(data.totalAmount) || 0) < financials.amountPaid) {
        notify('Order total cannot be less than payments already received.', 'error');
        return false;
      }
      setStore((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === id ? { ...o, ...data } : o)),
        payments: prev.payments.map((payment) =>
          payment.orderId === id
            ? { ...payment, customerName: data.customerName || payment.customerName }
            : payment
        ),
      }));
      notify('Order updated.');
      return true;
    },
    [notify, store.orders, store.payments]
  );

  const updateOrderStatus = useCallback(
    (id, status) => {
      setStore((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === id ? { ...o, status } : o)),
      }));
      notify(`Order ${id} marked as ${status}.`);
    },
    [notify]
  );

  const deleteOrder = useCallback(
    (id) => {
      const linkedPayments = store.payments.filter((payment) => payment.orderId === id);
      if (linkedPayments.length > 0) {
        notify(
          `Cannot delete order ${id}: it has ${linkedPayments.length} payment record(s). Cancel the order to preserve its payment history.`,
          'error'
        );
        return false;
      }
      setStore((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.id !== id),
      }));
      notify(`Order ${id} deleted.`, 'info');
      return true;
    },
    [notify, store.payments]
  );

  // Payments CRUD
  const addPayment = useCallback(
    (data) => {
      const amt = Number(data.amount);
      if (!Number.isFinite(amt) || amt <= 0) {
        notify('Payment amount must be greater than zero.', 'error');
        return null;
      }

      const targetOrder = store.orders.find((o) => o.id === data.orderId);
      if (!targetOrder || targetOrder.status === 'Cancelled') {
        notify('Cannot record payment for a missing or cancelled order.', 'error');
        return null;
      }

      const fin = computeOrderFinancials(targetOrder, store.payments);
      if (amt > fin.remainingAmount) {
        notify(
          `Payment exceeds remaining balance (${store.settings.currency}${fin.remainingAmount.toLocaleString(
            'en-IN'
          )}).`,
          'error'
        );
        return null;
      }

      const newPayment = {
        ...data,
        id: generateId('PAY'),
        amount: amt,
        date: data.date || new Date().toISOString().slice(0, 10),
        transactionReference: String(data.transactionReference || '').trim(),
      };
      setStore((prev) => ({
        ...prev,
        payments: [newPayment, ...prev.payments],
      }));
      notify(
        `Payment of ${store.settings.currency}${newPayment.amount.toLocaleString('en-IN')} recorded.`
      );
      return newPayment;
    },
    [notify, store.orders, store.payments, store.settings.currency]
  );

  const deletePayment = useCallback(
    (id) => {
      setStore((prev) => ({
        ...prev,
        payments: prev.payments.filter((p) => p.id !== id),
      }));
      notify('Payment record removed.', 'info');
    },
    [notify]
  );

  // Public customer booking form submission
  const submitPublicBooking = useCallback(
    (booking) => {
      return addEvent({
        name: booking.eventName.trim(),
        customerName: booking.fullName.trim(),
        customerPhone: booking.phone.trim(),
        customerEmail: String(booking.email || '').trim(),
        type: booking.eventType,
        date: booking.eventDate,
        startTime: booking.startTime || booking.eventTime || '19:00',
        endTime: booking.endTime || '23:00',
        location: booking.location.trim(),
        guests: Number(booking.guests) || 50,
        specialRequirements: String(booking.specialRequirements || '').trim(),
        status: 'Upcoming',
      });
    },
    [addEvent]
  );

  // Only return active events whose booked time range intersects the requested range.
  const getDateConflicts = useCallback(
    (date, startTime, endTime, excludeEventId = null) => {
      if (!startTime || !endTime) {
        return store.events.filter(
          (event) =>
            event.date === date &&
            event.status !== 'Cancelled' &&
            event.status !== 'Completed' &&
            event.id !== excludeEventId
        );
      }
      return findEventConflicts(store.events, date, startTime, endTime, excludeEventId);
    },
    [store.events]
  );

  // Settings & Data Management
  const updateSettings = useCallback(
    (newSettings) => {
      setStore((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...newSettings },
      }));
      notify('Business settings saved.');
    },
    [notify]
  );

  const resetDemoData = useCallback(() => {
    const fresh = {
      customers: INITIAL_CUSTOMERS,
      events: INITIAL_EVENTS,
      menuItems: [...INITIAL_MENU_ITEMS, ...SAMPLE_MENU_ITEMS].map(normalizeMenuItem),
      menuSchemaVersion: MENU_SCHEMA_VERSION,
      orders: INITIAL_ORDERS,
      payments: INITIAL_PAYMENTS,
      settings: DEFAULT_SETTINGS,
    };
    setStore(fresh);
    setStorageReady(true);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    notify('Demo data restored to defaults.', 'info');
  }, [notify]);

  const value = {
    ...store,
    toasts,
    notify,
    dismissToast,
    confirmState,
    requestConfirm,
    closeConfirm,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addEvent,
    updateEvent,
    deleteEvent,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    addOrder,
    updateOrder,
    updateOrderStatus,
    deleteOrder,
    addPayment,
    deletePayment,
    submitPublicBooking,
    getDateConflicts,
    getCustomerDependencies,
    getEventDependencies,
    updateSettings,
    resetDemoData,
  };

  return <CaterProContext.Provider value={value}>{children}</CaterProContext.Provider>;
}

export function useCaterPro() {
  const ctx = useContext(CaterProContext);
  if (!ctx) throw new Error('useCaterPro must be used inside CaterProProvider');
  return ctx;
}
