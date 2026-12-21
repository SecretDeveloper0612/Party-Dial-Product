"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Ticket,
  Search,
  RefreshCw,
  MapPin,
  Calendar,
  Users,
  IndianRupee,
  ShieldCheck,
  ShieldAlert,
  PauseCircle,
  PlayCircle,
  Lock,
  Trash2,
  Eye,
  X,
  Download,
  ChevronDown,
  ChevronRight,
  Landmark,
  CheckCircle2,
  XCircle,
  ListFilter,
  Building2,
  UserCheck,
  ArrowUpDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PartyTicketTier {
  id: string;
  name: string;
  description?: string;
  price: number;
  totalQty: number;
  soldQty: number;
  maxPerBooking: number;
  perks?: string[];
}

interface HostPayoutDetails {
  accountHolderName?: string;
  accountNumber?: string;
  ifscCode?: string;
  bankName?: string;
  accountType?: "savings" | "current";
  upiId?: string;
  panNumber?: string;
  gstin?: string;
}

interface PartyEvent {
  id: string;
  slug: string;
  title: string;
  tagline?: string;
  category: string;
  hostType: "venue" | "user";
  hostName: string;
  hostVerified: boolean;
  hostContact?: string;
  venueName?: string;
  city: string;
  locality: string;
  fullAddress?: string;
  dateISO: string;
  dateLabel: string;
  timeLabel: string;
  lastBookingDate?: string;
  cancellationPolicy?: string;
  ageLimit?: string;
  bookingStatus?: "live" | "paused" | "closed";
  bookingMode?: "tiers" | "rsvp";
  passcode?: string;
  coverImage?: string;
  tiers: PartyTicketTier[];
  payoutDetails?: HostPayoutDetails;
  isUserCreated?: boolean;
}

interface BookedTicketItem {
  ticketId: string;
  tierName: string;
  zoneLabel?: string;
  qrPayload?: string;
  checkedIn: boolean;
  checkedInAt?: string;
}

interface PartyBooking {
  id: string;
  bookingCode: string;
  partyId: string;
  partySlug?: string;
  partyTitle: string;
  partyDateLabel?: string;
  partyTimeLabel?: string;
  city?: string;
  locality?: string;
  hostName?: string;
  hostType?: "venue" | "user";
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  items: {
    tierId: string;
    tierName: string;
    qty: number;
    unitPrice: number;
    zoneLabel?: string;
  }[];
  ticketSubtotal: number;
  platformFee: number;
  gstAmount: number;
  discountAmount?: number;
  totalPaid: number;
  transactionId?: string;
  receiptNumber?: string;
  status: "confirmed" | "cancelled";
  bookedAt: string;
  tickets: BookedTicketItem[];
}

const PARTY_CATEGORIES = [
  "ALL",
  "DJ & Club Nights",
  "House Parties",
  "Pool Parties",
  "Live Music & Sufi",
  "Rooftop Mixers",
  "College & Freshers",
  "Corporate & Networking",
  "Private & RSVP",
];

function formatInr(amount: number): string {
  return `₹${Math.round(amount || 0).toLocaleString("en-IN")}`;
}

export default function AdminHostYourPartyPage() {
  const [activeTab, setActiveTab] = useState<"manage" | "bookings">("manage");
  const [parties, setParties] = useState<PartyEvent[]>([]);
  const [bookings, setBookings] = useState<PartyBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Tab 1 Filters (Manage Parties)
  const [partySearch, setPartySearch] = useState("");
  const [partyCategory, setPartyCategory] = useState("ALL");
  const [partyHostType, setPartyHostType] = useState<"ALL" | "venue" | "user">("ALL");
  const [partyStatus, setPartyStatus] = useState<"ALL" | "live" | "paused" | "closed">("ALL");
  const [partyCity, setPartyCity] = useState("ALL");
  const [partyVerifiedFilter, setPartyVerifiedFilter] = useState<"ALL" | "verified" | "unverified">("ALL");
  const [partySort, setPartySort] = useState<"date" | "sold" | "revenue" | "remaining">("date");

  // Tab 2 Filters (Party-Wise Bookings)
  const [selectedPartyId, setSelectedPartyId] = useState<string>("ALL");
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState<"ALL" | "confirmed" | "cancelled">("ALL");
  const [bookingPaymentFilter, setBookingPaymentFilter] = useState<"ALL" | "paid" | "free">("ALL");
  const [bookingCheckInFilter, setBookingCheckInFilter] = useState<"ALL" | "checked_in" | "pending">("ALL");
  const [bookingCityFilter, setBookingCityFilter] = useState("ALL");
  const [bookingFromDate, setBookingFromDate] = useState("");
  const [bookingToDate, setBookingToDate] = useState("");
  const [bookingsViewMode, setBookingsViewMode] = useState<"grouped" | "flat">("grouped");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Inspect Modals
  const [inspectParty, setInspectParty] = useState<PartyEvent | null>(null);
  const [inspectBooking, setInspectBooking] = useState<PartyBooking | null>(null);

  const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
  const base = rawBase.replace(/\/+$/, "");
  const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [partiesRes, bookingsRes] = await Promise.allSettled([
        fetch(`${serverUrl}/party-bookings/parties`, { cache: "no-store" }),
        fetch(`${serverUrl}/party-bookings/bookings`, { cache: "no-store" }),
      ]);

      let anyFailed = false;

      if (partiesRes.status === "fulfilled" && partiesRes.value.ok) {
        const pJson = await partiesRes.value.json();
        if (pJson.status === "success" && Array.isArray(pJson.data)) {
          setParties(pJson.data);
        }
      } else {
        anyFailed = true;
      }

      if (bookingsRes.status === "fulfilled" && bookingsRes.value.ok) {
        const bJson = await bookingsRes.value.json();
        if (bJson.status === "success" && Array.isArray(bJson.data)) {
          setBookings(bJson.data);
        }
      } else {
        anyFailed = true;
      }

      if (anyFailed) {
        setErrorMsg(`Unable to reach the party bookings API (${serverUrl}). Please ensure the backend service is updated and click Refresh.`);
      }
    } catch {
      setErrorMsg("Unable to connect to the backend API to load parties and bookings.");
    } finally {
      setLoading(false);
    }
  }, [serverUrl]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Booking stats indexed by partyId for Tab 1 financial accuracy
  const bookingStatsByParty = useMemo(() => {
    const map: Record<
      string,
      {
        bookingCount: number;
        confirmedCount: number;
        passesBooked: number;
        grossSales: number;
        hostFee5Pct: number;
        gstCollected: number;
        netPayout: number;
      }
    > = {};

    for (const b of bookings) {
      if (!map[b.partyId]) {
        map[b.partyId] = {
          bookingCount: 0,
          confirmedCount: 0,
          passesBooked: 0,
          grossSales: 0,
          hostFee5Pct: 0,
          gstCollected: 0,
          netPayout: 0,
        };
      }
      const entry = map[b.partyId];
      entry.bookingCount += 1;
      if (b.status === "confirmed") {
        entry.confirmedCount += 1;
        const passQty =
          (b.items || []).reduce((sum, item) => sum + Number(item.qty || 0), 0) ||
          (b.tickets || []).length ||
          1;
        entry.passesBooked += passQty;
        const subtotal = Number(b.ticketSubtotal || 0);
        const gst = Number(b.gstAmount || 0);
        const fee = subtotal > 0 ? Math.round(subtotal * 0.05) : 0;
        entry.grossSales += subtotal;
        entry.hostFee5Pct += fee;
        entry.gstCollected += gst;
        entry.netPayout += Math.max(0, subtotal - fee);
      }
    }

    return map;
  }, [bookings]);

  const uniqueCities = useMemo(() => {
    const set = new Set<string>();
    parties.forEach((p) => {
      if (p.city?.trim()) set.add(p.city.trim());
    });
    bookings.forEach((b) => {
      if (b.city?.trim()) set.add(b.city.trim());
    });
    return ["ALL", ...Array.from(set).sort()];
  }, [parties, bookings]);

  // Tab 1 Filtered & Sorted Parties
  const filteredParties = useMemo(() => {
    const q = partySearch.trim().toLowerCase();
    const list = parties.filter((p) => {
      const status = p.bookingStatus || "live";
      if (partyCategory !== "ALL" && p.category !== partyCategory) return false;
      if (partyHostType !== "ALL" && p.hostType !== partyHostType) return false;
      if (partyStatus !== "ALL" && status !== partyStatus) return false;
      if (partyCity !== "ALL" && (p.city || "").trim() !== partyCity) return false;
      if (partyVerifiedFilter === "verified" && !p.hostVerified) return false;
      if (partyVerifiedFilter === "unverified" && p.hostVerified) return false;
      if (q) {
        const hay = `${p.title} ${p.hostName} ${p.city} ${p.locality} ${p.slug} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const getSold = (p: PartyEvent) => (p.tiers || []).reduce((s, t) => s + Number(t.soldQty || 0), 0);
    const getCap = (p: PartyEvent) => (p.tiers || []).reduce((s, t) => s + Number(t.totalQty || 0), 0);
    const getRev = (p: PartyEvent) =>
      bookingStatsByParty[p.id]?.grossSales ||
      (p.tiers || []).reduce((s, t) => s + Number(t.soldQty || 0) * Number(t.price || 0), 0);

    return [...list].sort((a, b) => {
      if (partySort === "sold") return getSold(b) - getSold(a);
      if (partySort === "revenue") return getRev(b) - getRev(a);
      if (partySort === "remaining") return getCap(b) - getSold(b) - (getCap(a) - getSold(a));
      return (a.dateISO || "").localeCompare(b.dateISO || "");
    });
  }, [
    parties,
    partySearch,
    partyCategory,
    partyHostType,
    partyStatus,
    partyCity,
    partyVerifiedFilter,
    partySort,
    bookingStatsByParty,
  ]);

  // Tab 1 KPI totals
  const partyKpis = useMemo(() => {
    let liveCount = 0;
    let totalSold = 0;
    let totalCapacity = 0;
    let grossLiveRevenue = 0;
    let totalHostFee = 0;

    for (const p of parties) {
      if ((p.bookingStatus || "live") === "live") liveCount += 1;
      for (const t of p.tiers || []) {
        totalSold += Number(t.soldQty || 0);
        totalCapacity += Number(t.totalQty || 0);
      }
      const stat = bookingStatsByParty[p.id];
      if (stat) {
        grossLiveRevenue += stat.grossSales;
        totalHostFee += stat.hostFee5Pct;
      }
    }
    return {
      totalParties: parties.length,
      liveCount,
      totalSold,
      totalCapacity,
      grossLiveRevenue,
      totalHostFee,
    };
  }, [parties, bookingStatsByParty]);

  // Tab 2 Filtered Bookings
  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (selectedPartyId !== "ALL" && b.partyId !== selectedPartyId) return false;
      if (bookingStatusFilter !== "ALL" && b.status !== bookingStatusFilter) return false;
      if (bookingPaymentFilter === "paid" && Number(b.totalPaid || 0) <= 0) return false;
      if (bookingPaymentFilter === "free" && Number(b.totalPaid || 0) > 0) return false;
      if (bookingCityFilter !== "ALL" && (b.city || "").trim() !== bookingCityFilter) return false;

      if (bookingCheckInFilter !== "ALL") {
        const tickets = b.tickets || [];
        const checkedCount = tickets.filter((t) => t.checkedIn).length;
        const isChecked = tickets.length > 0 && checkedCount === tickets.length;
        if (bookingCheckInFilter === "checked_in" && !isChecked) return false;
        if (bookingCheckInFilter === "pending" && isChecked) return false;
      }

      if (bookingFromDate || bookingToDate) {
        const dayStr = (b.bookedAt || "").slice(0, 10);
        if (bookingFromDate && dayStr < bookingFromDate) return false;
        if (bookingToDate && dayStr > bookingToDate) return false;
      }

      if (q) {
        const hay = [
          b.bookingCode,
          b.receiptNumber,
          b.guestName,
          b.guestEmail,
          b.guestPhone,
          b.transactionId,
          b.partyTitle,
          b.city,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    bookings,
    selectedPartyId,
    bookingSearch,
    bookingStatusFilter,
    bookingPaymentFilter,
    bookingCheckInFilter,
    bookingCityFilter,
    bookingFromDate,
    bookingToDate,
  ]);

  // Group filtered bookings party-wise
  const partyWiseBookingGroups = useMemo(() => {
    const partyLookup = new Map(parties.map((p) => [p.id, p]));
    const groups = new Map<
      string,
      {
        partyId: string;
        partyTitle: string;
        partyDateLabel: string;
        city: string;
        hostName: string;
        party?: PartyEvent;
        bookings: PartyBooking[];
        confirmedPasses: number;
        checkedInPasses: number;
        subtotal: number;
        gstAmount: number;
        totalPaid: number;
        hostFee: number;
        netPayout: number;
      }
    >();

    for (const b of filteredBookings) {
      const p = partyLookup.get(b.partyId);
      if (!groups.has(b.partyId)) {
        groups.set(b.partyId, {
          partyId: b.partyId,
          partyTitle: b.partyTitle || p?.title || "Party Event",
          partyDateLabel: b.partyDateLabel || p?.dateLabel || "",
          city: b.city || p?.city || "",
          hostName: b.hostName || p?.hostName || "",
          party: p,
          bookings: [],
          confirmedPasses: 0,
          checkedInPasses: 0,
          subtotal: 0,
          gstAmount: 0,
          totalPaid: 0,
          hostFee: 0,
          netPayout: 0,
        });
      }
      const grp = groups.get(b.partyId)!;
      grp.bookings.push(b);
      if (b.status === "confirmed") {
        const qty =
          (b.items || []).reduce((s, it) => s + Number(it.qty || 0), 0) ||
          (b.tickets || []).length ||
          1;
        grp.confirmedPasses += qty;
        grp.checkedInPasses += (b.tickets || []).filter((t) => t.checkedIn).length;
        const sub = Number(b.ticketSubtotal || 0);
        const gst = Number(b.gstAmount || 0);
        const paid = Number(b.totalPaid || 0);
        const fee = sub > 0 ? Math.round(sub * 0.05) : 0;
        grp.subtotal += sub;
        grp.gstAmount += gst;
        grp.totalPaid += paid;
        grp.hostFee += fee;
        grp.netPayout += Math.max(0, sub - fee);
      }
    }

    return Array.from(groups.values());
  }, [filteredBookings, parties]);

  const bookingKpis = useMemo(() => {
    return partyWiseBookingGroups.reduce(
      (acc, g) => ({
        totalBookings: acc.totalBookings + g.bookings.length,
        confirmedPasses: acc.confirmedPasses + g.confirmedPasses,
        checkedInPasses: acc.checkedInPasses + g.checkedInPasses,
        subtotal: acc.subtotal + g.subtotal,
        gstAmount: acc.gstAmount + g.gstAmount,
        totalPaid: acc.totalPaid + g.totalPaid,
        hostFee: acc.hostFee + g.hostFee,
        netPayout: acc.netPayout + g.netPayout,
      }),
      {
        totalBookings: 0,
        confirmedPasses: 0,
        checkedInPasses: 0,
        subtotal: 0,
        gstAmount: 0,
        totalPaid: 0,
        hostFee: 0,
        netPayout: 0,
      }
    );
  }, [partyWiseBookingGroups]);

  // Actions on Parties
  const handlePartyPatch = async (id: string, patch: Partial<PartyEvent>) => {
    setActionBusyId(id);
    try {
      const res = await fetch(`${serverUrl}/party-bookings/parties/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (res.ok && json.status === "success" && json.data) {
        setParties((prev) => prev.map((p) => (p.id === id ? json.data : p)));
        if (inspectParty?.id === id) setInspectParty(json.data);
      }
    } catch {
      setErrorMsg("Failed to update party status. Please retry.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteParty = async (party: PartyEvent) => {
    if (!confirm(`Delete "${party.title}" permanently from admin directory?`)) return;
    setActionBusyId(party.id);
    try {
      const res = await fetch(`${serverUrl}/party-bookings/parties/${encodeURIComponent(party.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setParties((prev) => prev.filter((p) => p.id !== party.id));
        if (inspectParty?.id === party.id) setInspectParty(null);
      }
    } catch {
      setErrorMsg("Failed to delete party. Please retry.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCancelBooking = async (booking: PartyBooking) => {
    if (!confirm(`Mark booking ${booking.bookingCode} (${booking.guestName}) as cancelled?`)) return;
    setActionBusyId(booking.id);
    try {
      const res = await fetch(`${serverUrl}/party-bookings/bookings/${encodeURIComponent(booking.id)}/cancel`, {
        method: "POST",
      });
      const json = await res.json();
      if (res.ok && json.status === "success" && json.data) {
        setBookings((prev) => prev.map((b) => (b.id === booking.id ? json.data : b)));
        if (inspectBooking?.id === booking.id) setInspectBooking(json.data);
        fetchAll();
      }
    } catch {
      setErrorMsg("Failed to cancel booking. Please retry.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleToggleTicketCheckIn = async (bookingId: string, ticketId: string) => {
    setActionBusyId(ticketId);
    try {
      const res = await fetch(`${serverUrl}/party-bookings/bookings/${encodeURIComponent(bookingId)}/check-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId }),
      });
      const json = await res.json();
      if (res.ok && json.status === "success" && json.data) {
        setBookings((prev) => prev.map((b) => (b.id === bookingId ? json.data : b)));
        if (inspectBooking?.id === bookingId) setInspectBooking(json.data);
      }
    } catch {
      setErrorMsg("Failed to update check-in status. Please retry.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleExportBookingsCsv = () => {
    const headers = [
      "Booking Code",
      "Receipt Number",
      "Party Title",
      "City",
      "Guest Name",
      "Guest Phone",
      "Guest Email",
      "Tiers",
      "Passes Count",
      "Ticket Subtotal (INR)",
      "GST 18% (INR)",
      "Total Paid (INR)",
      "Host Platform Fee 5% (INR)",
      "Net Host Payout (INR)",
      "Transaction ID",
      "Status",
      "Booked At",
    ];
    const rows = filteredBookings.map((b) => {
      const qty = (b.items || []).reduce((s, it) => s + Number(it.qty || 0), 0) || (b.tickets || []).length || 1;
      const tiersText = (b.items || []).map((it) => `${it.qty}x ${it.tierName}`).join("; ");
      const sub = Number(b.ticketSubtotal || 0);
      const fee = sub > 0 ? Math.round(sub * 0.05) : 0;
      return [
        b.bookingCode,
        b.receiptNumber || "",
        b.partyTitle,
        b.city || "",
        b.guestName,
        b.guestPhone,
        b.guestEmail,
        tiersText,
        qty,
        sub,
        Number(b.gstAmount || 0),
        Number(b.totalPaid || 0),
        fee,
        Math.max(0, sub - fee),
        b.transactionId || "",
        b.status,
        b.bookedAt,
      ]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `partydial-party-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-14">
      {/* Page Header & Tab Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#e11d48] flex items-center justify-center shrink-0">
            <Ticket size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight m-0">Host Your Party</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage hosted parties, bank payout KYC, and inspect party-wise guest bookings
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Two Required Tabs */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab("manage")}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-2",
                activeTab === "manage"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              <ListFilter size={14} />
              <span>Manage Parties ({parties.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("bookings")}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-2",
                activeTab === "bookings"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              <Ticket size={14} />
              <span>Party-Wise Bookings ({bookings.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={fetchAll}
            disabled={loading}
            className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: MANAGE PARTIES (LIST FORM WITH FILTERS)                        */}
      {/* ===================================================================== */}
      {activeTab === "manage" && (
        <div className="space-y-5">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Parties</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{partyKpis.totalParties}</p>
              <p className="text-xs text-emerald-600 font-semibold mt-0.5">{partyKpis.liveCount} currently live</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Passes Sold</p>
              <p className="text-2xl font-black text-slate-900 mt-1">
                {partyKpis.totalSold.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Out of {partyKpis.totalCapacity.toLocaleString("en-IN")} capacity
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Verified Checkout Sales</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{formatInr(partyKpis.grossLiveRevenue)}</p>
              <p className="text-xs text-slate-500 mt-0.5">Recorded ticket subtotal</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">5% Host Platform Fee</p>
              <p className="text-2xl font-black text-[#e11d48] mt-1">{formatInr(partyKpis.totalHostFee)}</p>
              <p className="text-xs text-slate-500 mt-0.5">Deducted from host payout</p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3">
              <div className="xl:col-span-2 relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={partySearch}
                  onChange={(e) => setPartySearch(e.target.value)}
                  placeholder="Search party title, host, city, locality..."
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#e11d48]"
                />
              </div>

              <select
                value={partyCategory}
                onChange={(e) => setPartyCategory(e.target.value)}
                className="px-3 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#e11d48]"
              >
                {PARTY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === "ALL" ? "All Categories" : c}
                  </option>
                ))}
              </select>

              <select
                value={partyCity}
                onChange={(e) => setPartyCity(e.target.value)}
                className="px-3 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#e11d48]"
              >
                {uniqueCities.map((city) => (
                  <option key={city} value={city}>
                    {city === "ALL" ? "All Cities" : city}
                  </option>
                ))}
              </select>

              <select
                value={partyHostType}
                onChange={(e) => setPartyHostType(e.target.value as "ALL" | "venue" | "user")}
                className="px-3 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#e11d48]"
              >
                <option value="ALL">All Host Types</option>
                <option value="venue">Venue Hosted</option>
                <option value="user">Community / User Host</option>
              </select>

              <select
                value={partyStatus}
                onChange={(e) => setPartyStatus(e.target.value as "ALL" | "live" | "paused" | "closed")}
                className="px-3 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#e11d48]"
              >
                <option value="ALL">All Statuses</option>
                <option value="live">Live</option>
                <option value="paused">Paused</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                {(["ALL", "verified", "unverified"] as const).map((vf) => (
                  <button
                    key={vf}
                    type="button"
                    onClick={() => setPartyVerifiedFilter(vf)}
                    className={cn(
                      "px-3 py-1 rounded-full text-[11px] font-bold border transition-colors",
                      partyVerifiedFilter === vf
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    )}
                  >
                    {vf === "ALL" ? "All Verification" : vf === "verified" ? "Verified Hosts" : "Unverified Hosts"}
                  </button>
                ))}
                {(partySearch ||
                  partyCategory !== "ALL" ||
                  partyCity !== "ALL" ||
                  partyHostType !== "ALL" ||
                  partyStatus !== "ALL" ||
                  partyVerifiedFilter !== "ALL") && (
                  <button
                    type="button"
                    onClick={() => {
                      setPartySearch("");
                      setPartyCategory("ALL");
                      setPartyCity("ALL");
                      setPartyHostType("ALL");
                      setPartyStatus("ALL");
                      setPartyVerifiedFilter("ALL");
                    }}
                    className="text-xs font-bold text-[#e11d48] hover:underline px-2"
                  >
                    Reset Filters
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <ArrowUpDown size={13} className="text-slate-400" />
                <span className="text-xs text-slate-500 font-semibold">Sort:</span>
                <select
                  value={partySort}
                  onChange={(e) => setPartySort(e.target.value as "date" | "sold" | "revenue" | "remaining")}
                  className="px-2.5 py-1 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none"
                >
                  <option value="date">Event Date (Soonest)</option>
                  <option value="sold">Most Passes Sold</option>
                  <option value="revenue">Highest Checkout Revenue</option>
                  <option value="remaining">Most Seats Remaining</option>
                </select>
                <span className="text-xs text-slate-400 ml-2">
                  Showing {filteredParties.length} of {parties.length}
                </span>
              </div>
            </div>
          </div>

          {/* Parties List Table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[980px]">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Party &amp; Host</th>
                    <th className="py-3.5 px-4">City &amp; Schedule</th>
                    <th className="py-3.5 px-4">Tickets &amp; Capacity</th>
                    <th className="py-3.5 px-4">Recorded Payouts</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredParties.map((party) => {
                    const totalQty = (party.tiers || []).reduce((s, t) => s + Number(t.totalQty || 0), 0);
                    const soldQty = (party.tiers || []).reduce((s, t) => s + Number(t.soldQty || 0), 0);
                    const remaining = Math.max(0, totalQty - soldQty);
                    const pct = totalQty > 0 ? Math.min(100, Math.round((soldQty / totalQty) * 100)) : 0;
                    const stat = bookingStatsByParty[party.id];
                    const status = party.bookingStatus || "live";
                    const hasBank = Boolean(party.payoutDetails?.accountNumber && party.payoutDetails?.ifscCode);

                    return (
                      <tr key={party.id} className="hover:bg-slate-50/70 transition-colors align-top">
                        {/* Party & Host */}
                        <td className="py-4 px-4">
                          <div className="flex items-start gap-3">
                            {party.coverImage ? (
                              <img
                                src={party.coverImage}
                                alt={party.title}
                                className="w-14 h-12 rounded-xl object-cover shrink-0 border border-slate-200"
                              />
                            ) : (
                              <div className="w-14 h-12 rounded-xl bg-rose-50 text-[#e11d48] flex items-center justify-center shrink-0">
                                <Ticket size={18} />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-900 text-sm leading-snug">
                                  {party.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[10px]">
                                  {party.category}
                                </span>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold text-[10px]",
                                    party.hostType === "venue"
                                      ? "bg-indigo-50 text-indigo-700"
                                      : "bg-purple-50 text-purple-700"
                                  )}
                                >
                                  {party.hostType === "venue" ? (
                                    <Building2 size={10} />
                                  ) : (
                                    <UserCheck size={10} />
                                  )}
                                  {party.hostName}
                                </span>
                                {party.hostVerified ? (
                                  <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold text-[10px]">
                                    <ShieldCheck size={11} /> Verified
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold text-[10px]">
                                    <ShieldAlert size={11} /> Unverified
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* City & Schedule */}
                        <td className="py-4 px-4 text-slate-600 space-y-1">
                          <div className="flex items-center gap-1 font-semibold text-slate-800">
                            <MapPin size={12} className="text-[#e11d48] shrink-0" />
                            <span>{party.city}</span>
                          </div>
                          <div className="text-[11px] text-slate-500">{party.locality}</div>
                          <div className="flex items-center gap-1 text-[11px] text-slate-700 font-medium pt-0.5">
                            <Calendar size={11} className="text-slate-400 shrink-0" />
                            <span>
                              {party.dateLabel} • {party.timeLabel}
                            </span>
                          </div>
                        </td>

                        {/* Tickets & Capacity */}
                        <td className="py-4 px-4 min-w-[175px]">
                          <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                            <span className="text-slate-800">
                              {soldQty} / {totalQty} sold
                            </span>
                            <span className={remaining === 0 ? "text-rose-600" : "text-emerald-600"}>
                              {remaining === 0 ? "Sold Out" : `${remaining} left`}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#e11d48] to-purple-600 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="text-[10px] text-slate-500 mt-1">
                            {(party.tiers || []).length} tier{(party.tiers || []).length !== 1 ? "s" : ""} •{" "}
                            {party.bookingMode === "rsvp" ? "Free RSVP" : "Paid Passes"}
                          </div>
                        </td>

                        {/* Recorded Payouts */}
                        <td className="py-4 px-4">
                          {stat && stat.confirmedCount > 0 ? (
                            <div className="space-y-0.5">
                              <div className="font-bold text-slate-900">
                                Gross: {formatInr(stat.grossSales)}
                              </div>
                              <div className="text-[11px] text-rose-600 font-semibold">
                                5% Host Fee: {formatInr(stat.hostFee5Pct)}
                              </div>
                              <div className="text-[11px] text-emerald-700 font-bold">
                                Net Payout: {formatInr(stat.netPayout)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">No live checkouts yet</span>
                          )}
                          <div className="mt-1">
                            {hasBank ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                                <Landmark size={10} /> Bank KYC Saved
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold">
                                No Payout KYC
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-4 px-4">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider",
                              status === "live" && "bg-emerald-50 text-emerald-700 border border-emerald-200",
                              status === "paused" && "bg-amber-50 text-amber-700 border border-amber-200",
                              status === "closed" && "bg-slate-100 text-slate-600 border border-slate-200"
                            )}
                          >
                            {status}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-4 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPartyId(party.id);
                                setActiveTab("bookings");
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-[#e11d48] text-[#e11d48] hover:text-white text-[11px] font-bold transition-colors inline-flex items-center gap-1"
                              title="View bookings for this party"
                            >
                              <Ticket size={12} />
                              <span>Bookings ({stat?.bookingCount || 0})</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setInspectParty(party)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                              title="Inspect Party Tiers & Host Payout KYC"
                            >
                              <Eye size={14} />
                            </button>

                            {status === "live" ? (
                              <button
                                type="button"
                                disabled={actionBusyId === party.id}
                                onClick={() => handlePartyPatch(party.id, { bookingStatus: "paused" })}
                                className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition-colors"
                                title="Pause bookings"
                              >
                                <PauseCircle size={14} />
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={actionBusyId === party.id}
                                onClick={() => handlePartyPatch(party.id, { bookingStatus: "live" })}
                                className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                                title="Set booking live"
                              >
                                <PlayCircle size={14} />
                              </button>
                            )}

                            {status !== "closed" && (
                              <button
                                type="button"
                                disabled={actionBusyId === party.id}
                                onClick={() => handlePartyPatch(party.id, { bookingStatus: "closed" })}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                                title="Close bookings"
                              >
                                <Lock size={14} />
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={actionBusyId === party.id}
                              onClick={() => handlePartyPatch(party.id, { hostVerified: !party.hostVerified })}
                              className={cn(
                                "p-1.5 rounded-lg transition-colors",
                                party.hostVerified
                                  ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                                  : "bg-slate-100 hover:bg-slate-200 text-slate-500"
                              )}
                              title={party.hostVerified ? "Unverify Host" : "Verify Host"}
                            >
                              <ShieldCheck size={14} />
                            </button>

                            <button
                              type="button"
                              disabled={actionBusyId === party.id}
                              onClick={() => handleDeleteParty(party)}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                              title="Delete Party"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {!loading && filteredParties.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-16 text-center text-slate-400">
                        No parties match the active filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: PARTY-WISE BOOKINGS (LIST FORM WITH FILTERS)                   */}
      {/* ===================================================================== */}
      {activeTab === "bookings" && (
        <div className="space-y-5">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Filtered Bookings</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{bookingKpis.totalBookings}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {bookingKpis.confirmedPasses} confirmed passes • {bookingKpis.checkedInPasses} checked in
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Gross Ticket Subtotal</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{formatInr(bookingKpis.subtotal)}</p>
              <p className="text-xs text-slate-500 mt-0.5">18% Guest GST: {formatInr(bookingKpis.gstAmount)}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Collected (Incl. GST)</p>
              <p className="text-2xl font-black text-emerald-600 mt-1">{formatInr(bookingKpis.totalPaid)}</p>
              <p className="text-xs text-slate-500 mt-0.5">Paid by guests online</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">5% Host Fee / Net Payout</p>
              <p className="text-2xl font-black text-[#e11d48] mt-1">{formatInr(bookingKpis.hostFee)}</p>
              <p className="text-xs font-semibold text-slate-700 mt-0.5">
                Net to Host(s): {formatInr(bookingKpis.netPayout)}
              </p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3">
              {/* Party-wise Selector */}
              <select
                value={selectedPartyId}
                onChange={(e) => setSelectedPartyId(e.target.value)}
                className="xl:col-span-2 px-3 py-2.5 text-xs font-bold bg-rose-50/60 border border-rose-200 text-slate-900 rounded-xl outline-none focus:border-[#e11d48]"
              >
                <option value="ALL">All Parties (Party-Wise View)</option>
                {parties.map((p) => {
                  const cnt = bookings.filter((b) => b.partyId === p.id).length;
                  return (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.city}) — {cnt} booking{cnt !== 1 ? "s" : ""}
                    </option>
                  );
                })}
              </select>

              <div className="xl:col-span-2 relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search booking code, guest, phone, email, Razorpay ID..."
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#e11d48]"
                />
              </div>

              <select
                value={bookingStatusFilter}
                onChange={(e) => setBookingStatusFilter(e.target.value as "ALL" | "confirmed" | "cancelled")}
                className="px-3 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#e11d48]"
              >
                <option value="ALL">All Statuses</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <select
                value={bookingPaymentFilter}
                onChange={(e) => setBookingPaymentFilter(e.target.value as "ALL" | "paid" | "free")}
                className="px-3 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#e11d48]"
              >
                <option value="ALL">Paid &amp; Free RSVP</option>
                <option value="paid">Paid Tickets Only</option>
                <option value="free">Free RSVP Only</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={bookingCityFilter}
                  onChange={(e) => setBookingCityFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none"
                >
                  {uniqueCities.map((c) => (
                    <option key={c} value={c}>
                      {c === "ALL" ? "All Cities" : c}
                    </option>
                  ))}
                </select>

                <select
                  value={bookingCheckInFilter}
                  onChange={(e) => setBookingCheckInFilter(e.target.value as "ALL" | "checked_in" | "pending")}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none"
                >
                  <option value="ALL">All Check-In States</option>
                  <option value="checked_in">Fully Checked In</option>
                  <option value="pending">Pending Check-In</option>
                </select>

                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-400 font-semibold">From:</span>
                  <input
                    type="date"
                    value={bookingFromDate}
                    onChange={(e) => setBookingFromDate(e.target.value)}
                    className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none"
                  />
                  <span className="text-slate-400 font-semibold">To:</span>
                  <input
                    type="date"
                    value={bookingToDate}
                    onChange={(e) => setBookingToDate(e.target.value)}
                    className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none"
                  />
                </div>

                {(selectedPartyId !== "ALL" ||
                  bookingSearch ||
                  bookingStatusFilter !== "ALL" ||
                  bookingPaymentFilter !== "ALL" ||
                  bookingCheckInFilter !== "ALL" ||
                  bookingCityFilter !== "ALL" ||
                  bookingFromDate ||
                  bookingToDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPartyId("ALL");
                      setBookingSearch("");
                      setBookingStatusFilter("ALL");
                      setBookingPaymentFilter("ALL");
                      setBookingCheckInFilter("ALL");
                      setBookingCityFilter("ALL");
                      setBookingFromDate("");
                      setBookingToDate("");
                    }}
                    className="text-xs font-bold text-[#e11d48] hover:underline px-2"
                  >
                    Reset Filters
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setBookingsViewMode("grouped")}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors",
                      bookingsViewMode === "grouped"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500"
                    )}
                  >
                    Party-Wise List
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingsViewMode("flat")}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors",
                      bookingsViewMode === "flat"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500"
                    )}
                  >
                    Flat List
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleExportBookingsCsv}
                  disabled={filteredBookings.length === 0}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download size={13} />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>
          </div>

          {/* Empty State */}
          {!loading && filteredBookings.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 p-14 text-center space-y-2">
              <Ticket size={32} className="mx-auto text-slate-300" />
              <h3 className="text-base font-bold text-slate-800">No party bookings found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Bookings made by guests on PartyDial (both paid Razorpay checkouts and free RSVPs) appear here grouped by party.
              </p>
            </div>
          )}

          {/* Mode A: Party-Wise Grouped List */}
          {bookingsViewMode === "grouped" && partyWiseBookingGroups.length > 0 && (
            <div className="space-y-4">
              {partyWiseBookingGroups.map((group) => {
                const isCollapsed = Boolean(collapsedGroups[group.partyId]);
                return (
                  <div
                    key={group.partyId}
                    className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden"
                  >
                    {/* Party Header Bar */}
                    <div
                      onClick={() =>
                        setCollapsedGroups((prev) => ({
                          ...prev,
                          [group.partyId]: !prev[group.partyId],
                        }))
                      }
                      className="cursor-pointer bg-slate-50/90 hover:bg-slate-100/70 px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 text-slate-500">
                          {isCollapsed ? <ChevronRight size={18} /> : <ChevronDown size={18} />}
                        </span>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-black text-slate-900">{group.partyTitle}</h3>
                            {group.city && (
                              <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                                {group.city}
                              </span>
                            )}
                            {group.party?.payoutDetails?.accountNumber && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                                <Landmark size={10} /> Bank KYC Ready
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Host: <span className="font-semibold text-slate-700">{group.hostName || "—"}</span>
                            {group.partyDateLabel ? ` • ${group.partyDateLabel}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-slate-700">
                          {group.bookings.length} Booking{group.bookings.length !== 1 ? "s" : ""} • {group.confirmedPasses} Passes
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-slate-800">
                          Gross: {formatInr(group.subtotal)}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 font-bold text-[#e11d48]">
                          5% Fee: {formatInr(group.hostFee)}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-bold text-emerald-700">
                          Net Host Payout: {formatInr(group.netPayout)}
                        </span>
                        {group.party && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setInspectParty(group.party!);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold text-[11px] hover:bg-slate-800"
                          >
                            Host Bank KYC
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Bookings List Table for this Party */}
                    {!isCollapsed && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[920px]">
                          <thead>
                            <tr className="bg-white border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              <th className="py-3 px-4">Booking / Receipt</th>
                              <th className="py-3 px-4">Guest Details</th>
                              <th className="py-3 px-4">Passes</th>
                              <th className="py-3 px-4">Financials &amp; 5% Fee</th>
                              <th className="py-3 px-4">Payment / Date</th>
                              <th className="py-3 px-4">Check-In</th>
                              <th className="py-3 px-4">Status</th>
                              <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {group.bookings.map((b) => (
                              <BookingTableRow
                                key={b.id}
                                booking={b}
                                busy={actionBusyId === b.id}
                                showPartyCol={false}
                                onInspect={() => setInspectBooking(b)}
                                onCancel={() => handleCancelBooking(b)}
                              />
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Mode B: Flat Bookings List */}
          {bookingsViewMode === "flat" && filteredBookings.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[1040px]">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-4">Booking / Receipt</th>
                      <th className="py-3.5 px-4">Party</th>
                      <th className="py-3.5 px-4">Guest Details</th>
                      <th className="py-3.5 px-4">Passes</th>
                      <th className="py-3.5 px-4">Financials &amp; 5% Fee</th>
                      <th className="py-3.5 px-4">Payment / Date</th>
                      <th className="py-3.5 px-4">Check-In</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredBookings.map((b) => (
                      <BookingTableRow
                        key={b.id}
                        booking={b}
                        busy={actionBusyId === b.id}
                        showPartyCol
                        onInspect={() => setInspectBooking(b)}
                        onCancel={() => handleCancelBooking(b)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* INSPECT PARTY & PAYOUT KYC MODAL                                      */}
      {/* ===================================================================== */}
      {inspectParty && (
        <div className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-black text-slate-900">{inspectParty.title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {inspectParty.category} • {inspectParty.hostName} • {inspectParty.city}, {inspectParty.locality}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectParty(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Host Bank & Tax KYC */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-700">
                <Landmark size={15} className="text-[#e11d48]" />
                <span>Host Bank Account &amp; Tax KYC Payout Details</span>
              </div>
              {inspectParty.payoutDetails?.accountNumber ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">Account Holder Name</span>
                    <span className="font-bold text-slate-900">{inspectParty.payoutDetails.accountHolderName || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Account Number ({inspectParty.payoutDetails.accountType || "savings"})</span>
                    <span className="font-bold text-slate-900 font-mono">{inspectParty.payoutDetails.accountNumber}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">IFSC Code</span>
                    <span className="font-bold text-slate-900 font-mono">{inspectParty.payoutDetails.ifscCode}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Bank &amp; Branch</span>
                    <span className="font-bold text-slate-900">{inspectParty.payoutDetails.bankName || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">PAN Number</span>
                    <span className="font-bold text-slate-900 font-mono">{inspectParty.payoutDetails.panNumber || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">GSTIN / Backup UPI</span>
                    <span className="font-bold text-slate-900">
                      {inspectParty.payoutDetails.gstin || "No GSTIN"}{" "}
                      {inspectParty.payoutDetails.upiId ? `• ${inspectParty.payoutDetails.upiId}` : ""}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No bank payout details attached to this party yet.
                </p>
              )}
            </div>

            {/* Ticket Tiers Breakdown */}
            <div className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                Ticket Tiers ({inspectParty.tiers.length})
              </h3>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3">Tier</th>
                      <th className="py-2.5 px-3">Price</th>
                      <th className="py-2.5 px-3">Sold / Total</th>
                      <th className="py-2.5 px-3">Max/Booking</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inspectParty.tiers.map((t) => (
                      <tr key={t.id}>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{t.name}</td>
                        <td className="py-2.5 px-3 font-bold">{t.price === 0 ? "Free" : formatInr(t.price)}</td>
                        <td className="py-2.5 px-3">
                          {t.soldQty} / {t.totalQty}
                        </td>
                        <td className="py-2.5 px-3">{t.maxPerBooking}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </div>

            {inspectParty.fullAddress && (
              <div className="text-xs text-slate-600 space-y-1">
                <span className="font-bold text-slate-800 block">Venue Address &amp; Policy:</span>
                <p>{inspectParty.fullAddress}</p>
                {inspectParty.cancellationPolicy && <p className="text-slate-500">Policy: {inspectParty.cancellationPolicy}</p>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* INSPECT BOOKING & CHECK-IN MODAL                                      */}
      {/* ===================================================================== */}
      {inspectBooking && (
        <div className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#e11d48]">
                  Booking {inspectBooking.bookingCode}
                </span>
                <h2 className="text-lg font-black text-slate-900 mt-0.5">{inspectBooking.partyTitle}</h2>
                <p className="text-xs text-slate-500">
                  Guest: {inspectBooking.guestName} • {inspectBooking.guestPhone} • {inspectBooking.guestEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectBooking(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Financials */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-100">
              <div>
                <span className="text-slate-400 block">Subtotal</span>
                <span className="font-bold text-slate-900">{formatInr(inspectBooking.ticketSubtotal)}</span>
              </div>
              <div>
                <span className="text-slate-400 block">18% GST</span>
                <span className="font-bold text-slate-900">{formatInr(inspectBooking.gstAmount)}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Total Paid</span>
                <span className="font-bold text-emerald-700">{formatInr(inspectBooking.totalPaid)}</span>
              </div>
              <div>
                <span className="text-slate-400 block">5% Host Fee</span>
                <span className="font-bold text-[#e11d48]">
                  {formatInr(Math.round(Number(inspectBooking.ticketSubtotal || 0) * 0.05))}
                </span>
              </div>
            </div>

            {/* Tickets Check-In List */}
            <div className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                Issued Passes ({(inspectBooking.tickets || []).length})
              </h3>
              {(inspectBooking.tickets || []).length > 0 ? (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {inspectBooking.tickets.map((t) => (
                    <div key={t.ticketId} className="p-3 flex items-center justify-between gap-3 text-xs bg-white">
                      <div>
                        <p className="font-bold text-slate-900 font-mono">{t.ticketId}</p>
                        <p className="text-slate-500">{t.tierName}</p>
                      </div>
                      <button
                        type="button"
                        disabled={actionBusyId === t.ticketId || inspectBooking.status === "cancelled"}
                        onClick={() => handleToggleTicketCheckIn(inspectBooking.id, t.ticketId)}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors",
                          t.checkedIn
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                        )}
                      >
                        {t.checkedIn ? `Checked In${t.checkedInAt ? ` (${t.checkedInAt})` : ""}` : "Mark Checked In"}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No individual QR ticket entries attached to this legacy record.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BookingTableRow({
  booking,
  busy,
  showPartyCol,
  onInspect,
  onCancel,
}: {
  booking: PartyBooking;
  busy: boolean;
  showPartyCol: boolean;
  onInspect: () => void;
  onCancel: () => void;
}) {
  const passCount =
    (booking.items || []).reduce((s, it) => s + Number(it.qty || 0), 0) ||
    (booking.tickets || []).length ||
    1;
  const checkedInCount = (booking.tickets || []).filter((t) => t.checkedIn).length;
  const totalTickets = (booking.tickets || []).length || passCount;
  const subtotal = Number(booking.ticketSubtotal || 0);
  const hostFee = subtotal > 0 ? Math.round(subtotal * 0.05) : 0;

  return (
    <tr className="hover:bg-slate-50/70 transition-colors align-top">
      <td className="py-3.5 px-4">
        <div className="font-bold text-slate-900 font-mono">{booking.bookingCode}</div>
        {booking.receiptNumber && (
          <div className="text-[10px] text-slate-500 font-mono mt-0.5">{booking.receiptNumber}</div>
        )}
      </td>

      {showPartyCol && (
        <td className="py-3.5 px-4">
          <div className="font-bold text-slate-900">{booking.partyTitle}</div>
          <div className="text-[11px] text-slate-500">
            {booking.city || "—"} {booking.partyDateLabel ? `• ${booking.partyDateLabel}` : ""}
          </div>
        </td>
      )}

      <td className="py-3.5 px-4">
        <div className="font-bold text-slate-900">{booking.guestName}</div>
        <div className="text-[11px] text-slate-600">{booking.guestPhone || "—"}</div>
        <div className="text-[11px] text-slate-500 truncate max-w-[190px]">{booking.guestEmail}</div>
      </td>

      <td className="py-3.5 px-4">
        <div className="inline-flex items-center gap-1 font-bold text-slate-900">
          <Users size={12} className="text-slate-400" />
          <span>{passCount} Pass{passCount !== 1 ? "es" : ""}</span>
        </div>
        <div className="text-[11px] text-slate-500 mt-0.5 space-y-0.5">
          {(booking.items || []).map((it, idx) => (
            <div key={idx}>
              {it.qty}× {it.tierName}
            </div>
          ))}
        </div>
      </td>

      <td className="py-3.5 px-4">
        {Number(booking.totalPaid || 0) === 0 ? (
          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
            Free RSVP
          </span>
        ) : (
          <div className="space-y-0.5">
            <div className="font-bold text-slate-900 inline-flex items-center gap-0.5">
              <IndianRupee size={11} className="text-emerald-600" />
              <span>{Math.round(booking.totalPaid).toLocaleString("en-IN")} Paid</span>
            </div>
            <div className="text-[10px] text-slate-500">
              Sub: {formatInr(subtotal)} + GST: {formatInr(booking.gstAmount)}
            </div>
            <div className="text-[10px] font-bold text-[#e11d48]">
              5% Host Fee: {formatInr(hostFee)}
            </div>
          </div>
        )}
      </td>

      <td className="py-3.5 px-4">
        <div className="font-mono text-[11px] text-slate-700">
          {booking.transactionId || "FREE_RSVP"}
        </div>
        <div className="text-[10px] text-slate-400 mt-0.5">
          {booking.bookedAt ? new Date(booking.bookedAt).toLocaleString("en-IN") : "—"}
        </div>
      </td>

      <td className="py-3.5 px-4">
        <span
          className={cn(
            "px-2 py-0.5 rounded-full text-[10px] font-bold",
            checkedInCount === totalTickets && totalTickets > 0
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-600"
          )}
        >
          {checkedInCount} / {totalTickets} in
        </span>
      </td>

      <td className="py-3.5 px-4">
        <span
          className={cn(
            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
            booking.status === "confirmed"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-rose-50 text-rose-600"
          )}
        >
          {booking.status === "confirmed" ? <CheckCircle2 size={10} /> : <XCircle size={10} />}
          {booking.status}
        </span>
      </td>

      <td className="py-3.5 px-4 text-right">
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onInspect}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1"
          >
            <Eye size={12} />
            <span>Passes</span>
          </button>
          {booking.status === "confirmed" && (
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold"
            >
              Cancel
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
