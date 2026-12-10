import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { TrendingUp, Award, CalendarCheck, Wallet } from 'lucide-react';
import { useCaterPro } from '../../context/CaterProContext';
import { computeOrderFinancials, formatCurrency } from '../../utils/formatters';

const EVENT_COLORS = ['#059669', '#EA580C', '#0EA5E9', '#8B5CF6', '#F59E0B'];

export default function ReportsModule() {
  const { orders, events, payments, settings } = useCaterPro();

  const analytics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = activeOrders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
    const totalCollected = activeOrders.reduce(
      (s, o) => s + computeOrderFinancials(o, payments).amountPaid,
      0
    );
    const totalPending = Math.max(0, totalRevenue - totalCollected);
    const avgOrderValue = activeOrders.length ? Math.round(totalRevenue / activeOrders.length) : 0;

    // Monthly revenue & orders
    const monthMap = new Map();
    [...activeOrders]
      .sort((a, b) => (a.eventDate || a.createdAt).localeCompare(b.eventDate || b.createdAt))
      .forEach((o) => {
        const d = new Date(`${o.eventDate || o.createdAt || '2026-12-01'}T00:00:00`);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
        const cur = monthMap.get(key) || { month: label, billed: 0, collected: 0, orders: 0 };
        cur.billed += Number(o.totalAmount) || 0;
        cur.collected += computeOrderFinancials(o, payments).amountPaid;
        cur.orders += 1;
        monthMap.set(key, cur);
      });

    // Most popular food items (by guest servings & order frequency)
    const dishMap = new Map();
    activeOrders.forEach((o) => {
      o.items.forEach((item) => {
        const cur = dishMap.get(item.name) || { name: item.name, servings: 0, orders: 0 };
        cur.servings += Number(o.guestCount) || 0;
        cur.orders += 1;
        dishMap.set(item.name, cur);
      });
    });
    const popularDishes = Array.from(dishMap.values())
      .sort((a, b) => b.servings - a.servings)
      .slice(0, 6);

    // Event type stats
    const evtTypeMap = new Map();
    events.forEach((e) => {
      evtTypeMap.set(e.type, (evtTypeMap.get(e.type) || 0) + 1);
    });
    const eventStats = Array.from(evtTypeMap.entries()).map(([name, value], idx) => ({
      name,
      value,
      color: EVENT_COLORS[idx % EVENT_COLORS.length],
    }));

    // Payment status summary
    const paySummary = { Paid: 0, 'Partially Paid': 0, Pending: 0 };
    activeOrders.forEach((o) => {
      const fin = computeOrderFinancials(o, payments);
      paySummary[fin.paymentStatus] = (paySummary[fin.paymentStatus] || 0) + 1;
    });

    return {
      totalRevenue,
      totalCollected,
      totalPending,
      avgOrderValue,
      totalOrders: orders.length,
      activeOrdersCount: activeOrders.length,
      monthlyData: Array.from(monthMap.values()),
      popularDishes,
      eventStats,
      paySummary,
    };
  }, [orders, events, payments]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5">
        <h2 className="font-display text-lg font-bold text-[#1E2329]">
          Reports & Business Analytics
        </h2>
        <p className="text-xs text-[#5A6577] mt-0.5">
          Interactive performance breakdown across revenue, dish popularity, event types, and collections
        </p>
      </div>

      {/* Executive Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5A6577]">
            <span>Booked Order Value</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#1E2329] mt-2">
            {formatCurrency(analytics.totalRevenue, settings.currency)}
          </p>
          <p className="text-xs text-emerald-700 mt-1 font-medium">
            Across {analytics.activeOrdersCount} active orders
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5A6577]">
            <span>Average Order Value</span>
            <Award className="w-4 h-4 text-orange-500" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#1E2329] mt-2">
            {formatCurrency(analytics.avgOrderValue, settings.currency)}
          </p>
          <p className="text-xs text-[#5A6577] mt-1">Per catering contract</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5A6577]">
            <span>Collection Rate</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display text-2xl font-extrabold text-emerald-700 mt-2">
            {analytics.totalRevenue
              ? Math.round((analytics.totalCollected / analytics.totalRevenue) * 100)
              : 0}
            %
          </p>
          <p className="text-xs text-[#5A6577] mt-1">
            {formatCurrency(analytics.totalCollected, settings.currency)} collected
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5A6577]">
            <span>Total Events Booked</span>
            <CalendarCheck className="w-4 h-4 text-sky-600" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#1E2329] mt-2">
            {events.length}
          </p>
          <p className="text-xs text-[#5A6577] mt-1">
            {events.filter((e) => e.status === 'Completed').length} completed events
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Revenue BarChart */}
        <div className="min-w-0 bg-white rounded-2xl border border-[#E8E4DC] p-5 sm:p-6">
          <h3 className="text-base font-bold text-[#1E2329]">Monthly Billed vs Collected</h3>
          <p className="text-xs text-[#5A6577] mb-4">Revenue performance across months</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={analytics.monthlyData}>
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
                    fontSize: '12px',
                  }}
                  formatter={(v) => formatCurrency(v, settings.currency)}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="billed" name="Billed Revenue" fill="#059669" radius={[6, 6, 0, 0]} />
                <Bar dataKey="collected" name="Collected" fill="#EA580C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Most Popular Food Items */}
        <div className="min-w-0 bg-white rounded-2xl border border-[#E8E4DC] p-5 sm:p-6">
          <h3 className="text-base font-bold text-[#1E2329]">Most Popular Food Items</h3>
          <p className="text-xs text-[#5A6577] mb-4">Top dishes ranked by total guest servings</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={analytics.popularDishes} layout="vertical" margin={{ left: 8, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFECE5" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#5A6577' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={115}
                  tick={{ fontSize: 11, fill: '#1E2329' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E8E4DC',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="servings"
                  name="Guest Servings"
                  fill="#059669"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Event Statistics */}
        <div className="min-w-0 bg-white rounded-2xl border border-[#E8E4DC] p-5 sm:p-6">
          <h3 className="text-base font-bold text-[#1E2329]">Event Category Distribution</h3>
          <p className="text-xs text-[#5A6577] mb-4">Breakdown by event type</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={analytics.eventStats}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {analytics.eventStats.map((entry) => (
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
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Summary Breakdown */}
        <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#1E2329]">Payment Settlement Summary</h3>
            <p className="text-xs text-[#5A6577] mb-5">
              Financial health across active catering contracts
            </p>

            <div className="space-y-4">
              {[
                {
                  label: 'Paid in Full',
                  count: analytics.paySummary.Paid,
                  color: 'bg-emerald-600',
                  pill: 'bg-emerald-50 text-emerald-700',
                },
                {
                  label: 'Partially Paid',
                  count: analytics.paySummary['Partially Paid'],
                  color: 'bg-orange-500',
                  pill: 'bg-orange-50 text-orange-700',
                },
                {
                  label: 'Pending Payment',
                  count: analytics.paySummary.Pending,
                  color: 'bg-amber-500',
                  pill: 'bg-amber-50 text-amber-700',
                },
              ].map((item) => {
                const pct = analytics.activeOrdersCount
                  ? Math.round((item.count / analytics.activeOrdersCount) * 100)
                  : 0;
                return (
                  <div key={item.label}>
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className="text-[#1E2329]">{item.label}</span>
                      <span className={`px-2 py-0.5 rounded-full ${item.pill}`}>
                        {item.count} orders ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#FAF8F5] overflow-hidden border border-[#E8E4DC]">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC] flex items-center justify-between">
            <div>
              <p className="text-xs text-[#5A6577]">Outstanding Receivables</p>
              <p className="font-display text-xl font-extrabold text-orange-600">
                {formatCurrency(analytics.totalPending, settings.currency)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#5A6577]">Total Orders</p>
              <p className="font-display text-xl font-extrabold text-[#1E2329]">
                {analytics.totalOrders}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
