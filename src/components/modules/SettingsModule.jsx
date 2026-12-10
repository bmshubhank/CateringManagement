import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, Download, Building2, Database } from 'lucide-react';
import { useCaterPro } from '../../context/CaterProContext';

export default function SettingsModule() {
  const {
    settings,
    customers,
    events,
    menuItems,
    orders,
    payments,
    updateSettings,
    resetDemoData,
    requestConfirm,
  } = useCaterPro();

  const [form, setForm] = useState(settings);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const validate = () => {
    const e = {};
    if (!form.businessName.trim()) e.businessName = 'Business name is required';
    if (!form.ownerName.trim()) e.ownerName = 'Owner name is required';
    if (!form.email.trim() || !form.email.includes('@')) e.email = 'Valid email is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    updateSettings({
      ...form,
      taxPercent: Number(form.taxPercent) || 0,
    });
  };

  const handleReset = () => {
    requestConfirm({
      title: 'Restore Default Demo Data?',
      message:
        'This will reset all customers, events, menu items, orders, payments, and settings back to the initial CaterPro demo dataset.',
      confirmLabel: 'Reset Data',
      onConfirm: () => resetDemoData(),
    });
  };

  const handleExportJson = () => {
    const payload = { settings, customers, events, menuItems, orders, payments };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `caterpro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Business Profile Settings */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-[#E8E4DC] p-6 space-y-5"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-[#E8E4DC]">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#1E2329]">
              Business & Invoice Settings
            </h2>
            <p className="text-xs text-[#5A6577]">
              Customize company branding, contact details, currency, and tax defaults shown on invoices
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">
              Business Name *
            </label>
            <input
              type="text"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
            />
            {errors.businessName && (
              <p className="text-xs text-rose-600 mt-1">{errors.businessName}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">
              Owner / Manager Name *
            </label>
            <input
              type="text"
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
            />
            {errors.ownerName && <p className="text-xs text-rose-600 mt-1">{errors.ownerName}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">Role / Title</label>
            <input
              type="text"
              value={form.ownerRole}
              onChange={(e) => setForm({ ...form, ownerRole: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">Email *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
            />
            {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">
              Business Address
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">
              GST / Tax Registration No.
            </label>
            <input
              type="text"
              value={form.gstNumber}
              onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">Currency</label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white"
              >
                <option value="₹">INR (₹)</option>
                <option value="$">USD ($)</option>
                <option value="€">EUR (€)</option>
                <option value="£">GBP (£)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Default Tax (%)
              </label>
              <input
                type="number"
                min="0"
                max="30"
                value={form.taxPercent}
                onChange={(e) => setForm({ ...form, taxPercent: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E4DC]"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E8E4DC] flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Save className="w-4 h-4" />
            Save Settings
          </button>
        </div>
      </form>

      {/* LocalStorage Data Controls */}
      <div className="bg-white rounded-2xl border border-[#E8E4DC] p-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#E8E4DC]">
          <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#1E2329]">
              LocalStorage Persistence & Demo Controls
            </h3>
            <p className="text-xs text-[#5A6577]">
              All changes are automatically persisted locally in your browser
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          {[
            { label: 'Events', count: events.length },
            { label: 'Customers', count: customers.length },
            { label: 'Dishes', count: menuItems.length },
            { label: 'Orders', count: orders.length },
            { label: 'Payments', count: payments.length },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC]"
            >
              <p className="font-display text-xl font-extrabold text-[#1E2329]">{stat.count}</p>
              <p className="text-[11px] font-semibold text-[#5A6577]">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] hover:bg-[#F0ECE3] text-xs font-semibold text-[#1E2329]"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            Export Backup JSON
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Demo Data
          </button>
        </div>
      </div>
    </div>
  );
}
