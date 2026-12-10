import React from 'react';
import { Printer, X, ChefHat, Phone, Mail, MapPin, CheckCircle2 } from 'lucide-react';
import { useCaterPro } from '../../context/CaterProContext';
import {
  computeOrderFinancials,
  formatCurrency,
  formatDate,
  formatTimeRange,
} from '../../utils/formatters';

export default function InvoiceModal({ order, onClose }) {
  const { customers, events, payments, settings } = useCaterPro();

  if (!order) return null;

  const customer = customers.find((c) => c.id === order.customerId);
  const event = events.find((e) => e.id === order.eventId);
  const fin = computeOrderFinancials(order, payments);
  const invoiceNo = `INV-${order.id.replace('ORD-', '')}`;
  const invoiceDate = order.createdAt || new Date().toISOString().slice(0, 10);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-[2px] overflow-y-auto print:static print:block print:p-0 print:bg-white print:overflow-visible">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-[#E8E4DC] overflow-hidden print-only-container my-auto max-h-[92vh] flex flex-col print:max-h-none print:overflow-visible print:block">
        {/* Top Action Bar (Hidden in Print) */}
        <div className="px-6 py-3.5 bg-[#FAF8F5] border-b border-[#E8E4DC] flex items-center justify-between no-print shrink-0">
          <div>
            <h3 className="text-sm font-bold text-[#1E2329]">Invoice Preview — {invoiceNo}</h3>
            <p className="text-xs text-[#5A6577]">
              Print or select &quot;Save as PDF&quot; in your browser print dialog
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print / Save as PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-[#E8E4DC] text-[#5A6577] hover:text-[#1E2329] hover:bg-white"
              aria-label="Close invoice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="p-8 sm:p-10 overflow-y-auto print:overflow-visible print:p-2 bg-white text-[#1E2329]">
          {/* Header Branding */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b-2 border-emerald-600">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <ChefHat className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight">
                    Cater<span className="text-emerald-600">Pro</span>
                  </h2>
                  <p className="text-xs font-semibold text-[#5A6577]">{settings.businessName}</p>
                </div>
              </div>
              <div className="mt-3 space-y-1 text-xs text-[#5A6577]">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  {settings.address}
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  {settings.phone}
                  <span className="mx-1">•</span>
                  <Mail className="w-3.5 h-3.5 text-emerald-600" />
                  {settings.email}
                </p>
                {settings.gstNumber && (
                  <p className="font-medium text-[#1E2329]">GSTIN: {settings.gstNumber}</p>
                )}
              </div>
            </div>

            <div className="sm:text-right">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                Tax Invoice
              </span>
              <p className="font-display text-xl font-extrabold text-[#1E2329] mt-2">
                {invoiceNo}
              </p>
              <div className="mt-2 space-y-0.5 text-xs text-[#5A6577]">
                <p>
                  Invoice Date:{' '}
                  <span className="font-semibold text-[#1E2329]">{formatDate(invoiceDate)}</span>
                </p>
                <p>
                  Order Ref: <span className="font-semibold text-[#1E2329]">{order.id}</span>
                </p>
                <p>
                  Payment Status:{' '}
                  <span
                    className={`font-bold ${
                      fin.paymentStatus === 'Paid'
                        ? 'text-emerald-600'
                        : fin.paymentStatus === 'Partially Paid'
                        ? 'text-orange-600'
                        : 'text-rose-600'
                    }`}
                  >
                    {fin.paymentStatus}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Bill To & Event Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-[#E8E4DC]">
            <div className="rounded-xl bg-[#FAF8F5] p-4 border border-[#E8E4DC]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B95A5]">
                Billed To (Customer)
              </p>
              <p className="text-sm font-bold text-[#1E2329] mt-1">{order.customerName}</p>
              {customer ? (
                <div className="text-xs text-[#5A6577] mt-1 space-y-0.5">
                  <p>{customer.phone}</p>
                  <p>{customer.email}</p>
                  <p>{customer.address}</p>
                </div>
              ) : (
                <p className="text-xs text-[#5A6577] mt-1">Registered Customer</p>
              )}
            </div>

            <div className="rounded-xl bg-[#FAF8F5] p-4 border border-[#E8E4DC]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B95A5]">
                Event Details
              </p>
              <p className="text-sm font-bold text-[#1E2329] mt-1">{order.eventName}</p>
              <div className="text-xs text-[#5A6577] mt-1 space-y-0.5">
                <p>
                  Event Date:{' '}
                  <span className="font-semibold text-[#1E2329]">
                    {formatDate(order.eventDate || event?.date)}
                  </span>
                </p>
                <p>
                  Event Time:{' '}
                  <span className="font-semibold text-[#1E2329]">
                    {formatTimeRange(
                      event || {
                        startTime: order.eventStartTime,
                        endTime: order.eventEndTime,
                      }
                    )}
                  </span>
                </p>
                <p>Venue: {order.eventLocation || event?.location || '—'}</p>
                <p>
                  Confirmed Guest Count:{' '}
                  <span className="font-bold text-emerald-700">{order.guestCount} Guests</span>
                </p>
              </div>
            </div>
          </div>

          {/* Itemized Menu Table */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E4DC] bg-[#FAF8F5] text-[11px] font-bold uppercase tracking-wider text-[#5A6577]">
                  <th className="py-3 px-3 rounded-tl-lg">#</th>
                  <th className="py-3 px-3">Menu Item</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3 text-right">Rate / Guest</th>
                  <th className="py-3 px-3 text-right">Guests</th>
                  <th className="py-3 px-3 text-right rounded-tr-lg">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE3] text-sm">
                {order.items.map((item, idx) => {
                  const lineTotal = item.pricePerPerson * order.guestCount;
                  return (
                    <tr key={`${item.menuItemId}-${idx}`}>
                      <td className="py-3 px-3 text-xs text-[#8B95A5]">{idx + 1}</td>
                      <td className="py-3 px-3 font-semibold text-[#1E2329]">{item.name}</td>
                      <td className="py-3 px-3 text-xs text-[#5A6577]">{item.category}</td>
                      <td className="py-3 px-3 text-right text-xs">
                        {formatCurrency(item.pricePerPerson, settings.currency)}
                      </td>
                      <td className="py-3 px-3 text-right text-xs">{order.guestCount}</td>
                      <td className="py-3 px-3 text-right font-semibold">
                        {formatCurrency(lineTotal, settings.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Totals & Payment Summary */}
          <div className="mt-6 pt-5 border-t border-[#E8E4DC] flex flex-col sm:flex-row justify-between gap-6">
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8B95A5]">
                Payment History
              </p>
              {fin.orderPayments.length === 0 ? (
                <p className="text-xs text-[#5A6577] mt-2">No advance payments recorded yet.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {fin.orderPayments.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between text-xs bg-[#FAF8F5] px-3 py-1.5 rounded-lg border border-[#E8E4DC]"
                    >
                      <span className="flex items-center gap-1.5 text-[#5A6577]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {formatDate(p.date)} • {p.method} ({p.type})
                      </span>
                      <span className="font-bold text-[#1E2329]">
                        {formatCurrency(p.amount, settings.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {order.notes && (
                <p className="text-xs text-[#5A6577] mt-4">
                  <span className="font-semibold text-[#1E2329]">Notes:</span> {order.notes}
                </p>
              )}
            </div>

            <div className="w-full sm:w-72 bg-[#FAF8F5] rounded-xl p-4 border border-[#E8E4DC] space-y-2 text-sm">
              <div className="flex justify-between text-xs text-[#5A6577]">
                <span>Per-Plate Cost</span>
                <span className="font-semibold text-[#1E2329]">
                  {formatCurrency(order.perPlateCost, settings.currency)} / guest
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#5A6577]">
                <span>Catering Subtotal</span>
                <span className="font-semibold text-[#1E2329]">
                  {formatCurrency(order.subtotal, settings.currency)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#5A6577]">
                <span>GST / Tax ({order.taxPercent ?? 0}%)</span>
                <span className="font-semibold text-[#1E2329]">
                  {formatCurrency(order.taxAmount || 0, settings.currency)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E8E4DC] font-bold text-base">
                <span>Total Amount</span>
                <span>{formatCurrency(fin.totalAmount, settings.currency)}</span>
              </div>
              <div className="flex justify-between text-xs text-emerald-700 font-semibold">
                <span>Advance / Amount Paid</span>
                <span>− {formatCurrency(fin.amountPaid, settings.currency)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E8E4DC] font-extrabold text-base text-orange-600">
                <span>Remaining Balance</span>
                <span>{formatCurrency(fin.remainingAmount, settings.currency)}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-4 border-t border-dashed border-[#D6D0C4] text-center text-[11px] text-[#8B95A5]">
            Thank you for choosing {settings.businessName}. This is a computer-generated catering
            invoice powered by CaterPro.
          </div>
        </div>
      </div>
    </div>
  );
}
