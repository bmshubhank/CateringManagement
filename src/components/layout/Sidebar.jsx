import React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  UtensilsCrossed,
  ClipboardList,
  CreditCard,
  BarChart3,
  Settings,
  ChefHat,
  Globe,
  X,
} from 'lucide-react';
import { useCaterPro } from '../../context/CaterProContext';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'events', label: 'Events', icon: CalendarDays },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  onOpenPublicBooking,
}) {
  const { settings, orders, events } = useCaterPro();
  const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length;
  const upcomingEventsCount = events.filter(
    (e) => e.status === 'Upcoming' || e.status === 'Confirmed'
  ).length;

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden no-print"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-[#E8E4DC] flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 no-print ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E8E4DC]">
          <button
            type="button"
            onClick={() => {
              onSelectTab('dashboard');
              onCloseMobile();
            }}
            className="flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 flex items-center justify-center text-white shadow-sm">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-extrabold text-lg tracking-tight text-[#1E2329] block leading-none">
                Cater<span className="text-emerald-600">Pro</span>
              </span>
              <span className="text-[11px] font-medium text-[#8B95A5] block mt-0.5 truncate max-w-[140px]">
                {settings.businessName}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-[#5A6577] hover:bg-[#FAF8F5]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-[#8B95A5]">
            Operations
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badge =
              item.id === 'orders' && pendingOrdersCount > 0
                ? pendingOrdersCount
                : item.id === 'events' && upcomingEventsCount > 0
                ? upcomingEventsCount
                : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                    : 'text-[#5A6577] hover:text-[#1E2329] hover:bg-[#FAF8F5]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-[18px] h-[18px] ${
                      isActive ? 'text-white' : 'text-[#8B95A5]'
                    }`}
                  />
                  {item.label}
                </span>
                {badge !== null && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.id === 'orders'
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Customer Booking Form CTA */}
        <div className="p-4 border-t border-[#E8E4DC] bg-[#FAF8F5]/60">
          <div className="rounded-xl bg-gradient-to-br from-[#FFF7ED] to-white border border-orange-200/80 p-3.5">
            <div className="flex items-center gap-2 text-orange-700 font-bold text-xs">
              <Globe className="w-4 h-4" />
              Customer Portal
            </div>
            <p className="text-[11px] text-[#5A6577] mt-1 leading-relaxed">
              Test or share the live customer event inquiry form.
            </p>
            <button
              type="button"
              onClick={() => {
                onOpenPublicBooking();
                onCloseMobile();
              }}
              className="mt-2.5 w-full py-2 px-3 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition-colors shadow-sm"
            >
              Open Booking Form
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
