import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  Edit2,
  Trash2,
  History,
  Users,
  CalendarDays,
} from 'lucide-react';
import { useCaterPro } from '../../context/CaterProContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Modal, StatusBadge, EmptyState } from '../ui/CommonUI';

const EMPTY_CUSTOMER = {
  fullName: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
};

export default function CustomersModule({ autoOpenCreate, onClearAutoOpen }) {
  const {
    customers,
    events,
    orders,
    settings,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    getCustomerDependencies,
    requestConfirm,
  } = useCaterPro();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CUSTOMER);
  const [errors, setErrors] = useState({});
  const [historyCustomer, setHistoryCustomer] = useState(null);

  useEffect(() => {
    if (autoOpenCreate) {
      openCreateModal();
      onClearAutoOpen?.();
    }
  }, [autoOpenCreate]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_CUSTOMER);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (c) => {
    setEditingId(c.id);
    setForm({
      fullName: c.fullName,
      phone: c.phone,
      email: c.email,
      address: c.address,
      notes: c.notes || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const customerSummaries = useMemo(() => {
    return customers.map((c) => {
      const custEvents = events.filter((e) => e.customerId === c.id);
      const custOrders = orders.filter((o) => o.customerId === c.id);
      const totalSpent = custOrders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
      return {
        ...c,
        bookingsCount: custEvents.length,
        ordersCount: custOrders.length,
        totalSpent,
      };
    });
  }, [customers, events, orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customerSummaries;
    return customerSummaries.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
    );
  }, [customerSummaries, search]);

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (!form.phone.trim() || form.phone.trim().length < 7) e.phone = 'Valid phone number required';
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = 'Enter a valid email address';
    }
    if (!form.address.trim()) e.address = 'Address is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    if (editingId) {
      updateCustomer(editingId, form);
    } else {
      addCustomer(form);
    }
    setModalOpen(false);
  };

  const handleDelete = (c) => {
    const { linkedEvents, linkedOrders } = getCustomerDependencies(c.id);
    if (linkedEvents.length > 0 || linkedOrders.length > 0) {
      requestConfirm({
        title: 'Cannot Delete Customer',
        infoOnly: true,
        confirmLabel: 'Understood',
        message: `"${c.fullName}" currently has ${linkedEvents.length} linked event(s) and ${linkedOrders.length} linked catering order(s). To prevent orphaned records and preserve financial history, delete or reassign those events and orders first.`,
      });
      return;
    }

    requestConfirm({
      title: 'Delete Customer?',
      message: `Remove "${c.fullName}" from your customer directory? This action cannot be undone.`,
      onConfirm: () => deleteCustomer(c.id),
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1E2329]">Customer Directory</h2>
          <p className="text-xs text-[#5A6577] mt-0.5">
            Track client contact records, preferences, and lifetime catering bookings
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-[#E8E4DC] p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8B95A5] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, phone, email, or city..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Customers Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers found"
          description="Add a new client or refine your search query."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Add Customer
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-[#E8E4DC] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-[#E8E4DC] text-[11px] font-bold uppercase tracking-wider text-[#5A6577]">
                  <th className="py-3.5 px-5">Customer</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Address</th>
                  <th className="py-3.5 px-4">Previous Bookings</th>
                  <th className="py-3.5 px-4">Total Value</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F2EC] text-sm">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAF8F5]/70 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {c.fullName
                            .split(' ')
                            .map((p) => p[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-[#1E2329]">{c.fullName}</p>
                          <p className="text-xs text-[#8B95A5]">{c.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs space-y-0.5">
                      <p className="flex items-center gap-1.5 text-[#1E2329] font-medium">
                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                        {c.phone}
                      </p>
                      <p className="flex items-center gap-1.5 text-[#5A6577]">
                        <Mail className="w-3.5 h-3.5 text-orange-500" />
                        {c.email}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5A6577] max-w-[220px]">
                      <span className="inline-flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#8B95A5] shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{c.address}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {c.bookingsCount} Events
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-sm text-[#1E2329]">
                      {formatCurrency(c.totalSpent, settings.currency)}
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setHistoryCustomer(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF8F5] hover:bg-emerald-50 border border-[#E8E4DC] text-xs font-semibold text-[#1E2329] hover:text-emerald-700"
                          title="View booking history"
                        >
                          <History className="w-3.5 h-3.5" />
                          History
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="p-1.5 rounded-lg text-[#5A6577] hover:text-orange-600 hover:bg-orange-50"
                          title="Edit customer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="p-1.5 rounded-lg text-[#5A6577] hover:text-rose-600 hover:bg-rose-50"
                          title="Delete customer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Customer Details' : 'Add New Customer'}
        subtitle="Store client contact details and dietary preferences"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g. Priya Deshpande"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              {errors.fullName && <p className="text-xs text-rose-600 mt-1">{errors.fullName}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98200 12345"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              {errors.phone && <p className="text-xs text-rose-600 mt-1">{errors.phone}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Email Address (optional)
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="priya@example.com"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">Address *</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Street, Area, City, PIN"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              {errors.address && <p className="text-xs text-rose-600 mt-1">{errors.address}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Preferences / Notes
              </label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Pure veg, corporate billing terms, VIP notes..."
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
            </div>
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
              className="px-5 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            >
              {editingId ? 'Save Customer' : 'Add Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer History Modal */}
      <Modal
        open={Boolean(historyCustomer)}
        onClose={() => setHistoryCustomer(null)}
        title={historyCustomer?.fullName || 'Customer History'}
        subtitle={historyCustomer ? `${historyCustomer.phone} • ${historyCustomer.email}` : ''}
      >
        {historyCustomer && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC]">
                <p className="text-[11px] font-bold uppercase text-[#8B95A5]">Bookings</p>
                <p className="font-display text-xl font-extrabold text-[#1E2329] mt-1">
                  {historyCustomer.bookingsCount}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC]">
                <p className="text-[11px] font-bold uppercase text-[#8B95A5]">Orders</p>
                <p className="font-display text-xl font-extrabold text-[#1E2329] mt-1">
                  {historyCustomer.ordersCount}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-[11px] font-bold uppercase text-emerald-700">Lifetime Spend</p>
                <p className="font-display text-xl font-extrabold text-emerald-800 mt-1">
                  {formatCurrency(historyCustomer.totalSpent, settings.currency)}
                </p>
              </div>
            </div>

            {historyCustomer.notes && (
              <div className="p-3.5 rounded-xl bg-orange-50/60 border border-orange-200 text-xs text-[#1E2329]">
                <span className="font-bold text-orange-700">Client Notes:</span>{' '}
                {historyCustomer.notes}
              </div>
            )}

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#8B95A5] mb-2">
                Event History
              </h4>
              {events.filter((e) => e.customerId === historyCustomer.id).length === 0 ? (
                <p className="text-xs text-[#5A6577] p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC]">
                  No events recorded for this customer yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {events
                    .filter((e) => e.customerId === historyCustomer.id)
                    .map((evt) => (
                      <div
                        key={evt.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC]"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#1E2329]">{evt.name}</p>
                          <p className="text-xs text-[#5A6577] flex items-center gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="w-3 h-3 text-emerald-600" />
                              {formatDate(evt.date)}
                            </span>
                            <span>• {evt.guests} guests</span>
                          </p>
                        </div>
                        <StatusBadge status={evt.status} />
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
