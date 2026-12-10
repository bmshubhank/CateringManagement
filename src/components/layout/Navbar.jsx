import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  Menu,
  CalendarClock,
  AlertTriangle,
  Wallet,
  CalendarDays,
  Users,
  ClipboardList,
  UtensilsCrossed,
  Settings,
  Globe,
  ChevronDown,
} from 'lucide-react';
import { useCaterPro } from '../../context/CaterProContext';
import { computeOrderFinancials, formatCurrency, formatDate, getDaysUntil } from '../../utils/formatters';

export default function Navbar({
  activeTab,
  onSelectTab,
  onOpenMobileMenu,
  onOpenPublicBooking,
}) {
  const { events, customers, orders, menuItems, payments, settings } = useCaterPro();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Build smart notifications: upcoming events, date conflicts, pending payments
  const notifications = useMemo(() => {
    const items = [];

    // 1. Booking date conflicts
    const dateGroups = {};
    events
      .filter((e) => e.status !== 'Cancelled')
      .forEach((e) => {
        if (!dateGroups[e.date]) dateGroups[e.date] = [];
        dateGroups[e.date].push(e);
      });

    Object.entries(dateGroups).forEach(([date, list]) => {
      if (list.length > 1) {
        items.push({
          id: `conflict-${date}`,
          type: 'conflict',
          title: `Schedule Overlap on ${formatDate(date)}`,
          detail: `${list.length} events booked on the same day (${list
            .map((x) => x.name)
            .join(', ')}).`,
          targetTab: 'events',
        });
      }
    });

    // 2. Upcoming events within next 14 days
    events
      .filter((e) => e.status !== 'Cancelled' && e.status !== 'Completed')
      .forEach((e) => {
        const days = getDaysUntil(e.date);
        if (days !== null && days >= 0 && days <= 14) {
          items.push({
            id: `upcoming-${e.id}`,
            type: 'upcoming',
            title: days === 0 ? `Event Today: ${e.name}` : `${e.name} in ${days}d`,
            detail: `${e.guests} guests • ${e.location}`,
            targetTab: 'events',
          });
        }
      });

    // 3. Pending balances
    orders
      .filter((o) => o.status !== 'Cancelled')
      .forEach((o) => {
        const fin = computeOrderFinancials(o, payments);
        if (fin.remainingAmount > 0) {
          items.push({
            id: `pay-${o.id}`,
            type: 'payment',
            title: `Balance Due: ${o.customerName}`,
            detail: `${formatCurrency(fin.remainingAmount, settings.currency)} pending for ${o.id}`,
            targetTab: 'payments',
          });
        }
      });

    return items.slice(0, 8);
  }, [events, orders, payments, settings.currency]);

  // Global search results
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];

    events.forEach((e) => {
      if (
        e.name.toLowerCase().includes(q) ||
        e.customerName.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q)
      ) {
        results.push({
          id: e.id,
          label: e.name,
          sub: `Event • ${formatDate(e.date)} • ${e.customerName}`,
          tab: 'events',
          icon: CalendarDays,
        });
      }
    });

    customers.forEach((c) => {
      if (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      ) {
        results.push({
          id: c.id,
          label: c.fullName,
          sub: `Customer • ${c.phone}`,
          tab: 'customers',
          icon: Users,
        });
      }
    });

    orders.forEach((o) => {
      if (
        o.id.toLowerCase().includes(q) ||
        o.eventName.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q)
      ) {
        results.push({
          id: o.id,
          label: `${o.id} — ${o.eventName}`,
          sub: `Order • ${o.status} • ${formatCurrency(o.totalAmount, settings.currency)}`,
          tab: 'orders',
          icon: ClipboardList,
        });
      }
    });

    menuItems.forEach((m) => {
      if (m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)) {
        results.push({
          id: m.id,
          label: m.name,
          sub: `Menu • ${m.category} • ${formatCurrency(m.pricePerPerson, settings.currency)}/guest`,
          tab: 'menu',
          icon: UtensilsCrossed,
        });
      }
    });

    return results.slice(0, 8);
  }, [searchQuery, events, customers, orders, menuItems, settings.currency]);

  const pageTitles = {
    dashboard: 'Executive Dashboard',
    events: 'Event Management',
    customers: 'Customer Directory',
    menu: 'Menu & Dishes',
    orders: 'Catering Orders',
    payments: 'Payment Ledger',
    reports: 'Reports & Analytics',
    settings: 'Business Settings',
  };

  const initials = settings.ownerName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="h-16 bg-white/95 backdrop-blur border-b border-[#E8E4DC] px-4 lg:px-8 flex items-center justify-between gap-3 sticky top-0 z-30 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl border border-[#E8E4DC] text-[#1E2329] hover:bg-[#FAF8F5] shrink-0"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display text-base sm:text-lg font-bold text-[#1E2329] leading-tight truncate">
            {pageTitles[activeTab] || 'CaterPro'}
          </h1>
          <p className="hidden sm:block text-xs text-[#8B95A5]">
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </p>
        </div>
      </div>

      {/* Right actions: Global Search, Notifications, Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Global Search */}
        <div ref={searchRef} className="relative hidden md:block w-72 lg:w-80">
          <Search className="w-4 h-4 text-[#8B95A5] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search events, clients, orders, dishes..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl text-[#1E2329] placeholder:text-[#8B95A5] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
          />

          {searchOpen && searchQuery.trim() && (
            <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-[#E8E4DC] shadow-xl overflow-hidden z-50">
              {searchResults.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-[#8B95A5]">
                  No matching records found for "{searchQuery}"
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto divide-y divide-[#F5F2EC]">
                  {searchResults.map((res) => {
                    const Icon = res.icon;
                    return (
                      <button
                        key={`${res.tab}-${res.id}`}
                        type="button"
                        onClick={() => {
                          onSelectTab(res.tab);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#FAF8F5] text-left transition-colors"
                      >
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#1E2329] truncate">
                            {res.label}
                          </p>
                          <p className="text-xs text-[#5A6577] truncate">{res.sub}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications Bell */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC] text-[#5A6577] hover:text-[#1E2329] hover:border-[#D6D0C4] transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                {notifications.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute -right-12 sm:right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm sm:w-96 bg-white rounded-2xl border border-[#E8E4DC] shadow-xl overflow-hidden z-50">
              <div className="px-4 py-3 bg-[#FAF8F5] border-b border-[#E8E4DC] flex items-center justify-between">
                <span className="text-sm font-bold text-[#1E2329]">Operational Alerts</span>
                <span className="text-xs font-semibold text-orange-600">
                  {notifications.length} active
                </span>
              </div>
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#8B95A5]">
                  All clear! No pending alerts or schedule overlaps.
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto divide-y divide-[#F5F2EC]">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(n.targetTab);
                        setNotifOpen(false);
                      }}
                      className="w-full flex items-start gap-3 px-4 py-3 hover:bg-[#FAF8F5] text-left transition-colors"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          n.type === 'conflict'
                            ? 'bg-rose-50 text-rose-600'
                            : n.type === 'payment'
                            ? 'bg-orange-50 text-orange-600'
                            : 'bg-emerald-50 text-emerald-600'
                        }`}
                      >
                        {n.type === 'conflict' ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : n.type === 'payment' ? (
                          <Wallet className="w-4 h-4" />
                        ) : (
                          <CalendarClock className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#1E2329]">{n.title}</p>
                        <p className="text-xs text-[#5A6577] mt-0.5 line-clamp-2">{n.detail}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] hover:border-[#D6D0C4] transition-colors"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
              {initials || 'CP'}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-bold text-[#1E2329] leading-tight">
                {settings.ownerName}
              </p>
              <p className="text-[11px] text-[#8B95A5] leading-tight">{settings.ownerRole}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#8B95A5] hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-[#E8E4DC] shadow-xl overflow-hidden z-50 py-1.5">
              <div className="px-4 py-2.5 border-b border-[#F5F2EC]">
                <p className="text-xs font-bold text-[#1E2329] truncate">
                  {settings.businessName}
                </p>
                <p className="text-[11px] text-[#5A6577] truncate">{settings.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onOpenPublicBooking();
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#1E2329] hover:bg-[#FAF8F5]"
              >
                <Globe className="w-4 h-4 text-orange-600" />
                Customer Booking Form
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectTab('settings');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#1E2329] hover:bg-[#FAF8F5]"
              >
                <Settings className="w-4 h-4 text-emerald-600" />
                Business Settings
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
