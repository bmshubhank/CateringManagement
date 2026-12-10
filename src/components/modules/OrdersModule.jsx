import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Search,
  ClipboardList,
  FileText,
  Edit2,
  Trash2,
  Check,
  Calculator,
} from 'lucide-react';
import { useCaterPro } from '../../context/CaterProContext';
import { computeOrderFinancials, formatCurrency, formatDate } from '../../utils/formatters';
import { Modal, StatusBadge, EmptyState } from '../ui/CommonUI';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Completed', 'Cancelled'];

export default function OrdersModule({
  autoOpenCreate,
  onClearAutoOpen,
  onOpenInvoice,
}) {
  const {
    orders,
    customers,
    events,
    menuItems,
    payments,
    settings,
    addOrder,
    updateOrder,
    updateOrderStatus,
    deleteOrder,
    requestConfirm,
  } = useCaterPro();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    customerId: '',
    eventId: '',
    guestCount: '100',
    selectedItemIds: [],
    taxPercent: String(settings.taxPercent ?? 5),
    status: 'Pending',
    notes: '',
    initialAdvance: '',
    paymentMethod: 'UPI',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (autoOpenCreate) {
      openCreateModal();
      onClearAutoOpen?.();
    }
  }, [autoOpenCreate]);

  const openCreateModal = () => {
    const firstEvent = events.find((e) => e.status !== 'Cancelled') || events[0];

    setEditingId(null);
    setForm({
      customerId: firstEvent?.customerId || '',
      eventId: firstEvent?.id || '',
      guestCount: String(firstEvent?.guests || 100),
      selectedItemIds: menuItems.filter((m) => m.available).slice(0, 3).map((m) => m.id),
      taxPercent: String(settings.taxPercent ?? 5),
      status: 'Pending',
      notes: '',
      initialAdvance: '',
      paymentMethod: 'UPI',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (order) => {
    setEditingId(order.id);
    setForm({
      customerId: order.customerId || '',
      eventId: order.eventId || '',
      guestCount: String(order.guestCount),
      selectedItemIds: order.items.map((i, index) => i.menuItemId || `${order.id}-ITEM-${index}`),
      taxPercent: String(order.taxPercent ?? 0),
      status: order.status,
      notes: order.notes || '',
      initialAdvance: '',
      paymentMethod: 'UPI',
    });
    setErrors({});
    setModalOpen(true);
  };

  // Live bill calculations
  const billPreview = useMemo(() => {
    const existingOrder = orders.find((order) => order.id === editingId);
    const selectedItems = form.selectedItemIds
      .map((id) => {
        const currentItem = menuItems.find((item) => item.id === id);
        if (currentItem) return currentItem;
        const savedItem = existingOrder?.items.find(
          (item, index) => item.menuItemId === id || `${existingOrder.id}-ITEM-${index}` === id
        );
        if (!savedItem) return null;
        const isVeg =
          savedItem.isVeg !== undefined
            ? Boolean(savedItem.isVeg)
            : savedItem.foodType !== 'Non-Vegetarian';
        return {
          ...savedItem,
          id,
          menuItemId: id,
          mealType: savedItem.mealType || savedItem.category || 'Archived dish',
          foodType: savedItem.foodType || (isVeg ? 'Vegetarian' : 'Non-Vegetarian'),
          isVeg,
          available: false,
        };
      })
      .filter(Boolean);
    const perPlateCost = selectedItems.reduce((sum, m) => sum + (Number(m.pricePerPerson) || 0), 0);
    const guests = Math.max(0, Number(form.guestCount) || 0);
    const subtotal = perPlateCost * guests;
    const taxPct = Math.max(0, Number(form.taxPercent) || 0);
    const taxAmount = Math.round((subtotal * taxPct) / 100);
    const totalAmount = subtotal + taxAmount;
    return { selectedItems, perPlateCost, guests, subtotal, taxPct, taxAmount, totalAmount };
  }, [form.selectedItemIds, form.guestCount, form.taxPercent, menuItems, orders, editingId]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => {
        const matchesStatus = statusFilter === 'All' || o.status === statusFilter;
        const matchesSearch =
          !q ||
          o.id.toLowerCase().includes(q) ||
          o.eventName.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [orders, search, statusFilter]);

  const toggleMenuItem = (id) => {
    setForm((prev) => {
      const exists = prev.selectedItemIds.includes(id);
      return {
        ...prev,
        selectedItemIds: exists
          ? prev.selectedItemIds.filter((x) => x !== id)
          : [...prev.selectedItemIds, id],
      };
    });
  };

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === form.eventId) || null,
    [events, form.eventId]
  );

  const handleEventChange = (eventId) => {
    const evt = events.find((e) => e.id === eventId);
    setForm((prev) => ({
      ...prev,
      eventId,
      customerId: evt?.customerId || '',
      guestCount: evt ? String(evt.guests) : prev.guestCount,
    }));
  };

  const validate = () => {
    const e = {};
    if (!form.eventId) e.eventId = 'Select an event';
    if (!form.guestCount || Number(form.guestCount) <= 0) e.guestCount = 'Enter valid guest count';
    if (form.selectedItemIds.length === 0) e.items = 'Select at least one menu item';
    if (!editingId && form.initialAdvance !== '') {
      const adv = Number(form.initialAdvance);
      if (!Number.isFinite(adv) || adv < 0) {
        e.initialAdvance = 'Advance cannot be negative';
      } else if (adv > billPreview.totalAmount) {
        e.initialAdvance = 'Advance cannot exceed total order amount';
      }
    }
    if (editingId) {
      const existingOrder = orders.find((o) => o.id === editingId);
      if (existingOrder) {
        const fin = computeOrderFinancials(existingOrder, payments);
        if (billPreview.totalAmount < fin.amountPaid) {
          e.items = `Order total (${formatCurrency(
            billPreview.totalAmount,
            settings.currency
          )}) cannot be less than already paid amount (${formatCurrency(
            fin.amountPaid,
            settings.currency
          )}).`;
        }
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = (ev) => {
    ev.preventDefault();
    if (!validate()) return;

    const evt = events.find((e) => e.id === form.eventId);
    const cust = customers.find((c) => c.id === evt?.customerId);

    const payload = {
      customerId: evt?.customerId || '',
      customerName: cust?.fullName || evt?.customerName || 'Client',
      eventId: form.eventId,
      eventName: evt?.name || 'Catering Event',
      eventDate: evt?.date || '',
      eventStartTime: evt ? evt.startTime || evt.time || '' : '',
      eventEndTime: evt?.endTime || '',
      eventLocation: evt?.location || '',
      guestCount: billPreview.guests,
      items: billPreview.selectedItems.map((m) => ({
        menuItemId: m.menuItemId || m.id,
        name: m.name,
        category: m.mealType || m.category,
        mealType: m.mealType || m.category,
        foodType: m.foodType || (m.isVeg === false ? 'Non-Vegetarian' : 'Vegetarian'),
        isVeg: m.isVeg !== false,
        pricePerPerson: m.pricePerPerson,
      })),
      perPlateCost: billPreview.perPlateCost,
      taxPercent: billPreview.taxPct,
      subtotal: billPreview.subtotal,
      taxAmount: billPreview.taxAmount,
      totalAmount: billPreview.totalAmount,
      status: form.status,
      notes: form.notes,
      paymentMethod: form.paymentMethod,
    };

    if (editingId) {
      updateOrder(editingId, payload);
      setModalOpen(false);
    } else {
      const created = addOrder(payload, Number(form.initialAdvance) || 0);
      if (created) {
        setModalOpen(false);
      }
    }
  };

  const handleDelete = (order) => {
    requestConfirm({
      title: `Delete Order ${order.id}?`,
      message: `Delete order ${order.id} for "${order.eventName}"? Orders with payment records cannot be deleted so the payment history is preserved; cancel the order instead.`,
      onConfirm: () => deleteOrder(order.id),
    });
  };

  const groupedMenu = useMemo(() => {
    const groups = {};
    menuItems.forEach((m) => {
      const mealType = m.mealType || m.category || 'Other';
      if (!groups[mealType]) groups[mealType] = [];
      groups[mealType].push(m);
    });
    return groups;
  }, [menuItems]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1E2329]">
            Catering Order Management
          </h2>
          <p className="text-xs text-[#5A6577] mt-0.5">
            Build custom multi-course orders, auto-calculate per-plate bills, and generate PDF invoices
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create Catering Order
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-[#E8E4DC] p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8B95A5] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search orders by ID, event, or client..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['All', ...ORDER_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#FAF8F5] text-[#5A6577] border border-[#E8E4DC] hover:text-[#1E2329]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      {filteredOrders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No catering orders found"
          description="Create a new order by linking a customer, event, and menu items."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold"
            >
              Create Catering Order
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-[#E8E4DC] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-[#E8E4DC] text-[11px] font-bold uppercase tracking-wider text-[#5A6577]">
                  <th className="py-3.5 px-5">Order ID</th>
                  <th className="py-3.5 px-4">Event & Customer</th>
                  <th className="py-3.5 px-4">Dishes & Guests</th>
                  <th className="py-3.5 px-4">Total & Balance</th>
                  <th className="py-3.5 px-4">Order Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F2EC] text-sm">
                {filteredOrders.map((order) => {
                  const fin = computeOrderFinancials(order, payments);
                  return (
                    <tr key={order.id} className="hover:bg-[#FAF8F5]/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-bold text-emerald-700 text-xs">{order.id}</p>
                        <p className="text-[11px] text-[#8B95A5]">
                          {formatDate(order.eventDate || order.createdAt)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#1E2329]">{order.eventName}</p>
                        <p className="text-xs text-[#5A6577]">{order.customerName}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <p className="font-semibold text-[#1E2329]">
                          {order.items.length} dishes • {order.guestCount} guests
                        </p>
                        <p className="text-[#8B95A5] truncate max-w-[200px]">
                          {order.items.map((i) => i.name).join(', ')}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#1E2329]">
                          {formatCurrency(fin.totalAmount, settings.currency)}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <StatusBadge status={fin.paymentStatus} />
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={order.status}
                          onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                          className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-[#1E2329] focus:outline-none focus:border-emerald-500"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenInvoice(order)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold text-emerald-700 transition-colors"
                            title="Open Invoice"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            Invoice
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(order)}
                            className="p-1.5 rounded-lg text-[#5A6577] hover:text-orange-600 hover:bg-orange-50"
                            title="Edit order"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(order)}
                            className="p-1.5 rounded-lg text-[#5A6577] hover:text-rose-600 hover:bg-rose-50"
                            title="Delete order"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Order Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? `Edit Order ${editingId}` : 'Create Catering Order'}
        subtitle="Select an event, confirm guest count, and pick food items for automatic cost calculation"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Select Event *
              </label>
              <select
                value={form.eventId}
                onChange={(e) => handleEventChange(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white focus:outline-none focus:border-emerald-500"
              >
                <option value="">-- Select Event --</option>
                {events.map((evt) => (
                  <option key={evt.id} value={evt.id}>
                    {evt.name} ({formatDate(evt.date)}) — {evt.customerName}
                  </option>
                ))}
              </select>
              {selectedEvent && (
                <p className="text-xs text-[#5A6577] mt-1.5">
                  Client:{' '}
                  <span className="font-semibold text-[#1E2329]">
                    {selectedEvent.customerName}
                  </span>{' '}
                  • Venue: <span className="text-[#1E2329]">{selectedEvent.location}</span>
                </p>
              )}
              {errors.eventId && <p className="text-xs text-rose-600 mt-1">{errors.eventId}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Guest Count *
              </label>
              <input
                type="number"
                min="1"
                value={form.guestCount}
                onChange={(e) => setForm({ ...form, guestCount: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              {errors.guestCount && (
                <p className="text-xs text-rose-600 mt-1">{errors.guestCount}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                  Order Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white focus:outline-none focus:border-emerald-500"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6577] mb-1">GST / Tax %</label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={form.taxPercent}
                  onChange={(e) => setForm({ ...form, taxPercent: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Multi-Select Menu Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#5A6577]">
                Select Food Items ({form.selectedItemIds.length} selected) *
              </label>
              <span className="text-xs font-semibold text-emerald-700">
                Per Plate: {formatCurrency(billPreview.perPlateCost, settings.currency)}
              </span>
            </div>
            {errors.items && <p className="text-xs text-rose-600 mb-2">{errors.items}</p>}

            <div className="max-h-60 overflow-y-auto rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] p-3 space-y-3">
              {Object.entries(groupedMenu).map(([category, items]) => (
                <div key={category}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B95A5] mb-1.5">
                    {category}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {items.map((item) => {
                      const selected = form.selectedItemIds.includes(item.id);
                      const disabled = !item.available && !selected;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => toggleMenuItem(item.id)}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl border text-left text-xs transition-all ${
                            selected
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-2xs'
                              : disabled
                              ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                              : 'bg-white border-[#E8E4DC] hover:border-emerald-300 text-[#1E2329]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                selected
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-[#D6D0C4] bg-white'
                              }`}
                            >
                              {selected && <Check className="w-3 h-3" />}
                            </span>
                            <span className="min-w-0">
                              <span className="block font-semibold truncate">{item.name}</span>
                              <span className="block text-[10px] opacity-75 truncate">
                                {item.isVeg === false ? 'Non-Vegetarian' : 'Vegetarian'} •{' '}
                                {item.mealType || item.category}
                              </span>
                            </span>
                          </span>
                          <span className="font-bold ml-2 shrink-0">
                            {formatCurrency(item.pricePerPerson, settings.currency)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Automatic Bill Summary + Initial Advance */}
          <div className="rounded-xl bg-gradient-to-br from-[#FAF8F5] to-emerald-50/40 border border-[#E8E4DC] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-emerald-700">
                <Calculator className="w-4 h-4" />
                Automatic Cost Calculation
              </div>
              <p className="text-[#5A6577]">
                {formatCurrency(billPreview.perPlateCost, settings.currency)} / plate ×{' '}
                {billPreview.guests} guests ={' '}
                <span className="font-semibold text-[#1E2329]">
                  {formatCurrency(billPreview.subtotal, settings.currency)}
                </span>
              </p>
              <p className="text-[#5A6577]">
                Tax ({billPreview.taxPct}%):{' '}
                <span className="font-semibold text-[#1E2329]">
                  {formatCurrency(billPreview.taxAmount, settings.currency)}
                </span>
              </p>
              <div className="max-h-28 overflow-y-auto border-t border-[#E8E4DC] pt-2 mt-2 space-y-1">
                {billPreview.selectedItems.map((item) => (
                  <div key={item.id} className="flex justify-between gap-3 text-[#5A6577]">
                    <span className="truncate">
                      {item.name} <span className="text-[10px]">({item.foodType || (item.isVeg === false ? 'Non-Veg' : 'Veg')})</span>
                    </span>
                    <span className="shrink-0 font-semibold">
                      {formatCurrency(item.pricePerPerson, settings.currency)} / guest
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-base font-extrabold text-[#1E2329] pt-1">
                Total Order Amount: {formatCurrency(billPreview.totalAmount, settings.currency)}
              </p>
            </div>

            {!editingId && (
              <div className="space-y-2 bg-white p-3 rounded-xl border border-[#E8E4DC]">
                <label className="block text-xs font-semibold text-[#5A6577]">
                  Initial Advance Payment ({settings.currency}) — Optional
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    max={billPreview.totalAmount}
                    value={form.initialAdvance}
                    onChange={(e) => setForm({ ...form, initialAdvance: e.target.value })}
                    placeholder="e.g. 50000"
                    className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
                  />
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-[#E8E4DC] bg-white"
                  >
                    <option>UPI</option>
                    <option>Bank Transfer</option>
                    <option>Card</option>
                    <option>Cash</option>
                  </select>
                </div>
                {errors.initialAdvance && (
                  <p className="text-xs text-rose-600">{errors.initialAdvance}</p>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">
              Kitchen / Service Notes
            </label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Staffing instructions, serving schedule..."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[#E8E4DC]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-semibold rounded-xl border border-[#E8E4DC] text-[#5A6577] hover:bg-[#FAF8F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold rounded-xl bg-orange-600 hover:bg-orange-700 text-white shadow-sm"
            >
              {editingId ? 'Update Order' : 'Create Order'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
