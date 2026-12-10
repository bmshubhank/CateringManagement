import React from 'react';
import { ChefHat, Mail, MapPin, Phone, Printer, X } from 'lucide-react';
import { useCaterPro } from '../../context/CaterProContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function PaymentReceiptModal({ payment, onClose }) {
  const { orders, settings } = useCaterPro();
  if (!payment) return null;

  const order = orders.find((item) => item.id === payment.orderId);
  const handlePrint = () => window.print();

  const receiptRows = [
    ['Transaction ID', payment.id],
    ['Order ID', payment.orderId],
    ['Customer', payment.customerName || order?.customerName || '—'],
    ['Event', order?.eventName || '—'],
    ['Payment Date', formatDate(payment.date)],
    ['Payment Method', payment.method || '—'],
    ['Transaction Reference', payment.transactionReference || '—'],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-[2px] overflow-y-auto print:static print:block print:p-0 print:bg-white print:overflow-visible">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-[#E8E4DC] overflow-hidden print-only-container my-auto max-h-[92vh] flex flex-col print:max-h-none print:overflow-visible print:block">
        <div className="px-6 py-3.5 bg-[#FAF8F5] border-b border-[#E8E4DC] flex items-center justify-between no-print shrink-0">
          <div>
            <h3 className="text-sm font-bold text-[#1E2329]">Payment Receipt — {payment.id}</h3>
            <p className="text-xs text-[#5A6577]">Print or save a PDF copy of this transaction</p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
            >
              <Printer className="w-4 h-4" />
              Print / Save as PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-[#E8E4DC] text-[#5A6577] hover:text-[#1E2329] hover:bg-white"
              aria-label="Close payment receipt"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 sm:p-10 overflow-y-auto print:overflow-visible print:p-2 text-[#1E2329]">
          <div className="flex items-start justify-between gap-5 pb-6 border-b-2 border-emerald-600">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <ChefHat className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="font-display text-2xl font-extrabold tracking-tight">
                    Cater<span className="text-emerald-600">Pro</span>
                  </h1>
                  <p className="text-xs font-semibold text-[#5A6577]">{settings.businessName}</p>
                </div>
              </div>
              <div className="mt-3 space-y-1 text-xs text-[#5A6577]">
                {settings.address && (
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    {settings.address}
                  </p>
                )}
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  {settings.phone}
                  <span className="mx-1">•</span>
                  <Mail className="w-3.5 h-3.5 text-emerald-600" />
                  {settings.email}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                Payment Receipt
              </span>
              <p className="font-display text-lg font-extrabold mt-2">{payment.id}</p>
            </div>
          </div>

          <div className="divide-y divide-[#F1EEE8] mt-5">
            {receiptRows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3 text-sm">
                <span className="text-[#5A6577]">{label}</span>
                <span className="font-semibold text-right">{value}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl bg-emerald-50 border border-emerald-200 p-5 flex items-center justify-between gap-4">
            <span className="text-sm font-bold text-emerald-800">Amount Received</span>
            <span className="font-display text-2xl font-extrabold text-emerald-800">
              {formatCurrency(payment.amount, settings.currency)}
            </span>
          </div>
          <p className="text-center text-xs text-[#5A6577] mt-6">
            Thank you for your payment. Please retain this receipt for your records.
          </p>
        </div>
      </div>
    </div>
  );
}
