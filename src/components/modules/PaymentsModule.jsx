import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Wallet,
  Trash2,
  FileText,
  History,
  Users,
  Printer,
  AlertTriangle,
} from 'lucide-react';
import { useCaterPro } from '../../context/CaterProContext';
import {
  computeOrderFinancials,
  formatCurrency,
  formatDate,
  getTodayLocalDate,
} from '../../utils/formatters';
import { Modal, StatusBadge, EmptyState } from '../ui/CommonUI';

const PAYMENT_METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Card'];
const PAYMENT_FILTERS = ['All Payments', 'Pending', 'Partially Paid', 'Paid', 'Overdue'];

export default function PaymentsModule({ onOpenInvoice, onOpenReceipt }) {
  const {
    orders,
    payments,
    settings,
    addPayment,
    deletePayment,
    requestConfirm,
    notify,
  } = useCaterPro();
  const [customerSearch, setCustomerSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Payments');
  const [payModalOrder, setPayModalOrder] = useState(null);
  const [historyOrderId, setHistoryOrderId] = useState(null);
  const [payForm, setPayForm] = useState({
    amount: '',
    date: getTodayLocalDate(),
    method: 'UPI',
    transactionReference: '',
  });
  const [errors, setErrors] = useState({});

  const orderLedgers = useMemo(() => {
    const today = getTodayLocalDate();
    return orders
      .filter((order) => order.status !== 'Cancelled')
      .map((order) => {
        const financials = computeOrderFinancials(order, payments);
        return {
          ...order,
          ...financials,
          overdue: Boolean(order.eventDate && order.eventDate < today && financials.remainingAmount > 0),
        };
      })
      .sort((a, b) => b.remainingAmount - a.remainingAmount);
  }, [orders, payments]);

  const historyOrder = useMemo(
    () => orderLedgers.find((order) => order.id === historyOrderId) || null,
    [orderLedgers, historyOrderId]
  );

  const totals = useMemo(() => {
    const totalRevenue = orderLedgers.reduce((sum, order) => sum + order.totalAmount, 0);
    const amountCollected = orderLedgers.reduce((sum, order) => sum + order.amountPaid, 0);
    const pendingAmount = orderLedgers.reduce((sum, order) => sum + order.remainingAmount, 0);
    const pendingCustomers = new Set(
      orderLedgers
        .filter((order) => order.remainingAmount > 0)
        .map((order) => order.customerId || order.customerName)
    ).size;
    return {
      totalRevenue,
      amountCollected,
      pendingAmount,
      pendingCustomers,
      paid: orderLedgers.filter((order) => order.paymentStatus === 'Paid').length,
      partiallyPaid: orderLedgers.filter((order) => order.paymentStatus === 'Partially Paid').length,
      pending: orderLedgers.filter((order) => order.paymentStatus === 'Pending').length,
    };
  }, [orderLedgers]);

  const filteredLedgers = useMemo(() => {
    const customerQuery = customerSearch.trim().toLowerCase();
    const orderQuery = orderSearch.trim().toLowerCase();
    return orderLedgers.filter((order) => {
      const matchesStatus =
        statusFilter === 'All Payments' ||
        (statusFilter === 'Overdue' ? order.overdue : order.paymentStatus === statusFilter);
      const matchesCustomer =
        !customerQuery || String(order.customerName || '').toLowerCase().includes(customerQuery);
      const matchesOrder = !orderQuery || String(order.id || '').toLowerCase().includes(orderQuery);
      return matchesStatus && matchesCustomer && matchesOrder;
    });
  }, [orderLedgers, statusFilter, customerSearch, orderSearch]);

  const openRecordPayment = (order) => {
    setPayModalOrder(order);
    setPayForm({
      amount: order.remainingAmount > 0 ? String(order.remainingAmount) : '',
      date: getTodayLocalDate(),
      method: 'UPI',
      transactionReference: '',
    });
    setErrors({});
  };

  const handleRecordPayment = (event) => {
    event.preventDefault();
    const amount = Number(payForm.amount);
    const nextErrors = {};
    if (!Number.isFinite(amount) || amount <= 0) {
      nextErrors.amount = 'Enter a positive payment amount';
    } else if (payModalOrder && amount > payModalOrder.remainingAmount) {
      nextErrors.amount = `Payment cannot exceed the remaining balance of ${formatCurrency(
        payModalOrder.remainingAmount,
        settings.currency
      )}`;
    }
    if (!payForm.date) nextErrors.date = 'Payment date is required';
    if (!PAYMENT_METHODS.includes(payForm.method)) nextErrors.method = 'Select a valid payment method';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      notify('Please correct the payment details before continuing.', 'error');
      return;
    }

    const paymentType =
      amount >= payModalOrder.remainingAmount
        ? 'Final Settlement'
        : payModalOrder.amountPaid === 0
        ? 'Advance'
        : 'Installment';
    const created = addPayment({
      orderId: payModalOrder.id,
      customerName: payModalOrder.customerName,
      amount,
      date: payForm.date,
      method: payForm.method,
      type: paymentType,
      transactionReference: payForm.transactionReference.trim(),
      note: '',
    });
    if (created) setPayModalOrder(null);
  };

  const handleDeletePayment = (payment) => {
    requestConfirm({
      title: 'Delete Payment Entry?',
      message: `Remove payment ${payment.id} (${formatCurrency(
        payment.amount,
        settings.currency
      )}) from order ${payment.orderId}? The remaining balance will be recalculated.`,
      onConfirm: () => deletePayment(payment.id),
    });
  };

  const metricCards = [
    { title: 'Total Revenue', value: totals.totalRevenue, icon: CreditCard, color: 'text-[#1E2329]', border: 'border-[#E8E4DC]' },
    { title: 'Total Amount Collected', value: totals.amountCollected, icon: CheckCircle2, color: 'text-emerald-700', border: 'border-emerald-200' },
    { title: 'Total Pending Amount', value: totals.pendingAmount, icon: Clock, color: 'text-orange-600', border: 'border-orange-200' },
    { title: 'Customers with Pending', value: totals.pendingCustomers, icon: Users, color: 'text-amber-700', border: 'border-amber-200', count: true },
    { title: 'Fully Paid Orders', value: totals.paid, icon: Wallet, color: 'text-emerald-700', border: 'border-emerald-200', count: true },
    { title: 'Partially Paid Orders', value: totals.partiallyPaid, icon: AlertTriangle, color: 'text-amber-700', border: 'border-amber-200', count: true },
    { title: 'Unpaid Orders', value: totals.pending, icon: Clock, color: 'text-orange-600', border: 'border-orange-200', count: true },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5">
        <h2 className="font-display text-lg font-bold text-[#1E2329]">Payments & Pending Balances</h2>
        <p className="text-xs text-[#5A6577] mt-0.5">
          Reconcile booked orders, track customer balances, and keep a complete transaction history
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metricCards.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.title} className={`bg-white rounded-2xl border ${metric.border} p-4`}>
              <p className={`text-xs font-semibold ${metric.color} flex items-center gap-1.5`}>
                <Icon className="w-4 h-4" /> {metric.title}
              </p>
              <p className={`font-display text-2xl font-extrabold ${metric.color} mt-1.5`}>
                {metric.count ? metric.value : formatCurrency(metric.value, settings.currency)}
              </p>
            </div>
          );
        })}
      </div>

      <section className="bg-white rounded-2xl border border-[#E8E4DC] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="relative">
            <Search className="w-4 h-4 text-[#8B95A5] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={customerSearch}
              onChange={(event) => setCustomerSearch(event.target.value)}
              placeholder="Search customer name..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl focus:outline-none focus:border-emerald-500"
            />
          </label>
          <label className="relative">
            <Search className="w-4 h-4 text-[#8B95A5] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={orderSearch}
              onChange={(event) => setOrderSearch(event.target.value)}
              placeholder="Search order ID..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl focus:outline-none focus:border-emerald-500"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PAYMENT_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                statusFilter === filter
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#FAF8F5] text-[#5A6577] border border-[#E8E4DC] hover:text-[#1E2329]'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </section>

      {filteredLedgers.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No matching payment records"
          description="Try a different search or payment status filter."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-[#E8E4DC] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-[#E8E4DC] text-[11px] font-bold uppercase tracking-wider text-[#5A6577]">
                  <th className="py-3.5 px-4">Order ID</th>
                  <th className="py-3.5 px-4">Customer Name</th>
                  <th className="py-3.5 px-4">Event Name</th>
                  <th className="py-3.5 px-4">Event Date</th>
                  <th className="py-3.5 px-4 text-right">Total Order Amount</th>
                  <th className="py-3.5 px-4 text-right">Amount Paid</th>
                  <th className="py-3.5 px-4 text-right">Remaining Balance</th>
                  <th className="py-3.5 px-4">Payment Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F2EC] text-sm">
                {filteredLedgers.map((order) => (
                  <tr key={order.id} className="hover:bg-[#FAF8F5]/70 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-xs text-emerald-700">{order.id}</td>
                    <td className="py-3.5 px-4 font-semibold text-[#1E2329]">{order.customerName || '—'}</td>
                    <td className="py-3.5 px-4 text-[#5A6577]">{order.eventName || '—'}</td>
                    <td className="py-3.5 px-4 text-[#5A6577] whitespace-nowrap">{formatDate(order.eventDate)}</td>
                    <td className="py-3.5 px-4 text-right font-semibold">{formatCurrency(order.totalAmount, settings.currency)}</td>
                    <td className="py-3.5 px-4 text-right font-semibold text-emerald-700">{formatCurrency(order.amountPaid, settings.currency)}</td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-orange-600">{formatCurrency(order.remainingAmount, settings.currency)}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={order.paymentStatus} />
                        {order.overdue && <span className="text-[10px] font-bold text-rose-600">Overdue</span>}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {order.remainingAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => openRecordPayment(order)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            <Plus className="w-3.5 h-3.5" /> Record Payment
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setHistoryOrderId(order.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF8F5] hover:bg-[#F0ECE3] border border-[#E8E4DC] text-xs font-semibold"
                          title="Payment history"
                        >
                          <History className="w-3.5 h-3.5" /> {order.orderPayments.length}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenInvoice(order)}
                          className="p-1.5 rounded-lg border border-[#E8E4DC] text-[#5A6577] hover:text-emerald-700 hover:bg-emerald-50"
                          title="View order invoice"
                        >
                          <FileText className="w-4 h-4" />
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

      <section className="bg-white rounded-2xl border border-[#E8E4DC] p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#1E2329]">Payment History</h3>
            <p className="text-xs text-[#5A6577] mt-0.5">All saved transactions, including legacy payments</p>
          </div>
          <span className="text-xs font-semibold text-[#5A6577]">{payments.length} transactions</span>
        </div>
        {payments.length === 0 ? (
          <p className="text-xs text-[#8B95A5]">No payment transactions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8E4DC] text-[11px] font-bold uppercase text-[#8B95A5]">
                  <th className="py-2.5 pr-3">Transaction ID</th>
                  <th className="py-2.5 px-3">Order ID</th>
                  <th className="py-2.5 px-3">Customer Name</th>
                  <th className="py-2.5 px-3 text-right">Payment Amount</th>
                  <th className="py-2.5 px-3">Payment Method</th>
                  <th className="py-2.5 px-3">Payment Date</th>
                  <th className="py-2.5 px-3">Transaction Reference</th>
                  <th className="py-2.5 px-3 text-right">Receipt / Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F2EC]">
                {[...payments]
                  .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
                  .map((payment) => (
                    <tr key={payment.id} className="hover:bg-[#FAF8F5]">
                      <td className="py-2.5 pr-3 font-bold text-[#1E2329]">{payment.id}</td>
                      <td className="py-2.5 px-3 font-bold text-emerald-700">{payment.orderId}</td>
                      <td className="py-2.5 px-3">{payment.customerName || '—'}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                        {formatCurrency(payment.amount, settings.currency)}
                      </td>
                      <td className="py-2.5 px-3">{payment.method || '—'}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{formatDate(payment.date)}</td>
                      <td className="py-2.5 px-3">{payment.transactionReference || '—'}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(payment)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E8E4DC] text-[#5A6577] hover:text-emerald-700 hover:bg-emerald-50"
                            title="Generate or print receipt"
                          >
                            <Printer className="w-3.5 h-3.5" /> Receipt
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePayment(payment)}
                            className="p-1 rounded text-[#8B95A5] hover:text-rose-600"
                            title="Delete payment entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(payModalOrder)}
        onClose={() => setPayModalOrder(null)}
        title={`Record Payment — ${payModalOrder?.id || ''}`}
        subtitle={payModalOrder?.eventName || ''}
        maxWidth="max-w-xl"
      >
        {payModalOrder && (
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC] text-xs">
              <p>Customer: <strong className="text-[#1E2329]">{payModalOrder.customerName}</strong></p>
              <p>Order ID: <strong className="text-emerald-700">{payModalOrder.id}</strong></p>
              <p>Total Order Amount: <strong>{formatCurrency(payModalOrder.totalAmount, settings.currency)}</strong></p>
              <p>Previously Paid: <strong className="text-emerald-700">{formatCurrency(payModalOrder.amountPaid, settings.currency)}</strong></p>
              <p className="sm:col-span-2">Remaining Balance: <strong className="text-orange-600">{formatCurrency(payModalOrder.remainingAmount, settings.currency)}</strong></p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="payment-amount" className="block text-xs font-semibold text-[#5A6577] mb-1">New Payment Amount ({settings.currency}) *</label>
                <input
                  id="payment-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={payModalOrder.remainingAmount}
                  value={payForm.amount}
                  onChange={(event) => setPayForm({ ...payForm, amount: event.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
                />
                {errors.amount && <p className="text-xs text-rose-600 mt-1">{errors.amount}</p>}
              </div>
              <div>
                <label htmlFor="payment-method" className="block text-xs font-semibold text-[#5A6577] mb-1">Payment Method *</label>
                <select
                  id="payment-method"
                  value={payForm.method}
                  onChange={(event) => setPayForm({ ...payForm, method: event.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white focus:outline-none focus:border-emerald-500"
                >
                  {PAYMENT_METHODS.map((method) => <option key={method}>{method}</option>)}
                </select>
                {errors.method && <p className="text-xs text-rose-600 mt-1">{errors.method}</p>}
              </div>
              <div>
                <label htmlFor="payment-date" className="block text-xs font-semibold text-[#5A6577] mb-1">Payment Date *</label>
                <input
                  id="payment-date"
                  type="date"
                  value={payForm.date}
                  onChange={(event) => setPayForm({ ...payForm, date: event.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
                />
                {errors.date && <p className="text-xs text-rose-600 mt-1">{errors.date}</p>}
              </div>
              <div>
                <label htmlFor="payment-reference" className="block text-xs font-semibold text-[#5A6577] mb-1">Transaction Reference (optional)</label>
                <input
                  id="payment-reference"
                  type="text"
                  value={payForm.transactionReference}
                  onChange={(event) => setPayForm({ ...payForm, transactionReference: event.target.value })}
                  placeholder="UPI / bank transaction ID"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-[#E8E4DC]">
              <button
                type="button"
                onClick={() => setPayModalOrder(null)}
                className="px-4 py-2 text-sm font-semibold rounded-xl border border-[#E8E4DC] text-[#5A6577]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
              >
                Record Payment
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(historyOrder)}
        onClose={() => setHistoryOrderId(null)}
        title={`Payment History — ${historyOrder?.id || ''}`}
        subtitle={historyOrder ? `${historyOrder.customerName} • ${historyOrder.eventName}` : ''}
        maxWidth="max-w-3xl"
      >
        {historyOrder && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC]">
                <p className="font-bold uppercase text-[#8B95A5]">Order Total</p>
                <p className="font-bold text-base mt-0.5">{formatCurrency(historyOrder.totalAmount, settings.currency)}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="font-bold uppercase text-emerald-700">Paid</p>
                <p className="font-bold text-base text-emerald-800 mt-0.5">{formatCurrency(historyOrder.amountPaid, settings.currency)}</p>
              </div>
              <div className="p-3 rounded-xl bg-orange-50 border border-orange-200">
                <p className="font-bold uppercase text-orange-700">Remaining</p>
                <p className="font-bold text-base text-orange-800 mt-0.5">{formatCurrency(historyOrder.remainingAmount, settings.currency)}</p>
              </div>
            </div>
            {historyOrder.orderPayments.length === 0 ? (
              <p className="text-xs text-[#5A6577] p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC] text-center">
                No payments recorded for this order yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E8E4DC] text-[11px] font-bold uppercase text-[#8B95A5]">
                      <th className="py-2.5 pr-3">Transaction ID</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Method</th>
                      <th className="py-2.5 px-3">Reference</th>
                      <th className="py-2.5 pl-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5F2EC]">
                    {historyOrder.orderPayments.map((payment) => (
                      <tr key={payment.id}>
                        <td className="py-2.5 pr-3 font-bold">{payment.id}</td>
                        <td className="py-2.5 px-3">{formatDate(payment.date)}</td>
                        <td className="py-2.5 px-3">{payment.method || '—'}</td>
                        <td className="py-2.5 px-3">{payment.transactionReference || '—'}</td>
                        <td className="py-2.5 pl-3 text-right font-bold text-emerald-700">
                          {formatCurrency(payment.amount, settings.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
