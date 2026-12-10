import React, { useMemo } from 'react';
import {
  CalendarDays,
  Users,
  ClipboardList,
  IndianRupee,
  Clock,
  Sparkles,
  Plus,
  ArrowUpRight,
  MapPin,
  FileText,
  AlertTriangle,
  Wallet,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useCaterPro } from '../../context/CaterProContext';
import {
  computeOrderFinancials,
  formatCurrency,
  formatDate,
  formatTimeRange,
  getTodayLocalDate,
  getEventEndTime,
  getEventStartTime,
} from '../../utils/formatters';
import { StatusBadge } from '../ui/CommonUI';

const STATUS_COLORS = {
  Pending: '#F59E0B',
  Confirmed: '#0EA5E9',
  Preparing: '#EA580C',
  Completed: '#059669',
  Cancelled: '#EF4444',
};

export default function Dashboard({
  onNavigate,
  onQuickCreateEvent,
  onQuickCreateOrder,
  onQuickCreateCustomer,
  onOpenInvoice,
}) {
  const { events, customers, orders, payments, settings, getDateConflicts } = useCaterPro();

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const cancelledCount = orders.length - activeOrders.length;

    const bookedValue = activeOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    const collectedRevenue = activeOrders.reduce((sum, o) => {
      const fin = computeOrderFinancials(o, payments);
      return sum + fin.amountPaid;
    }, 0);
    const pendingPayments = activeOrders.reduce((sum, o) => {
      const fin = computeOrderFinancials(o, payments);
      return sum + fin.remainingAmount;
    }, 0);
    const collectionRate = bookedValue > 0 ? Math.round((collectedRevenue / bookedValue) * 100) : 0;
    const avgOrderValue = activeOrders.length > 0 ? Math.round(bookedValue / activeOrders.length) : 0;

    const today = getTodayLocalDate();
    const upcomingEvents = events.filter(
      (event) =>
        (event.status === 'Upcoming' ||
          event.status === 'Confirmed' ||
          event.status === 'In Progress') &&
        event.date >= today
    );

    return {
      totalEvents: events.length,
      totalCustomers: customers.length,
      totalOrders: orders.length,
      activeOrdersCount: activeOrders.length,
      cancelledCount,
      bookedValue,
      collectedRevenue,
      pendingPayments,
      collectionRate,
      avgOrderValue,
      upcomingCount: upcomingEvents.length,
    };
  }, [events, customers, orders, payments]);

  // Monthly revenue chart computed dynamically from active orders
  const monthlyData = useMemo(() => {
    const buckets = new Map();
    const sorted = [...orders]
      .filter((o) => o.status !== 'Cancelled')
      .sort((a, b) => (a.eventDate || a.createdAt).localeCompare(b.eventDate || b.createdAt));

    sorted.forEach((o) => {
      const dateStr = o.eventDate || o.createdAt || '2026-12-01';
      const d = new Date(`${dateStr}T00:00:00`);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const prev = buckets.get(key) || { month: label, revenue: 0, collected: 0, orders: 0 };
      const fin = computeOrderFinancials(o, payments);
      prev.revenue += Number(o.totalAmount) || 0;
      prev.collected += fin.amountPaid;
      prev.orders += 1;
      buckets.set(key, prev);
    });

    return Array.from(buckets.values());
  }, [orders, payments]);

  // Order status distribution
  const orderStatusData = useMemo(() => {
    const counts = {
      Pending: 0,
      Confirmed: 0,
      Preparing: 0,
      Completed: 0,
      Cancelled: 0,
    };
    orders.forEach((o) => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });
    return Object.entries(counts)
      .filter(([, count]) => count > 0)
      .map(([name, value]) => ({ name, value, color: STATUS_COLORS[name] || '#64748B' }));
  }, [orders]);

  const upcomingList = useMemo(() => {
    const today = getTodayLocalDate();
    return events
      .filter(
        (event) =>
          (event.status === 'Upcoming' ||
            event.status === 'Confirmed' ||
            event.status === 'In Progress') &&
          event.date >= today
      )
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);
  }, [events]);

  const recentOrders = useMemo(() => {
    return [...orders]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 5);
  }, [orders]);

  const kpis = [
    {
      label: 'Total Events',
      value: metrics.totalEvents,
      sub: `${metrics.upcomingCount} upcoming active`,
      icon: CalendarDays,
      accent: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      tab: 'events',
    },
    {
      label: 'Upcoming Events',
      value: metrics.upcomingCount,
      sub: 'Scheduled pipeline',
      icon: Sparkles,
      accent: 'bg-orange-50 text-orange-600 border-orange-200',
      tab: 'events',
    },
    {
      label: 'Total Customers',
      value: metrics.totalCustomers,
      sub: 'Registered clients',
      icon: Users,
      accent: 'bg-orange-50 text-orange-600 border-orange-100',
      tab: 'customers',
    },
    {
      label: 'Total Orders',
      value: metrics.totalOrders,
      sub:
        metrics.cancelledCount > 0
          ? `${metrics.activeOrdersCount} active • ${metrics.cancelledCount} cancelled`
          : `${orders.filter((o) => o.status === 'Preparing').length} in kitchen prep`,
      icon: ClipboardList,
      accent: 'bg-sky-50 text-sky-600 border-sky-100',
      tab: 'orders',
    },
    {
      label: 'Total Revenue',
      value: formatCurrency(metrics.bookedValue, settings.currency),
      sub: 'Booked order value (excl. cancelled)',
      icon: IndianRupee,
      accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      tab: 'orders',
    },
    {
      label: 'Total Collected',
      value: formatCurrency(metrics.collectedRevenue, settings.currency),
      sub: `${metrics.collectionRate}% collected from payments`,
      icon: Wallet,
      accent: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      tab: 'payments',
    },
    {
      label: 'Pending Payments',
      value: formatCurrency(metrics.pendingPayments, settings.currency),
      sub: 'Receivable balance due',
      icon: Clock,
      accent: 'bg-amber-50 text-amber-700 border-amber-200',
      tab: 'payments',
    },
    {
      label: 'Avg Order Value',
      value: formatCurrency(metrics.avgOrderValue, settings.currency),
      sub: 'Per active booking',
      icon: TrendingUp,
      accent: 'bg-sky-50 text-sky-700 border-sky-200',
      tab: 'reports',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner & Quick Actions */}
      <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            Live Business Overview
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1E2329] mt-2">
            Welcome back, {settings.ownerName.split(' ')[0]}
          </h2>
          <p className="text-sm text-[#5A6577] mt-0.5">
            Track upcoming catering bookings, kitchen orders, and payment collections in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onQuickCreateEvent}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            New Event
          </button>
          <button
            type="button"
            onClick={onQuickCreateOrder}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Create Order
          </button>
          <button
            type="button"
            onClick={onQuickCreateCustomer}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#F2EDE4] border border-[#E8E4DC] text-[#1E2329] text-xs sm:text-sm font-semibold transition-all"
          >
            <Users className="w-4 h-4 text-emerald-600" />
            Add Customer
          </button>
        </div>
      </div>

      {/* 8 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate(kpi.tab)}
              className="group text-left bg-white rounded-2xl border border-[#E8E4DC] p-5 hover:border-emerald-300 hover:shadow-md transition-all duration-200 min-w-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#5A6577] uppercase tracking-wider truncate">
                    {kpi.label}
                  </p>
                  <p className="font-display text-2xl font-extrabold text-[#1E2329] mt-2 truncate">
                    {kpi.value}
                  </p>
                </div>
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${kpi.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-[#F5F2EC] flex items-center justify-between text-xs">
                <span className="text-[#5A6577] font-medium">{kpi.sub}</span>
                <span className="text-emerald-600 font-semibold inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                  View <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Revenue Chart */}
        <div className="lg:col-span-2 min-w-0 bg-white rounded-2xl border border-[#E8E4DC] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-[#1E2329]">Monthly Revenue & Collections</h3>
              <p className="text-xs text-[#5A6577]">
                Booked order value vs collected payments by event month
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Full Analytics →
            </button>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={monthlyData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EA580C" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#EA580C" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFECE5" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#5A6577' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#5A6577' }}
                  tickFormatter={(v) => `${settings.currency}${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E8E4DC',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                    fontSize: '12px',
                  }}
                  formatter={(value) => formatCurrency(value, settings.currency)}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Total Order Value"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  name="Collected Amount"
                  stroke="#EA580C"
                  strokeWidth={2}
                  fill="url(#colGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Order Status Chart */}
        <div className="min-w-0 bg-white rounded-2xl border border-[#E8E4DC] p-5 sm:p-6 flex flex-col">
          <div>
            <h3 className="text-base font-bold text-[#1E2329]">Order Status Breakdown</h3>
            <p className="text-xs text-[#5A6577]">Live kitchen & fulfillment pipeline</p>
          </div>

          <div className="h-52 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={orderStatusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {orderStatusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E8E4DC',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-auto space-y-2 pt-3 border-t border-[#F5F2EC]">
            {orderStatusData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-[#5A6577]">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-bold text-[#1E2329]">{item.value} orders</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Upcoming Events & Recent Orders */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Upcoming Events List */}
        <div className="xl:col-span-2 min-w-0 bg-white rounded-2xl border border-[#E8E4DC] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#1E2329]">Upcoming Events</h3>
              <p className="text-xs text-[#5A6577]">Next scheduled catering engagements</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              View All →
            </button>
          </div>

          {upcomingList.length === 0 ? (
            <p className="text-sm text-[#8B95A5] py-8 text-center">No upcoming events scheduled.</p>
          ) : (
            <div className="space-y-3">
              {upcomingList.map((evt) => {
                const conflicts = getDateConflicts(
                  evt.date,
                  getEventStartTime(evt),
                  getEventEndTime(evt),
                  evt.id
                );
                return (
                  <div
                    key={evt.id}
                    className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC] hover:border-emerald-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#1E2329] leading-snug">{evt.name}</p>
                        <p className="text-xs text-[#5A6577] mt-0.5">{evt.customerName}</p>
                      </div>
                      <StatusBadge status={evt.status} />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A6577]">
                      <span className="font-semibold text-emerald-700">
                        {formatDate(evt.date)}
                      </span>
                      <span>{formatTimeRange(evt)}</span>
                      <span>{evt.guests} guests</span>
                      <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
                        <MapPin className="w-3 h-3 text-orange-500 shrink-0" />
                        {evt.location}
                      </span>
                    </div>
                    {conflicts.length > 0 && (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                        <AlertTriangle className="w-3 h-3 text-amber-600" />
                        Time conflict with {conflicts.length} other event
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div className="xl:col-span-3 min-w-0 bg-white rounded-2xl border border-[#E8E4DC] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#1E2329]">Recent Catering Orders</h3>
              <p className="text-xs text-[#5A6577]">Click invoice icon to print or save PDF</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Manage Orders →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E4DC] text-[11px] font-bold uppercase tracking-wider text-[#8B95A5]">
                  <th className="py-2.5 pr-3">Order</th>
                  <th className="py-2.5 px-3">Client / Event</th>
                  <th className="py-2.5 px-3">Guests</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 pl-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F2EC] text-sm">
                {recentOrders.map((order) => {
                  const fin = computeOrderFinancials(order, payments);
                  return (
                    <tr key={order.id} className="hover:bg-[#FAF8F5] transition-colors">
                      <td className="py-3 pr-3 font-bold text-xs text-emerald-700">{order.id}</td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-[#1E2329] text-xs sm:text-sm">
                          {order.eventName}
                        </p>
                        <p className="text-xs text-[#5A6577]">{order.customerName}</p>
                      </td>
                      <td className="py-3 px-3 text-xs font-medium text-[#5A6577]">
                        {order.guestCount}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-bold text-xs sm:text-sm text-[#1E2329]">
                          {formatCurrency(fin.totalAmount, settings.currency)}
                        </p>
                        <p className="text-[11px] text-[#8B95A5]">
                          Bal: {formatCurrency(fin.remainingAmount, settings.currency)}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenInvoice(order)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF8F5] hover:bg-emerald-50 border border-[#E8E4DC] hover:border-emerald-300 text-xs font-semibold text-[#1E2329] hover:text-emerald-700 transition-colors"
                          title="Generate Invoice"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          PDF
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
