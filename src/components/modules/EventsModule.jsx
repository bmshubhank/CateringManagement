import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Search,
  CalendarDays,
  LayoutGrid,
  Table as TableIcon,
  MapPin,
  Users,
  Edit2,
  Trash2,
  Eye,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { useCaterPro } from '../../context/CaterProContext';
import {
  formatDate,
  formatTimeRange,
  getEventEndTime,
  getEventStartTime,
  getTodayLocalDate,
  normalizePhoneNumber,
} from '../../utils/formatters';
import { Modal, StatusBadge, EmptyState } from '../ui/CommonUI';

const EVENT_TYPES = ['Wedding', 'Birthday', 'Corporate', 'Anniversary', 'Other'];
const EVENT_STATUSES = ['Upcoming', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'];

const EMPTY_EVENT = {
  name: '',
  customerName: '',
  customerPhone: '',
  customerEmail: '',
  type: 'Wedding',
  date: '',
  startTime: '10:00',
  endTime: '14:00',
  location: '',
  guests: '',
  specialRequirements: '',
  status: 'Upcoming',
};

export default function EventsModule({ autoOpenCreate, onClearAutoOpen }) {
  const {
    events,
    orders,
    addEvent,
    updateEvent,
    deleteEvent,
    requestConfirm,
    getDateConflicts,
    getEventDependencies,
  } = useCaterPro();

  const todayStr = getTodayLocalDate();
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards' | 'calendar'
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EVENT);
  const [allowPastDate, setAllowPastDate] = useState(false);
  const [errors, setErrors] = useState({});
  const [viewingEvent, setViewingEvent] = useState(null);

  // Calendar state (default to December 2026 where seeded upcoming events live)
  const [calMonth, setCalMonth] = useState(() => new Date(2026, 11, 1));

  useEffect(() => {
    if (autoOpenCreate) {
      openCreateModal();
      onClearAutoOpen?.();
    }
  }, [autoOpenCreate]);

  const openCreateModal = (prefillDate = '') => {
    setEditingId(null);
    setAllowPastDate(Boolean(prefillDate && prefillDate < todayStr));
    setForm({
      ...EMPTY_EVENT,
      date: prefillDate,
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (evt) => {
    setEditingId(evt.id);
    setAllowPastDate(Boolean(evt.date && evt.date < todayStr));
    setForm({
      name: evt.name,
      customerName: evt.customerName,
      customerPhone: evt.customerPhone || '',
      customerEmail: evt.customerEmail || '',
      type: evt.type,
      date: evt.date,
      startTime: getEventStartTime(evt),
      endTime: getEventEndTime(evt),
      location: evt.location,
      guests: String(evt.guests),
      specialRequirements: evt.specialRequirements || '',
      status: evt.status,
    });
    setErrors({});
    setModalOpen(true);
  };

  const filteredEvents = useMemo(() => {
    return events
      .filter((e) => {
        const q = search.trim().toLowerCase();
        const matchesSearch =
          !q ||
          e.name.toLowerCase().includes(q) ||
          e.customerName.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q);
        const matchesType = typeFilter === 'All' || e.type === typeFilter;
        const matchesStatus = statusFilter === 'All' || e.status === statusFilter;
        return matchesSearch && matchesType && matchesStatus;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [events, search, typeFilter, statusFilter]);

  const formConflicts = useMemo(
    () =>
      form.date && form.startTime && form.endTime
        ? getDateConflicts(form.date, form.startTime, form.endTime, editingId)
        : [],
    [form.date, form.startTime, form.endTime, editingId, getDateConflicts]
  );

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Event name is required';
    if (!form.customerName.trim()) e.customerName = 'Customer name is required';
    if (normalizePhoneNumber(form.customerPhone).length < 7) {
      e.customerPhone = 'Valid phone number is required';
    }
    if (form.customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail)) {
      e.customerEmail = 'Enter a valid email address';
    }
    if (!form.date) {
      e.date = 'Event date is required';
    } else if (form.date < todayStr && !allowPastDate) {
      e.date = 'Cannot schedule an event in the past unless explicitly allowed';
    }
    if (!form.startTime) e.startTime = 'Start time is required';
    if (!form.endTime) {
      e.endTime = 'End time is required';
    } else if (form.startTime && form.endTime <= form.startTime) {
      e.endTime = 'End time must be later than start time';
    }
    if (!form.location.trim()) e.location = 'Event location is required';
    if (!form.guests || Number(form.guests) <= 0) e.guests = 'Enter valid guest count';
    if (form.status !== 'Cancelled' && formConflicts.length > 0) {
      e.conflicts = 'This time overlaps an existing event. Choose another time to continue.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    const saved = editingId ? updateEvent(editingId, form) : addEvent(form);
    if (!saved) return;
    setModalOpen(false);
  };

  const handleDelete = (evt) => {
    const { linkedOrders, linkedPayments } = getEventDependencies(evt.id);
    if (linkedOrders.length > 0) {
      const orderList = linkedOrders.map((o) => o.id).join(', ');
      requestConfirm({
        title: 'Cannot Delete Event',
        infoOnly: true,
        confirmLabel: 'Understood',
        message: `"${evt.name}" has ${linkedOrders.length} linked catering order(s) (${orderList}) and ${linkedPayments.length} payment record(s). To prevent broken order references and preserve payment history, delete or unlink the order(s) first, or change the event status to Cancelled.`,
      });
      return;
    }

    requestConfirm({
      title: 'Delete Event?',
      message: `Are you sure you want to remove "${evt.name}" scheduled for ${formatDate(
        evt.date
      )}? This action cannot be undone.`,
      onConfirm: () => deleteEvent(evt.id),
    });
  };

  // Calendar grid generation
  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(
        2,
        '0'
      )}`;
      const dayEvents = events.filter((e) => e.date === dateStr);
      cells.push({ day, dateStr, dayEvents });
    }
    return cells;
  }, [calMonth, events]);

  const conflictEventsCount = useMemo(
    () =>
      events.filter(
        (event) =>
          event.status !== 'Cancelled' &&
          event.status !== 'Completed' &&
          getDateConflicts(
            event.date,
            getEventStartTime(event),
            getEventEndTime(event),
            event.id
          ).length > 0
      ).length,
    [events, getDateConflicts]
  );

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-lg font-bold text-[#1E2329]">
              Events & Booking Schedule
            </h2>
            {conflictEventsCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                {conflictEventsCount} event(s) with time conflicts
              </span>
            )}
          </div>
          <p className="text-xs text-[#5A6577] mt-0.5">
            Manage weddings, corporate galas, birthdays, and detect scheduling conflicts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Mode Toggle */}
          <div className="inline-flex rounded-xl bg-[#FAF8F5] p-1 border border-[#E8E4DC]">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'table'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-[#5A6577] hover:text-[#1E2329]'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'cards'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-[#5A6577] hover:text-[#1E2329]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'calendar'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-[#5A6577] hover:text-[#1E2329]'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Calendar
            </button>
          </div>

          <button
            type="button"
            onClick={() => openCreateModal('')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </button>
        </div>
      </div>

      {/* Filters Bar (for Table & Cards) */}
      {viewMode !== 'calendar' && (
        <div className="bg-white rounded-2xl border border-[#E8E4DC] p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8B95A5] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by event name, customer, or venue..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl focus:outline-none focus:border-emerald-500"
          >
            <option value="All">All Event Types</option>
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl focus:outline-none focus:border-emerald-500"
          >
            <option value="All">All Statuses</option>
            {EVENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* View Mode: Table */}
      {viewMode === 'table' &&
        (filteredEvents.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No matching events"
            description="Try adjusting your filters or create a new catering event."
            action={
              <button
                type="button"
                onClick={() => openCreateModal('')}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Create Event
              </button>
            }
          />
        ) : (
          <div className="bg-white rounded-2xl border border-[#E8E4DC] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-[#E8E4DC] text-[11px] font-bold uppercase tracking-wider text-[#5A6577]">
                    <th className="py-3.5 px-5">Event & Customer</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Date & Time</th>
                    <th className="py-3.5 px-4">Venue</th>
                    <th className="py-3.5 px-4">Guests</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F2EC] text-sm">
                  {filteredEvents.map((evt) => {
                    const conflicts = getDateConflicts(
                      evt.date,
                      getEventStartTime(evt),
                      getEventEndTime(evt),
                      evt.id
                    );
                    return (
                      <tr key={evt.id} className="hover:bg-[#FAF8F5]/70 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-[#1E2329]">{evt.name}</p>
                            {conflicts.length > 0 &&
                              evt.status !== 'Cancelled' &&
                              evt.status !== 'Completed' && (
                              <span
                                title={`Overlaps with: ${conflicts.map((c) => c.name).join(', ')}`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700"
                              >
                                <AlertTriangle className="w-3 h-3" />
                                Conflict
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#5A6577]">{evt.customerName}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-lg bg-[#FAF8F5] border border-[#E8E4DC] text-xs font-semibold text-[#5A6577]">
                            {evt.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <p className="font-semibold text-[#1E2329]">{formatDate(evt.date)}</p>
                          <p className="text-[#8B95A5]">{formatTimeRange(evt)}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#5A6577] max-w-[210px] truncate">
                          {evt.location}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-bold text-[#1E2329]">
                          {evt.guests}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={evt.status} />
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingEvent(evt)}
                              className="p-1.5 rounded-lg text-[#5A6577] hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                              title="View details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(evt)}
                              className="p-1.5 rounded-lg text-[#5A6577] hover:text-orange-600 hover:bg-orange-50 transition-colors"
                              title="Edit event"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(evt)}
                              className="p-1.5 rounded-lg text-[#5A6577] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Delete event"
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
        ))}

      {/* View Mode: Cards */}
      {viewMode === 'cards' &&
        (filteredEvents.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No matching events"
            description="Try adjusting your filters or create a new catering event."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredEvents.map((evt) => {
              const conflicts = getDateConflicts(
                evt.date,
                getEventStartTime(evt),
                getEventEndTime(evt),
                evt.id
              );
              return (
                <div
                  key={evt.id}
                  className="bg-white rounded-2xl border border-[#E8E4DC] p-5 hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#FAF8F5] border border-[#E8E4DC] text-[11px] font-bold text-[#5A6577]">
                        {evt.type}
                      </span>
                      <StatusBadge status={evt.status} />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#1E2329] mt-3">
                      {evt.name}
                    </h3>
                    <p className="text-xs font-medium text-emerald-700 mt-0.5">
                      {evt.customerName}
                    </p>

                    <div className="mt-4 space-y-2 text-xs text-[#5A6577]">
                      <div className="flex items-center gap-2">
                        <CalendarDays className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-semibold text-[#1E2329]">
                          {formatDate(evt.date)}
                        </span>
                        <span className="text-[#8B95A5]">• {formatTimeRange(evt)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                        <span className="truncate">{evt.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>{evt.guests} Guests</span>
                      </div>
                    </div>

                    {conflicts.length > 0 &&
                      evt.status !== 'Cancelled' &&
                      evt.status !== 'Completed' && (
                      <div className="mt-3 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2 text-[11px] font-semibold text-amber-800">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        Overlaps with {conflicts.length} event(s) on this date
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-[#F5F2EC] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setViewingEvent(evt)}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                    >
                      View Details →
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(evt)}
                        className="p-1.5 rounded-lg text-[#5A6577] hover:text-orange-600 hover:bg-orange-50"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(evt)}
                        className="p-1.5 rounded-lg text-[#5A6577] hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {/* View Mode: Calendar */}
      {viewMode === 'calendar' && (
        <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-display text-lg font-bold text-[#1E2329]">
                {calMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </h3>
              <p className="text-xs text-[#5A6577]">
                Click any date to schedule an event, or click an event pill for details
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCalMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
                }
                className="p-2 rounded-xl border border-[#E8E4DC] hover:bg-[#FAF8F5]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCalMonth(new Date(2026, 11, 1))}
                className="px-3 py-1.5 rounded-xl border border-[#E8E4DC] text-xs font-semibold hover:bg-[#FAF8F5]"
              >
                Dec 2026
              </button>
              <button
                type="button"
                onClick={() =>
                  setCalMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
                }
                className="p-2 rounded-xl border border-[#E8E4DC] hover:bg-[#FAF8F5]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-[#8B95A5] mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {calendarDays.map((cell, idx) => {
                  if (!cell) {
                    return (
                      <div key={`empty-${idx}`} className="min-h-[96px] rounded-xl bg-[#FAF8F5]/40" />
                    );
                  }
                  const activeOnDay = cell.dayEvents.filter(
                    (event) => event.status !== 'Cancelled' && event.status !== 'Completed'
                  );
                  const hasConflict = activeOnDay.some(
                    (event) =>
                      getDateConflicts(
                        event.date,
                        getEventStartTime(event),
                        getEventEndTime(event),
                        event.id
                      ).length > 0
                  );
                  return (
                    <div
                      key={cell.dateStr}
                      onClick={() => openCreateModal(cell.dateStr)}
                      className={`min-h-[96px] rounded-xl border p-2 cursor-pointer transition-colors flex flex-col ${
                        hasConflict
                          ? 'bg-amber-50/60 border-amber-300 hover:border-amber-400'
                          : 'bg-[#FAF8F5]/60 border-[#E8E4DC] hover:border-emerald-400 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1E2329]">{cell.day}</span>
                        {hasConflict && (
                          <AlertTriangle
                            className="w-3.5 h-3.5 text-amber-600"
                            title="Multiple events on this date"
                          />
                        )}
                      </div>
                      <div className="mt-1.5 space-y-1 overflow-y-auto max-h-[68px]">
                        {cell.dayEvents.map((evt) => (
                          <button
                            key={evt.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingEvent(evt);
                            }}
                            className={`w-full text-left px-1.5 py-1 rounded-md text-[10px] font-semibold truncate block ${
                              evt.status === 'Cancelled'
                                ? 'bg-rose-100 text-rose-700 line-through'
                                : evt.status === 'Completed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-emerald-600 text-white'
                            }`}
                          >
                            {formatTimeRange(evt)} · {evt.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Event Details' : 'Create New Catering Event'}
        subtitle="Fill in event details. Automatic conflict checks run on the selected date."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Event Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Mehta Grand Wedding Reception"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
              {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                placeholder="Enter customer name"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white focus:outline-none focus:border-emerald-500"
              />
              {errors.customerName && (
                <p className="text-xs text-rose-600 mt-1">{errors.customerName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Customer Phone Number *
              </label>
              <input
                type="tel"
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white focus:outline-none focus:border-emerald-500"
              />
              {errors.customerPhone && (
                <p className="text-xs text-rose-600 mt-1">{errors.customerPhone}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Customer Email (optional)
              </label>
              <input
                type="email"
                value={form.customerEmail}
                onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                placeholder="customer@example.com"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white focus:outline-none focus:border-emerald-500"
              />
              {errors.customerEmail && (
                <p className="text-xs text-rose-600 mt-1">{errors.customerEmail}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Event Type *
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white focus:outline-none focus:border-emerald-500"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Event Status *
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white focus:outline-none focus:border-emerald-500"
              >
                {EVENT_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Event Date *
              </label>
              <input
                type="date"
                min={allowPastDate ? undefined : todayStr}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5A6577] cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowPastDate}
                  onChange={(e) => setAllowPastDate(e.target.checked)}
                  className="w-3.5 h-3.5 accent-emerald-600 rounded"
                />
                Allow past date (historical/completed record)
              </label>
              {errors.date && <p className="text-xs text-rose-600 mt-1">{errors.date}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Number of Guests *
              </label>
              <input
                type="number"
                min="1"
                value={form.guests}
                onChange={(e) => setForm({ ...form, guests: e.target.value })}
                placeholder="e.g. 200"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              {errors.guests && <p className="text-xs text-rose-600 mt-1">{errors.guests}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Start Time *
              </label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              {errors.startTime && (
                <p className="text-xs text-rose-600 mt-1">{errors.startTime}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                End Time *
              </label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              {errors.endTime && <p className="text-xs text-rose-600 mt-1">{errors.endTime}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Event Location / Venue *
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Taj Palace Courtyard, New Delhi"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              {errors.location && <p className="text-xs text-rose-600 mt-1">{errors.location}</p>}
            </div>

            {formConflicts.length > 0 && form.status !== 'Cancelled' && (
              <div className="sm:col-span-2 rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div className="text-xs space-y-1">
                  <p className="font-bold">
                    Schedule Conflict on {formatDate(form.date)}:
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 text-amber-800">
                    {formConflicts.map((c) => (
                      <li key={c.id}>
                        <span className="font-semibold">{c.name}</span> — {formatTimeRange(c)} at{' '}
                        {c.location} ({c.guests} guests)
                      </li>
                    ))}
                  </ul>
                  {errors.conflicts && (
                    <p className="font-semibold text-rose-700 pt-0.5">{errors.conflicts}</p>
                  )}
                </div>
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5A6577] mb-1">
                Special Requirements
              </label>
              <textarea
                rows={2}
                value={form.specialRequirements}
                onChange={(e) => setForm({ ...form, specialRequirements: e.target.value })}
                placeholder="Dietary preferences, live counters, serving style..."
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
              {editingId ? 'Save Changes' : 'Schedule Event'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Event Details Modal */}
      <Modal
        open={Boolean(viewingEvent)}
        onClose={() => setViewingEvent(null)}
        title={viewingEvent?.name || 'Event Details'}
        subtitle={viewingEvent ? `${viewingEvent.id} • ${viewingEvent.type}` : ''}
      >
        {viewingEvent && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-[#FAF8F5] p-4 rounded-xl border border-[#E8E4DC]">
              <div>
                <p className="text-xs text-[#5A6577]">Customer</p>
                <p className="text-sm font-bold text-[#1E2329]">{viewingEvent.customerName}</p>
                <p className="text-xs text-[#5A6577] mt-0.5">
                  {viewingEvent.customerPhone || 'No phone number'}
                  {viewingEvent.customerEmail ? ` • ${viewingEvent.customerEmail}` : ''}
                </p>
              </div>
              <StatusBadge status={viewingEvent.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3.5 rounded-xl border border-[#E8E4DC]">
                <p className="text-xs text-[#8B95A5] flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5 text-emerald-600" /> Date & Time
                </p>
                <p className="font-semibold mt-1">
                  {formatDate(viewingEvent.date)} • {formatTimeRange(viewingEvent)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-[#E8E4DC]">
                <p className="text-xs text-[#8B95A5] flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-orange-500" /> Expected Guests
                </p>
                <p className="font-semibold mt-1">{viewingEvent.guests} Guests</p>
              </div>
              <div className="sm:col-span-2 p-3.5 rounded-xl border border-[#E8E4DC]">
                <p className="text-xs text-[#8B95A5] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Location
                </p>
                <p className="font-semibold mt-1">{viewingEvent.location}</p>
              </div>
              <div className="sm:col-span-2 p-3.5 rounded-xl border border-[#E8E4DC]">
                <p className="text-xs text-[#8B95A5] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-sky-600" /> Special Requirements
                </p>
                <p className="text-xs text-[#1E2329] mt-1 leading-relaxed">
                  {viewingEvent.specialRequirements || 'None specified.'}
                </p>
              </div>
            </div>

            <div className="pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8B95A5] mb-2">
                Linked Catering Orders
              </p>
              {orders.filter((o) => o.eventId === viewingEvent.id).length === 0 ? (
                <p className="text-xs text-[#5A6577] bg-[#FAF8F5] p-3 rounded-xl border border-[#E8E4DC]">
                  No catering order linked to this event yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {orders
                    .filter((o) => o.eventId === viewingEvent.id)
                    .map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC] text-xs"
                      >
                        <span className="font-bold text-emerald-700">{o.id}</span>
                        <span>{o.items.length} menu items</span>
                        <StatusBadge status={o.status} />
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
