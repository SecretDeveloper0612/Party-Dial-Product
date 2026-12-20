'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Plus,
  Trash2,
  Unlock,
  Loader2,
  Info,
} from 'lucide-react';

export interface BlockedDateEntry {
  date: string; // YYYY-MM-DD
  reason?: string;
}

interface CalendarEvent {
  day: number;
  isoDate?: string;
  type: string;
  time: string;
  host: string;
  status: string;
  pax: number;
}

interface VenueCalendarProps {
  venueId?: string;
  venueName?: string;
  blockedDates: BlockedDateEntry[];
  onSaveBlockedDates: (nextDates: BlockedDateEntry[]) => Promise<boolean>;
  calendarEvents?: CalendarEvent[];
  showToast?: (message: string, type?: 'success' | 'error') => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const QUICK_REASONS = [
  'Booked Offline',
  'Wedding Event',
  'Private Function',
  'Maintenance',
];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function formatReadableDate(iso: string): string {
  const parts = iso.split('-').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function VenueCalendar({
  venueName = 'Your Venue',
  blockedDates = [],
  onSaveBlockedDates,
  calendarEvents = [],
  showToast,
}: VenueCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedIso, setSelectedIso] = useState(todayIso);
  const [reasonInput, setReasonInput] = useState('Booked Offline');
  const [rangeStart, setRangeStart] = useState(todayIso);
  const [rangeEnd, setRangeEnd] = useState(todayIso);
  const [rangeReason, setRangeReason] = useState('Booked Offline');
  const [isSaving, setIsSaving] = useState(false);

  const blockedMap = useMemo(() => {
    const map = new Map<string, BlockedDateEntry>();
    for (const item of blockedDates) {
      if (item?.date) map.set(item.date, item);
    }
    return map;
  }, [blockedDates]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const selectedBlockedEntry = blockedMap.get(selectedIso);
  const selectedDayEvents = useMemo(
    () =>
      calendarEvents.filter((e) => {
        if (e.isoDate) return e.isoDate === selectedIso;
        const selectedDateObj = new Date(selectedIso + 'T00:00:00');
        return (
          selectedDateObj.getMonth() === today.getMonth() &&
          selectedDateObj.getFullYear() === today.getFullYear() &&
          e.day === selectedDateObj.getDate()
        );
      }),
    [calendarEvents, selectedIso, today]
  );

  const upcomingBlocked = useMemo(
    () =>
      [...blockedDates]
        .filter((b) => b.date >= todayIso)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [blockedDates, todayIso]
  );

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleToggleSelectedDate = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const next = new Map(blockedMap);
      if (next.has(selectedIso)) {
        next.delete(selectedIso);
      } else {
        next.set(selectedIso, {
          date: selectedIso,
          reason: reasonInput.trim() || 'Booked / Unavailable',
        });
      }
      const nextArray = Array.from(next.values()).sort((a, b) =>
        a.date.localeCompare(b.date)
      );
      await onSaveBlockedDates(nextArray);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnblockSingle = async (dateIso: string) => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const nextArray = blockedDates.filter((d) => d.date !== dateIso);
      await onSaveBlockedDates(nextArray);
    } finally {
      setIsSaving(false);
    }
  };

  const handleBlockRange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rangeStart || !rangeEnd) return;
    if (rangeEnd < rangeStart) {
      showToast?.('End date must be on or after start date.', 'error');
      return;
    }

    const start = new Date(`${rangeStart}T00:00:00`);
    const end = new Date(`${rangeEnd}T00:00:00`);
    const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 90) {
      showToast?.('Please block at most 90 days at once.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const next = new Map(blockedMap);
      const cursor = new Date(start);
      while (cursor <= end) {
        const iso = toIsoDate(
          cursor.getFullYear(),
          cursor.getMonth(),
          cursor.getDate()
        );
        next.set(iso, {
          date: iso,
          reason: rangeReason.trim() || 'Booked / Unavailable',
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      const nextArray = Array.from(next.values()).sort((a, b) =>
        a.date.localeCompare(b.date)
      );
      await onSaveBlockedDates(nextArray);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#9d50bb] mb-1">
            <CalendarDays size={15} />
            <span>Availability Calendar</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
            Block Unavailable Dates
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Mark booked or unavailable dates for <span className="font-medium text-slate-700">{venueName}</span>. Customers searching on PartyDial for a specific date will only see available venues.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-100 text-center">
            <p className="text-lg font-semibold text-rose-600 leading-none">
              {upcomingBlocked.length}
            </p>
            <p className="text-[11px] text-rose-500 mt-1">Upcoming Blocked</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Interactive Month Calendar */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
          {/* Month Controls */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous month"
                className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 min-w-[160px] text-center">
                {monthLabel}
              </h2>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next month"
                className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                Blocked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Booked Lead
              </span>
              <button
                type="button"
                onClick={() => {
                  setViewYear(today.getFullYear());
                  setViewMonth(today.getMonth());
                  setSelectedIso(todayIso);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors cursor-pointer"
              >
                Today
              </button>
            </div>
          </div>

          {/* Weekday Row */}
          <div className="grid grid-cols-7 gap-2 mb-2">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-xs font-medium text-slate-400 py-1.5"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: firstWeekday }).map((_, idx) => (
              <div key={`empty-${idx}`} className="min-h-[76px] sm:min-h-[88px] rounded-xl bg-slate-50/50" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const iso = toIsoDate(viewYear, viewMonth, dayNum);
              const blockedInfo = blockedMap.get(iso);
              const isSelected = selectedIso === iso;
              const isToday = iso === todayIso;
              const isPast = iso < todayIso;
              const hasLead = calendarEvents.some((e) =>
                e.isoDate
                  ? e.isoDate === iso
                  : viewMonth === today.getMonth() &&
                    viewYear === today.getFullYear() &&
                    e.day === dayNum
              );

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    setSelectedIso(iso);
                    if (blockedInfo?.reason) setReasonInput(blockedInfo.reason);
                  }}
                  className={`min-h-[76px] sm:min-h-[88px] p-2 sm:p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'ring-2 ring-[#9d50bb] border-[#9d50bb] bg-purple-50/40'
                      : blockedInfo
                      ? 'border-rose-200 bg-rose-50/70 hover:bg-rose-50'
                      : isToday
                      ? 'border-indigo-200 bg-indigo-50/40 hover:bg-indigo-50/70'
                      : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                  } ${isPast && !blockedInfo ? 'opacity-65' : ''}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs sm:text-sm font-medium ${
                        blockedInfo
                          ? 'text-rose-700'
                          : isToday
                          ? 'text-[#9d50bb] font-semibold'
                          : 'text-slate-800'
                      }`}
                    >
                      {dayNum}
                    </span>
                    <div className="flex items-center gap-1">
                      {hasLead && (
                        <span
                          className="w-2 h-2 rounded-full bg-emerald-500"
                          title="Booked lead on this date"
                        />
                      )}
                      {blockedInfo && <Lock size={12} className="text-rose-500" />}
                    </div>
                  </div>

                  {blockedInfo ? (
                    <span className="text-[10px] font-medium text-rose-700 bg-rose-100/90 px-1.5 py-0.5 rounded truncate w-full">
                      {blockedInfo.reason || 'Blocked'}
                    </span>
                  ) : hasLead ? (
                    <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded truncate w-full">
                      Booked Lead
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400">Available</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Controls + Bulk Range + Upcoming Blocked List */}
        <div className="xl:col-span-4 space-y-5">
          {/* Selected Date Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-400 font-medium">Selected Date</p>
                <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
                  {formatReadableDate(selectedIso)}
                </h3>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                  selectedBlockedEntry
                    ? 'bg-rose-50 text-rose-600 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {selectedBlockedEntry ? 'Blocked' : 'Available'}
              </span>
            </div>

            {selectedDayEvents.length > 0 && (
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 space-y-1.5">
                <p className="text-xs font-medium text-emerald-800">
                  Booked Leads ({selectedDayEvents.length})
                </p>
                {selectedDayEvents.map((evt, idx) => (
                  <p key={idx} className="text-xs text-emerald-700">
                    {evt.host} • {evt.type} {evt.pax > 0 ? `(${evt.pax} Pax)` : ''}
                  </p>
                ))}
              </div>
            )}

            {!selectedBlockedEntry ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1.5">
                    Block Reason (Internal / Optional)
                  </label>
                  <input
                    type="text"
                    value={reasonInput}
                    onChange={(e) => setReasonInput(e.target.value)}
                    placeholder="e.g. Wedding Event, Booked Offline"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 outline-none focus:border-[#9d50bb] focus:bg-white"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_REASONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setReasonInput(r)}
                      className={`px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer ${
                        reasonInput === r
                          ? 'bg-purple-50 border-[#9d50bb]/40 text-[#9d50bb] font-medium'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-100 text-xs text-rose-700 flex items-start gap-2">
                <Info size={14} className="shrink-0 mt-0.5" />
                <span>
                  Blocked reason: <strong>{selectedBlockedEntry.reason || 'Unavailable'}</strong>.
                  Venues blocked on this date are hidden when customers filter by this date.
                </span>
              </div>
            )}

            <button
              type="button"
              disabled={isSaving}
              onClick={handleToggleSelectedDate}
              className={`w-full py-3 px-4 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 ${
                selectedBlockedEntry
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-rose-600 hover:bg-rose-700 text-white'
              }`}
            >
              {isSaving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : selectedBlockedEntry ? (
                <>
                  <Unlock size={16} />
                  <span>Unblock This Date</span>
                </>
              ) : (
                <>
                  <Lock size={16} />
                  <span>Block This Date</span>
                </>
              )}
            </button>
          </div>

          {/* Bulk Date Range Block */}
          <form
            onSubmit={handleBlockRange}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3.5"
          >
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Plus size={15} className="text-[#9d50bb]" />
              Block Multiple Dates (Range)
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500 block mb-1">From</label>
                <input
                  type="date"
                  required
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-[#9d50bb]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">To</label>
                <input
                  type="date"
                  required
                  min={rangeStart}
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-[#9d50bb]"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Reason</label>
              <input
                type="text"
                value={rangeReason}
                onChange={(e) => setRangeReason(e.target.value)}
                placeholder="e.g. Multi-day wedding booking"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-[#9d50bb]"
              />
            </div>
            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Block Date Range'}
            </button>
          </form>

          {/* Upcoming Blocked Dates List */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Upcoming Blocked Dates ({upcomingBlocked.length})
            </h3>
            {upcomingBlocked.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500 flex flex-col items-center gap-1.5">
                <CheckCircle2 size={18} className="text-emerald-500" />
                <span>All upcoming dates are open for bookings.</span>
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {upcomingBlocked.map((item) => (
                  <div
                    key={item.date}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-rose-50/70 border border-rose-100"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedIso(item.date)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-medium text-slate-900">
                        {formatReadableDate(item.date)}
                      </p>
                      <p className="text-[11px] text-rose-600 truncate">
                        {item.reason || 'Unavailable'}
                      </p>
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleUnblockSingle(item.date)}
                      aria-label={`Unblock ${item.date}`}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-100 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
