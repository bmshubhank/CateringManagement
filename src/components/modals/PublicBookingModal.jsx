import React, { useState } from 'react';
import { CalendarDays, Users, MapPin, Sparkles, AlertTriangle } from 'lucide-react';
import { Modal } from '../ui/CommonUI';
import { useCaterPro } from '../../context/CaterProContext';
import {
  formatDate,
  formatTimeRange,
  getTodayLocalDate,
  normalizePhoneNumber,
} from '../../utils/formatters';

export default function PublicBookingModal({ open, onClose }) {
  const { submitPublicBooking, getDateConflicts, settings } = useCaterPro();
  const todayStr = getTodayLocalDate();

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    eventName: '',
    eventType: 'Wedding',
    eventDate: '',
    startTime: '19:00',
    endTime: '23:00',
    location: '',
    guests: '100',
    specialRequirements: '',
  });
  const [errors, setErrors] = useState({});

  const conflicts =
    form.eventDate && form.startTime && form.endTime
      ? getDateConflicts(form.eventDate, form.startTime, form.endTime)
      : [];

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Your full name is required';
    if (normalizePhoneNumber(form.phone).length < 7) e.phone = 'Valid phone number required';
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = 'Enter a valid email address';
    }
    if (!form.eventName.trim()) e.eventName = 'Event title is required';
    if (!form.eventDate) {
      e.eventDate = 'Event date is required';
    } else if (form.eventDate < todayStr) {
      e.eventDate = 'Event date cannot be in the past';
    }
    if (!form.startTime) e.startTime = 'Start time is required';
    if (!form.endTime) {
      e.endTime = 'End time is required';
    } else if (form.startTime && form.endTime <= form.startTime) {
      e.endTime = 'End time must be later than start time';
    }
    if (conflicts.length > 0) {
      e.conflicts = 'This time overlaps an existing event. Choose another time.';
    }
    if (!form.location.trim()) e.location = 'Venue/location is required';
    if (!form.guests || Number(form.guests) < 10) e.guests = 'Minimum 10 guests required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    const saved = submitPublicBooking(form);
    if (!saved) return;
    setForm({
      fullName: '',
      phone: '',
      email: '',
      eventName: '',
      eventType: 'Wedding',
      eventDate: '',
      startTime: '19:00',
      endTime: '23:00',
      location: '',
      guests: '100',
      specialRequirements: '',
    });
    setErrors({});
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Customer Event Booking Portal"
      subtitle={`Public inquiry form for ${settings.businessName} — submissions automatically register customer & event`}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-gradient-to-r from-emerald-50 to-orange-50 border border-emerald-200/70 p-3.5 flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-xs text-[#1E2329]">
            Submit an inquiry as a customer to see live onboarding into the{' '}
            <span className="font-bold">Customers</span> and{' '}
            <span className="font-bold">Events</span> modules with instant conflict detection.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">Full Name *</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="e.g. Rohan Verma"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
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
              placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            {errors.phone && <p className="text-xs text-rose-600 mt-1">{errors.phone}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">
              Email (optional)
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="rohan@example.com"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">Event Type *</label>
            <select
              value={form.eventType}
              onChange={(e) => setForm({ ...form, eventType: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            >
              <option>Wedding</option>
              <option>Birthday</option>
              <option>Corporate</option>
              <option>Anniversary</option>
              <option>Other</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">
              Event Title *
            </label>
            <input
              type="text"
              value={form.eventName}
              onChange={(e) => setForm({ ...form, eventName: e.target.value })}
              placeholder="e.g. Verma Family Reception Dinner"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            {errors.eventName && <p className="text-xs text-rose-600 mt-1">{errors.eventName}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5" /> Event Date *
              </span>
            </label>
            <input
              type="date"
              min={todayStr}
              value={form.eventDate}
              onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            {errors.eventDate && <p className="text-xs text-rose-600 mt-1">{errors.eventDate}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">Start Time *</label>
            <input
              type="time"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            {errors.startTime && <p className="text-xs text-rose-600 mt-1">{errors.startTime}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">End Time *</label>
            <input
              type="time"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            {errors.endTime && <p className="text-xs text-rose-600 mt-1">{errors.endTime}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> Estimated Guests *
              </span>
            </label>
            <input
              type="number"
              min="10"
              value={form.guests}
              onChange={(e) => setForm({ ...form, guests: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            {errors.guests && <p className="text-xs text-rose-600 mt-1">{errors.guests}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> Venue / Location *
              </span>
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g. Ritz-Carlton Banquet Hall, Pune"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            {errors.location && <p className="text-xs text-rose-600 mt-1">{errors.location}</p>}
          </div>

          {conflicts.length > 0 && (
            <div className="sm:col-span-2 rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5 text-amber-800">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div className="text-xs space-y-1">
                <p>
                  <span className="font-bold">Schedule Conflict on {formatDate(form.eventDate)}:</span>
                </p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {conflicts.map((event) => (
                    <li key={event.id}>
                      {event.name} — {formatTimeRange(event)}
                    </li>
                  ))}
                </ul>
                {errors.conflicts && (
                  <p className="font-semibold text-rose-700">{errors.conflicts}</p>
                )}
              </div>
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#5A6577] mb-1">
              Special Dietary or Setup Requirements
            </label>
            <textarea
              rows={2}
              value={form.specialRequirements}
              onChange={(e) => setForm({ ...form, specialRequirements: e.target.value })}
              placeholder="Jain options, live chaat counters, vegan desserts..."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-[#E8E4DC]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold rounded-xl border border-[#E8E4DC] text-[#5A6577] hover:bg-[#FAF8F5]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold rounded-xl bg-orange-600 hover:bg-orange-700 text-white shadow-sm transition-colors"
          >
            Submit Booking Request
          </button>
        </div>
      </form>
    </Modal>
  );
}
