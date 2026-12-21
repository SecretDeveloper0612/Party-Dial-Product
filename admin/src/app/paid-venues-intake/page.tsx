"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  PhoneCall,
  Search,
  RefreshCw,
  MapPin,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Save,
  ChevronRight,
  ChevronLeft,
  Plus,
  Trash2,
  Upload,
  AlertCircle,
  Lock,
  Globe,
  Building2,
  Crown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { storage, ID, STORAGE_BUCKET_ID } from "@/lib/appwrite";
import {
  VenueIntakePayload,
  createDefaultIntake,
  createBlankSpace,
} from "@/types/venueIntake";

interface PaidVenueRow {
  id: string;
  venueName: string;
  venueType: string;
  city: string;
  state: string;
  landmark: string;
  contactNumber: string;
  contactEmail: string;
  ownerName: string;
  capacity: number;
  subscriptionPlan: string;
  subscriptionExpiry?: string | null;
  intake: VenueIntakePayload | null;
}

const STEP_TITLES = [
  "1. Basics",
  "2. Categories",
  "3. Minimums",
  "4. Spaces & Timing",
  "5. Pricing",
  "6. Payment & Cancel",
  "7. Food & Vendors",
  "8. Facilities & Rules",
];

const VENUE_TYPES = [
  "Banquet Hall",
  "Hotel",
  "Resort",
  "Farmhouse",
  "Lawn",
  "Rooftop",
  "Restaurant",
  "Club",
  "Villa",
  "Conference Hall",
];

const CATEGORY_GROUPS: { group: string; items: string[] }[] = [
  {
    group: "Weddings",
    items: [
      "Wedding",
      "Engagement / Ring Ceremony",
      "Sangeet",
      "Mehendi",
      "Haldi",
      "Reception",
      "Cocktail Night",
      "Bachelor / Bridal Party",
    ],
  },
  {
    group: "Family & Social",
    items: [
      "Kids Birthday",
      "Adult Birthday",
      "Milestone Birthday",
      "Anniversary",
      "Baby Shower",
      "Kitty Party",
      "Get-Together",
      "Farewell",
      "Retirement",
    ],
  },
  {
    group: "Corporate",
    items: [
      "Conference",
      "Seminar",
      "Product Launch",
      "Team Outing",
      "Offsite",
      "Annual Day",
      "Training",
    ],
  },
  {
    group: "Night & Entertainment",
    items: [
      "DJ Night",
      "Pool Party",
      "New Year's Eve",
      "Theme Party",
      "College / Fresher Party",
    ],
  },
  {
    group: "Other",
    items: ["Religious / Puja", "Photoshoot", "Film Shoot", "Exhibition"],
  },
];

const ALL_CATEGORIES_FLAT = CATEGORY_GROUPS.flatMap((g) => g.items);

function VisibilityBadge({ isPublic }: { isPublic: boolean }) {
  return isPublic ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-medium">
      <Globe size={10} /> Shown to Users
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-medium">
      <Lock size={10} /> Hidden (SEO / Internal)
    </span>
  );
}

export default function PaidVenuesIntakePage() {
  const [venues, setVenues] = useState<PaidVenueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [cityFilter, setCityFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "completed" | "in_progress" | "pending">("ALL");

  // Active Intake Editor
  const [activeVenue, setActiveVenue] = useState<PaidVenueRow | null>(null);
  const [intake, setIntake] = useState<VenueIntakePayload | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [activeSpaceIdx, setActiveSpaceIdx] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
  const base = rawBase.replace(/\/+$/, "");
  const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

  const notify = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchPaidVenues = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${serverUrl}/venues/paid-intake`, { cache: "no-store" });
      const json = await res.json();
      if (json.status === "success" && Array.isArray(json.data)) {
        setVenues(json.data);
      }
    } catch {
      notify("Unable to load paid venues from server.", "error");
    } finally {
      setLoading(false);
    }
  }, [serverUrl]);

  useEffect(() => {
    fetchPaidVenues();
  }, [fetchPaidVenues]);

  const openIntakeForVenue = (row: PaidVenueRow) => {
    const baseData = createDefaultIntake({
      venueId: row.id,
      venueName: row.venueName,
      venueType: row.venueType,
      city: row.city,
      landmark: row.landmark,
      contactName: row.ownerName,
      contactNumber: row.contactNumber,
    });
    const hydrated: VenueIntakePayload = row.intake
      ? {
          ...baseData,
          ...row.intake,
          visibility: { ...baseData.visibility, ...(row.intake.visibility || {}) },
          basics: { ...baseData.basics, ...(row.intake.basics || {}) },
          partyCategories: { ...baseData.partyCategories, ...(row.intake.partyCategories || {}) },
          minimumRequirements: {
            ...baseData.minimumRequirements,
            ...(row.intake.minimumRequirements || {}),
          },
          pricingDisplay: { ...baseData.pricingDisplay, ...(row.intake.pricingDisplay || {}) },
          paymentTerms: { ...baseData.paymentTerms, ...(row.intake.paymentTerms || {}) },
          foodAlcoholVendors: {
            ...baseData.foodAlcoholVendors,
            ...(row.intake.foodAlcoholVendors || {}),
          },
          facilities: { ...baseData.facilities, ...(row.intake.facilities || {}) },
          seoInternal: { ...baseData.seoInternal, ...(row.intake.seoInternal || {}) },
          spaces:
            Array.isArray(row.intake.spaces) && row.intake.spaces.length > 0
              ? row.intake.spaces
              : baseData.spaces,
        }
      : baseData;

    setActiveVenue(row);
    setIntake(hydrated);
    setActiveStep(0);
    setActiveSpaceIdx(0);
  };

  const handleSpaceCountChange = (newCountRaw: number) => {
    if (!intake) return;
    const count = Math.max(1, Math.min(20, newCountRaw || 1));
    const current = [...intake.spaces];
    while (current.length < count) {
      current.push(createBlankSpace(current.length));
    }
    const trimmed = current.slice(0, count);
    setIntake({
      ...intake,
      basics: { ...intake.basics, spaceCount: count },
      spaces: trimmed,
    });
    if (activeSpaceIdx >= trimmed.length) {
      setActiveSpaceIdx(trimmed.length - 1);
    }
  };

  const toggleAllowedCategory = (cat: string) => {
    if (!intake) return;
    const exists = intake.partyCategories.allowedCategories.includes(cat);
    const updated = exists
      ? intake.partyCategories.allowedCategories.filter((c) => c !== cat)
      : [...intake.partyCategories.allowedCategories, cat];
    const disallowedFiltered = intake.partyCategories.disallowedCategories.filter((d) => d !== cat);

    // Sync categoryOverrides if per-category rules enabled
    let overrides = [...intake.categoryOverrides];
    if (!exists && intake.partyCategories.differentRulesPerCategory && !overrides.some((o) => o.category === cat)) {
      overrides.push({
        category: cat,
        minimumGuests: intake.minimumRequirements.minimumGuests,
        minimumSpend: intake.minimumRequirements.minimumSpend,
        exclusiveBookingCompulsory: false,
        exclusiveFlatCharge: "",
        chargedOnMinimumGuarantee: true,
        customRuleSummary: "",
      });
    } else if (exists) {
      overrides = overrides.filter((o) => o.category !== cat);
    }

    setIntake({
      ...intake,
      partyCategories: {
        ...intake.partyCategories,
        allowedCategories: updated,
        disallowedCategories: disallowedFiltered,
      },
      categoryOverrides: overrides,
    });
  };

  const handleTogglePerCategoryRules = (val: boolean) => {
    if (!intake) return;
    const overrides = [...intake.categoryOverrides];
    if (val) {
      for (const cat of intake.partyCategories.allowedCategories) {
        if (!overrides.some((o) => o.category === cat)) {
          overrides.push({
            category: cat,
            minimumGuests: intake.minimumRequirements.minimumGuests,
            minimumSpend: intake.minimumRequirements.minimumSpend,
            exclusiveBookingCompulsory: false,
            exclusiveFlatCharge: "",
            chargedOnMinimumGuarantee: true,
            customRuleSummary: "",
          });
        }
      }
    }
    setIntake({
      ...intake,
      partyCategories: { ...intake.partyCategories, differentRulesPerCategory: val },
      categoryOverrides: overrides,
    });
  };

  const handleSave = async (markCompleted = false) => {
    if (!activeVenue || !intake) return;
    if (markCompleted && !intake.facilities.declarationAccepted) {
      notify("Please check the verification declaration in Step 8 before marking Completed.", "error");
      setActiveStep(7);
      return;
    }

    setSaving(true);
    try {
      const payloadToSave: VenueIntakePayload = {
        ...intake,
        status: markCompleted ? "completed" : "in_progress",
      };
      const res = await fetch(`${serverUrl}/venues/${encodeURIComponent(activeVenue.id)}/intake`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadToSave),
      });
      const json = await res.json();
      if (res.ok && json.status === "success") {
        setIntake(json.data);
        setVenues((prev) =>
          prev.map((v) => (v.id === activeVenue.id ? { ...v, intake: json.data } : v))
        );
        notify(
          markCompleted
            ? "Paid Venue Intake completed & synced for SEO/Users!"
            : "Draft saved successfully."
        );
      } else {
        notify(json.message || "Failed to save intake data.", "error");
      }
    } catch {
      notify("Network error while saving intake.", "error");
    } finally {
      setSaving(false);
    }
  };

  const uploadToAppwrite = async (files: FileList | null): Promise<string[]> => {
    if (!files || files.length === 0) return [];
    setUploading(true);
    try {
      const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || "https://sgp.cloud.appwrite.io/v1";
      const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || "69ae84bc001ca4edf8c2";
      const urls: string[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const uploaded = await storage.createFile(STORAGE_BUCKET_ID, ID.unique(), files[i]);
        urls.push(`${endpoint}/storage/buckets/${STORAGE_BUCKET_ID}/files/${uploaded.$id}/view?project=${projectId}`);
      }
      return urls;
    } catch {
      notify("Photo upload failed. You can also paste an image URL.", "error");
      return [];
    } finally {
      setUploading(false);
    }
  };

  const uniqueCities = useMemo(() => {
    const set = new Set<string>();
    venues.forEach((v) => {
      if (v.city?.trim()) set.add(v.city.trim());
    });
    return ["ALL", ...Array.from(set).sort()];
  }, [venues]);

  const filteredVenues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return venues.filter((v) => {
      const st = v.intake?.status || "pending";
      if (cityFilter !== "ALL" && (v.city || "").trim() !== cityFilter) return false;
      if (statusFilter !== "ALL" && st !== statusFilter) return false;
      if (q) {
        const hay = `${v.venueName} ${v.city} ${v.contactNumber} ${v.contactEmail} ${v.subscriptionPlan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [venues, searchQuery, cityFilter, statusFilter]);

  // Live Guarantee Dispute-Prevention Line
  const disputeNoticePreview = useMemo(() => {
    if (!intake) return "";
    const m = intake.minimumRequirements;
    if (m.exclusiveBookingCompulsory) {
      const flat = Number(m.exclusiveFlatCharge || 0);
      return flat > 0
        ? `Exclusive full-venue booking compulsory: Flat price ₹${flat.toLocaleString("en-IN")} (guest slabs hidden to guests).`
        : "Exclusive full-venue booking compulsory (guest slabs hidden to guests).";
    }
    if (m.chargedOnMinimumGuarantee && Number(m.minimumGuests || 0) > 0) {
      return `Pay for minimum ${m.minimumGuests} guests even if fewer attend.`;
    }
    if (Number(m.minimumGuests || 0) > 0) {
      return `Minimum booking requirement: ${m.minimumGuests} guests.`;
    }
    return "Set Minimum Guests or Exclusive Booking in Step 3 to preview the plain guest guarantee notice.";
  }, [intake]);

  return (
    <div className="space-y-6 pb-14">
      {toast && (
        <div
          className={cn(
            "fixed top-5 right-5 z-[200] px-5 py-3.5 rounded-xl text-white text-xs font-medium shadow-xl flex items-center gap-2",
            toast.type === "success" ? "bg-emerald-600" : "bg-rose-600"
          )}
        >
          {toast.type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#9d50bb] flex items-center justify-center shrink-0">
            <PhoneCall size={22} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 m-0">
              Paid Venues — SEO &amp; Booking Intake
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Call paid venue partners to capture detailed spaces, minimum guarantees, rates &amp; rules — choose what shows to users vs stays hidden for SEO/ops
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {activeVenue && (
            <button
              type="button"
              onClick={() => {
                setActiveVenue(null);
                setIntake(null);
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
            >
              Back to Paid Venues List
            </button>
          )}
          <button
            type="button"
            onClick={fetchPaidVenues}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* VIEW 1: PAID VENUES CALL QUEUE (LIST WITH FILTERS)                    */}
      {/* ===================================================================== */}
      {!activeVenue || !intake ? (
        <div className="space-y-5">
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Active Paid Venues</p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">{venues.length}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Intake Completed</p>
              <p className="text-2xl font-semibold text-emerald-600 mt-1">
                {venues.filter((v) => v.intake?.status === "completed").length}
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">In Progress</p>
              <p className="text-2xl font-semibold text-amber-600 mt-1">
                {venues.filter((v) => v.intake?.status === "in_progress").length}
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Pending Team Call</p>
              <p className="text-2xl font-semibold text-rose-600 mt-1">
                {venues.filter((v) => !v.intake || v.intake.status === "pending").length}
              </p>
            </div>
          </div>

          {/* Filter Strip */}
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2 relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search paid venue, city, phone, email, plan..."
                className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#9d50bb]"
              />
            </div>

            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="px-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none"
            >
              {uniqueCities.map((c) => (
                <option key={c} value={c}>
                  {c === "ALL" ? "All Cities" : c}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "ALL" | "completed" | "in_progress" | "pending")}
              className="px-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none"
            >
              <option value="ALL">All Intake States</option>
              <option value="pending">Pending Call</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {/* Paid Venues List Table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Paid Venue</th>
                    <th className="py-3.5 px-4">City &amp; Contact</th>
                    <th className="py-3.5 px-4">Active Plan</th>
                    <th className="py-3.5 px-4">Intake Status</th>
                    <th className="py-3.5 px-4 text-right">Call &amp; Fill</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredVenues.map((v) => {
                    const st = v.intake?.status || "pending";
                    return (
                      <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#9d50bb] flex items-center justify-center shrink-0">
                              <Building2 size={18} />
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900 text-sm">{v.venueName}</div>
                              <div className="text-[11px] text-slate-500">
                                {v.venueType} • {v.capacity || 0} PAX
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <div className="flex items-center gap-1 font-medium text-slate-800">
                            <MapPin size={12} className="text-rose-500" />
                            <span>{v.city || "—"}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {v.contactNumber || "No phone"} • {v.contactEmail || "—"}
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-medium">
                            <Crown size={11} />
                            {v.subscriptionPlan}
                          </span>
                        </td>

                        <td className="py-4 px-4">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium",
                              st === "completed" && "bg-emerald-50 text-emerald-700",
                              st === "in_progress" && "bg-amber-50 text-amber-700",
                              st === "pending" && "bg-slate-100 text-slate-600"
                            )}
                          >
                            {st === "completed" ? (
                              <CheckCircle2 size={11} />
                            ) : (
                              <Clock size={11} />
                            )}
                            {st === "completed"
                              ? "Completed & Synced"
                              : st === "in_progress"
                                ? "Draft Saved"
                                : "Pending Team Call"}
                          </span>
                        </td>

                        <td className="py-4 px-4 text-right space-x-2">
                          {v.contactNumber && (
                            <a
                              href={`tel:${v.contactNumber}`}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-medium"
                            >
                              <PhoneCall size={12} />
                              <span>Call</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openIntakeForVenue(v)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-[#9d50bb] text-white text-[11px] font-medium transition-colors"
                          >
                            <span>{v.intake ? "Edit Intake" : "Start Call Intake"}</span>
                            <ChevronRight size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {!loading && filteredVenues.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-16 text-center text-slate-400">
                        No paid venues match the active filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* ===================================================================== */
        /* VIEW 2: 8-STEP INTAKE WIZARD FOR SELECTED PAID VENUE                  */
        /* ===================================================================== */
        <div className="space-y-5">
          {/* Active Venue Call Banner + Visibility Controls */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-semibold text-slate-900 m-0">
                    {intake.basics.venueName || activeVenue.venueName}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-medium">
                    {activeVenue.subscriptionPlan}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Contact: {intake.basics.contactName || activeVenue.ownerName || "Manager"} •{" "}
                  {intake.basics.contactMobile || activeVenue.contactNumber || "—"} • Response hours:{" "}
                  {intake.basics.responseHours}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {intake.basics.contactMobile && (
                  <a
                    href={`tel:${intake.basics.contactMobile}`}
                    className="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <PhoneCall size={13} />
                    <span>Dial {intake.basics.contactMobile}</span>
                  </a>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Save size={13} />
                  <span>{saving ? "Saving..." : "Save Draft"}</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave(true)}
                  className="px-4 py-2 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 size={13} />
                  <span>Complete &amp; Publish</span>
                </button>
              </div>
            </div>

            {/* Public vs Hidden Controls Bar */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500 mb-2">
                <Eye size={13} className="text-emerald-600" />
                <span>Public vs Hidden (SEO / Team Only) Section Controls:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: "showMinimumRequirements" as const, label: "Min Requirements" },
                  { key: "showPricingDisplay" as const, label: "Pricing & Slabs" },
                  { key: "showPaymentAndCancellation" as const, label: "Payment & Cancellation" },
                  { key: "showFoodAlcoholVendors" as const, label: "Food, Alcohol & Vendors" },
                  { key: "showFacilities" as const, label: "Facilities & Rules" },
                  { key: "showDisallowedCategories" as const, label: "Disallowed Categories" },
                  { key: "showBlackoutDates" as const, label: "Blackout Dates" },
                ].map((item) => {
                  const isOn = intake.visibility[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        setIntake({
                          ...intake,
                          visibility: { ...intake.visibility, [item.key]: !isOn },
                        })
                      }
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-medium transition-colors",
                        isOn
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      )}
                    >
                      {isOn ? <Eye size={11} /> : <EyeOff size={11} />}
                      <span>
                        {item.label}: {isOn ? "Shown to Users" : "Hidden"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Step Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {STEP_TITLES.map((title, idx) => (
              <button
                key={title}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={cn(
                  "px-4 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap border transition-all",
                  activeStep === idx
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                )}
              >
                {title}
              </button>
            ))}
          </div>

          {/* Step Form Card */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6">
            {/* ------------------------------------------------------------- */}
            {/* STEP 1: BASICS                                                */}
            {/* ------------------------------------------------------------- */}
            {activeStep === 0 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-semibold text-slate-900 m-0">Step 1: Venue Basics</h3>
                  <VisibilityBadge isPublic />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Venue Name</label>
                    <input
                      type="text"
                      value={intake.basics.venueName}
                      onChange={(e) =>
                        setIntake({ ...intake, basics: { ...intake.basics, venueName: e.target.value } })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:bg-white focus:border-[#9d50bb]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block font-medium text-slate-600 mb-1.5">
                      Venue Categories (Select One or Multiple)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {VENUE_TYPES.map((vt) => {
                        const selected = String(intake.basics.venueType || "")
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        const isActive = selected.some((s) => s.toLowerCase() === vt.toLowerCase());
                        return (
                          <button
                            key={vt}
                            type="button"
                            onClick={() => {
                              const next = isActive
                                ? selected.filter((s) => s.toLowerCase() !== vt.toLowerCase())
                                : [...selected, vt];
                              setIntake({
                                ...intake,
                                basics: { ...intake.basics, venueType: next.join(", ") || "Banquet Hall" },
                              });
                            }}
                            className={cn(
                              "px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors",
                              isActive
                                ? "bg-slate-900 text-white border-slate-900"
                                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                            )}
                          >
                            {vt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Area / Locality</label>
                    <input
                      type="text"
                      value={intake.basics.area}
                      onChange={(e) =>
                        setIntake({ ...intake, basics: { ...intake.basics, area: e.target.value } })
                      }
                      placeholder="e.g. DLF Phase 4 / Andheri West"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:bg-white focus:border-[#9d50bb]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">City</label>
                    <input
                      type="text"
                      value={intake.basics.city}
                      onChange={(e) =>
                        setIntake({ ...intake, basics: { ...intake.basics, city: e.target.value } })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:bg-white focus:border-[#9d50bb]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Map Pin URL / Coordinates</label>
                    <input
                      type="text"
                      value={intake.basics.mapPin}
                      onChange={(e) =>
                        setIntake({ ...intake, basics: { ...intake.basics, mapPin: e.target.value } })
                      }
                      placeholder="https://maps.google.com/..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:bg-white focus:border-[#9d50bb]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Landmark</label>
                    <input
                      type="text"
                      value={intake.basics.landmark}
                      onChange={(e) =>
                        setIntake({ ...intake, basics: { ...intake.basics, landmark: e.target.value } })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:bg-white focus:border-[#9d50bb]"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">Enquiry Contact &amp; Response Hours</span>
                    <VisibilityBadge isPublic={false} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block font-medium text-slate-600 mb-1">Contact Name</label>
                      <input
                        type="text"
                        value={intake.basics.contactName}
                        onChange={(e) =>
                          setIntake({ ...intake, basics: { ...intake.basics, contactName: e.target.value } })
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-600 mb-1">Mobile Number</label>
                      <input
                        type="text"
                        value={intake.basics.contactMobile}
                        onChange={(e) =>
                          setIntake({ ...intake, basics: { ...intake.basics, contactMobile: e.target.value } })
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-600 mb-1">WhatsApp Number</label>
                      <input
                        type="text"
                        value={intake.basics.contactWhatsapp}
                        onChange={(e) =>
                          setIntake({ ...intake, basics: { ...intake.basics, contactWhatsapp: e.target.value } })
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-600 mb-1">Hours They Respond</label>
                      <input
                        type="text"
                        value={intake.basics.responseHours}
                        onChange={(e) =>
                          setIntake({ ...intake, basics: { ...intake.basics, responseHours: e.target.value } })
                        }
                        placeholder="e.g. 10 AM – 8 PM"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 max-w-xs text-xs">
                  <label className="block font-medium text-slate-700 mb-1">
                    Number of Halls, Lawns or Spaces (Next steps repeat per space)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={intake.basics.spaceCount}
                    onChange={(e) => handleSpaceCountChange(parseInt(e.target.value, 10))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none font-semibold"
                  />
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* STEP 2: PARTY CATEGORIES                                      */}
            {/* ------------------------------------------------------------- */}
            {activeStep === 1 && (
              <div className="space-y-6 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-semibold text-slate-900 m-0">
                    Step 2: Party Categories &amp; Category Rules
                  </h3>
                  <VisibilityBadge isPublic />
                </div>

                <div className="space-y-4">
                  <p className="font-medium text-slate-700 m-0">Which categories do you host? (Multi-select)</p>
                  {CATEGORY_GROUPS.map((grp) => (
                    <div key={grp.group} className="space-y-2">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                        {grp.group}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {grp.items.map((cat) => {
                          const selected = intake.partyCategories.allowedCategories.includes(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => toggleAllowedCategory(cat)}
                              className={cn(
                                "px-3 py-1.5 rounded-full border text-xs font-medium transition-colors",
                                selected
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                              )}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Most Popular Category</label>
                    <select
                      value={intake.partyCategories.mostPopularCategory}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          partyCategories: { ...intake.partyCategories, mostPopularCategory: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    >
                      <option value="">Select most popular category...</option>
                      {(intake.partyCategories.allowedCategories.length > 0
                        ? intake.partyCategories.allowedCategories
                        : ALL_CATEGORIES_FLAT
                      ).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-slate-600 mb-1">
                      Any event limited to certain days/times? (e.g. Weddings only on weekends)
                    </label>
                    <input
                      type="text"
                      value={intake.partyCategories.dayTimeLimits}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          partyCategories: { ...intake.partyCategories, dayTimeLimits: e.target.value },
                        })
                      }
                      placeholder="e.g. Weddings Friday–Sunday only; Corporate Mon–Thu"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                </div>

                {/* Per-Category Differences Yes/No */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <span className="font-semibold text-slate-900 block">
                        Do minimums, prices, or rules differ by category? (e.g. Wedding vs Birthday)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Enabling this lets you customize minimums &amp; flat exclusive pricing per event category
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={intake.partyCategories.differentRulesPerCategory}
                      onChange={(e) => handleTogglePerCategoryRules(e.target.checked)}
                      className="w-4 h-4 accent-[#e11d48]"
                    />
                  </label>

                  {intake.partyCategories.differentRulesPerCategory && (
                    <div className="space-y-3 pt-3 border-t border-slate-200">
                      {intake.categoryOverrides.length === 0 ? (
                        <p className="text-slate-500">Select at least one hosted category above to configure per-category rules.</p>
                      ) : (
                        intake.categoryOverrides.map((ov, idx) => (
                          <div key={ov.category} className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                            <div className="font-semibold text-slate-900">{ov.category}</div>
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                              <input
                                type="number"
                                placeholder="Min Guests"
                                value={ov.minimumGuests}
                                onChange={(e) => {
                                  const next = [...intake.categoryOverrides];
                                  next[idx] = { ...ov, minimumGuests: e.target.value };
                                  setIntake({ ...intake, categoryOverrides: next });
                                }}
                                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                              />
                              <input
                                type="number"
                                placeholder="Min Spend (₹)"
                                value={ov.minimumSpend}
                                onChange={(e) => {
                                  const next = [...intake.categoryOverrides];
                                  next[idx] = { ...ov, minimumSpend: e.target.value };
                                  setIntake({ ...intake, categoryOverrides: next });
                                }}
                                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                              />
                              <input
                                type="text"
                                placeholder="Exclusive flat rate (₹ if any)"
                                value={ov.exclusiveFlatCharge}
                                onChange={(e) => {
                                  const next = [...intake.categoryOverrides];
                                  next[idx] = {
                                    ...ov,
                                    exclusiveFlatCharge: e.target.value,
                                    exclusiveBookingCompulsory: Boolean(e.target.value.trim()),
                                  };
                                  setIntake({ ...intake, categoryOverrides: next });
                                }}
                                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                              />
                              <input
                                type="text"
                                placeholder="Custom rule note"
                                value={ov.customRuleSummary}
                                onChange={(e) => {
                                  const next = [...intake.categoryOverrides];
                                  next[idx] = { ...ov, customRuleSummary: e.target.value };
                                  setIntake({ ...intake, categoryOverrides: next });
                                }}
                                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                              />
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Disallowed Categories */}
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="font-medium text-slate-700">Which categories do you NOT allow?</label>
                    <VisibilityBadge isPublic={intake.visibility.showDisallowedCategories} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_CATEGORIES_FLAT.filter((c) => !intake.partyCategories.allowedCategories.includes(c)).map((cat) => {
                      const dis = intake.partyCategories.disallowedCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            const updated = dis
                              ? intake.partyCategories.disallowedCategories.filter((x) => x !== cat)
                              : [...intake.partyCategories.disallowedCategories, cat];
                            setIntake({
                              ...intake,
                              partyCategories: { ...intake.partyCategories, disallowedCategories: updated },
                            });
                          }}
                          className={cn(
                            "px-2.5 py-1 rounded-full border text-[11px] font-medium",
                            dis
                              ? "bg-rose-600 text-white border-rose-600"
                              : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                          )}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={intake.partyCategories.disallowedReason}
                    onChange={(e) =>
                      setIntake({
                        ...intake,
                        partyCategories: { ...intake.partyCategories, disallowedReason: e.target.value },
                      })
                    }
                    placeholder="Reason for disallowed categories (e.g. Residential society noise limit after 10 PM)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                  />
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* STEP 3: MINIMUM REQUIREMENTS & ODD SITUATION LOGIC            */}
            {/* ------------------------------------------------------------- */}
            {activeStep === 2 && (
              <div className="space-y-6 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-semibold text-slate-900 m-0">Step 3: Minimum Requirements</h3>
                  <VisibilityBadge isPublic={intake.visibility.showMinimumRequirements} />
                </div>

                {/* Live Dispute-Prevention Plain Notice Preview */}
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 block mb-1">
                    User-Facing Dispute Prevention Notice Preview
                  </span>
                  <p className="text-sm font-medium m-0">{disputeNoticePreview}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Minimum Guests (PAX)</label>
                    <input
                      type="number"
                      value={intake.minimumRequirements.minimumGuests}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          minimumRequirements: { ...intake.minimumRequirements, minimumGuests: e.target.value },
                        })
                      }
                      placeholder="e.g. 100"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Priced Basis</label>
                    <select
                      value={intake.minimumRequirements.pricingBasis}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          minimumRequirements: {
                            ...intake.minimumRequirements,
                            pricingBasis: e.target.value as "guest_count" | "minimum_guarantee",
                          },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    >
                      <option value="minimum_guarantee">Minimum Guarantee (MG)</option>
                      <option value="guest_count">Actual Guest Count</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Minimum Guarantee Applies To</label>
                    <select
                      value={intake.minimumRequirements.guaranteeAppliesTo}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          minimumRequirements: {
                            ...intake.minimumRequirements,
                            guaranteeAppliesTo: e.target.value as "Food" | "Venue" | "Both Food & Venue",
                          },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    >
                      <option value="Food">Food</option>
                      <option value="Venue">Venue Rental</option>
                      <option value="Both Food & Venue">Both Food &amp; Venue</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={intake.minimumRequirements.chargedOnMinimumGuarantee}
                    onChange={(e) =>
                      setIntake({
                        ...intake,
                        minimumRequirements: {
                          ...intake.minimumRequirements,
                          chargedOnMinimumGuarantee: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-[#e11d48]"
                  />
                  <span className="font-medium text-slate-800">
                    Charge for the guaranteed minimum even if fewer guests attend (shows plain warning line to users)
                  </span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Minimum Spend Applies To</label>
                    <select
                      value={intake.minimumRequirements.minimumSpendType}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          minimumRequirements: {
                            ...intake.minimumRequirements,
                            minimumSpendType: e.target.value as "F&B" | "Total Event",
                          },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    >
                      <option value="F&B">Food &amp; Beverage (F&amp;B)</option>
                      <option value="Total Event">Total Event Spend</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Minimum Spend Amount (₹)</label>
                    <input
                      type="number"
                      value={intake.minimumRequirements.minimumSpend}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          minimumRequirements: { ...intake.minimumRequirements, minimumSpend: e.target.value },
                        })
                      }
                      placeholder="e.g. 150000"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Min Booking Duration (Hours)</label>
                    <input
                      type="number"
                      value={intake.minimumRequirements.minimumBookingHours}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          minimumRequirements: { ...intake.minimumRequirements, minimumBookingHours: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Min Lead Time (Days Ahead)</label>
                    <input
                      type="number"
                      value={intake.minimumRequirements.minimumLeadTimeDays}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          minimumRequirements: { ...intake.minimumRequirements, minimumLeadTimeDays: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                </div>

                {/* Odd-Situation Rules: Exclusive Booking & Full Resort Booking */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-purple-200 bg-purple-50/50 space-y-3">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="font-semibold text-slate-900">
                        Full-venue / exclusive booking compulsory?
                      </span>
                      <input
                        type="checkbox"
                        checked={intake.minimumRequirements.exclusiveBookingCompulsory}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            minimumRequirements: {
                              ...intake.minimumRequirements,
                              exclusiveBookingCompulsory: e.target.checked,
                            },
                          })
                        }
                        className="w-4 h-4 accent-purple-600"
                      />
                    </label>
                    {intake.minimumRequirements.exclusiveBookingCompulsory && (
                      <div>
                        <label className="block text-[11px] font-medium text-purple-900 mb-1">
                          Flat Charge for Exclusive Booking (₹) — guest slabs will hide automatically
                        </label>
                        <input
                          type="number"
                          value={intake.minimumRequirements.exclusiveFlatCharge}
                          onChange={(e) =>
                            setIntake({
                              ...intake,
                              minimumRequirements: {
                                ...intake.minimumRequirements,
                                exclusiveFlatCharge: e.target.value,
                              },
                            })
                          }
                          placeholder="e.g. 350000"
                          className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white outline-none"
                        />
                      </div>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/50 space-y-3">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="font-semibold text-slate-900">Full resort booking required?</span>
                      <input
                        type="checkbox"
                        checked={intake.minimumRequirements.fullResortBooking}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            minimumRequirements: {
                              ...intake.minimumRequirements,
                              fullResortBooking: e.target.checked,
                            },
                          })
                        }
                        className="w-4 h-4 accent-blue-600"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700 mb-1">
                          Min Rooms Required
                        </label>
                        <input
                          type="number"
                          value={intake.minimumRequirements.minimumRooms}
                          onChange={(e) =>
                            setIntake({
                              ...intake,
                              minimumRequirements: { ...intake.minimumRequirements, minimumRooms: e.target.value },
                            })
                          }
                          placeholder="e.g. 25"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700 mb-1">
                          Min Nights
                        </label>
                        <input
                          type="number"
                          value={intake.minimumRequirements.minimumNights}
                          onChange={(e) =>
                            setIntake({
                              ...intake,
                              minimumRequirements: { ...intake.minimumRequirements, minimumNights: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none"
                        />
                      </div>
                    </div>
                    {intake.minimumRequirements.fullResortBooking && (
                      <div>
                        <label className="block text-[11px] font-medium text-blue-900 mb-1">
                          Room-Inclusive Full Resort Package Price (₹)
                        </label>
                        <input
                          type="number"
                          value={intake.minimumRequirements.fullResortInclusivePrice}
                          onChange={(e) =>
                            setIntake({
                              ...intake,
                              minimumRequirements: {
                                ...intake.minimumRequirements,
                                fullResortInclusivePrice: e.target.value,
                              },
                            })
                          }
                          placeholder="e.g. 650000"
                          className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white outline-none"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Small Groups & Guarantee Adjustment */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={intake.minimumRequirements.acceptsSmallGroups}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            minimumRequirements: {
                              ...intake.minimumRequirements,
                              acceptsSmallGroups: e.target.checked,
                            },
                          })
                        }
                      />
                      <span className="font-medium text-slate-800">Accept small groups?</span>
                    </label>
                    {intake.minimumRequirements.acceptsSmallGroups && (
                      <input
                        type="number"
                        placeholder="Small group price (₹)"
                        value={intake.minimumRequirements.smallGroupPrice}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            minimumRequirements: { ...intake.minimumRequirements, smallGroupPrice: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block font-medium text-slate-600 mb-1">
                      Smaller party booking whole space rate type
                    </label>
                    <select
                      value={intake.minimumRequirements.smallGroupPricingMode}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          minimumRequirements: {
                            ...intake.minimumRequirements,
                            smallGroupPricingMode: e.target.value as "Per-head rate" | "Flat package",
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                    >
                      <option value="Per-head rate">Per-head rate</option>
                      <option value="Flat package">Flat package</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={intake.minimumRequirements.allowGuestAdjustmentLater}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            minimumRequirements: {
                              ...intake.minimumRequirements,
                              allowGuestAdjustmentLater: e.target.checked,
                            },
                          })
                        }
                      />
                      <span className="font-medium text-slate-800">Adjust guarantee count later?</span>
                    </label>
                    {intake.minimumRequirements.allowGuestAdjustmentLater && (
                      <input
                        type="number"
                        placeholder="By how many days prior?"
                        value={intake.minimumRequirements.adjustmentAllowedDaysBefore}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            minimumRequirements: {
                              ...intake.minimumRequirements,
                              adjustmentAllowedDaysBefore: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                      />
                    )}
                  </div>
                </div>

                {/* Weekend / Peak / Festival Overrides Table */}
                <div className="space-y-2">
                  <label className="font-semibold text-slate-800 block">
                    Minimums on Weekends, Peak Season &amp; Festivals
                  </label>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                        <tr>
                          <th className="py-2.5 px-3">Period</th>
                          <th className="py-2.5 px-3">Min Guests</th>
                          <th className="py-2.5 px-3">Min Spend (₹)</th>
                          <th className="py-2.5 px-3">Notes / Dates</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {intake.minimumRequirements.weekendPeakTable.map((row, rIdx) => (
                          <tr key={row.occasion}>
                            <td className="py-2 px-3 font-medium text-slate-800">{row.occasion}</td>
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                value={row.minimumGuests}
                                onChange={(e) => {
                                  const next = [...intake.minimumRequirements.weekendPeakTable];
                                  next[rIdx] = { ...row, minimumGuests: e.target.value };
                                  setIntake({
                                    ...intake,
                                    minimumRequirements: { ...intake.minimumRequirements, weekendPeakTable: next },
                                  });
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                value={row.minimumSpend}
                                onChange={(e) => {
                                  const next = [...intake.minimumRequirements.weekendPeakTable];
                                  next[rIdx] = { ...row, minimumSpend: e.target.value };
                                  setIntake({
                                    ...intake,
                                    minimumRequirements: { ...intake.minimumRequirements, weekendPeakTable: next },
                                  });
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="text"
                                value={row.notes}
                                onChange={(e) => {
                                  const next = [...intake.minimumRequirements.weekendPeakTable];
                                  next[rIdx] = { ...row, notes: e.target.value };
                                  setIntake({
                                    ...intake,
                                    minimumRequirements: { ...intake.minimumRequirements, weekendPeakTable: next },
                                  });
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* STEP 4: SPACES & TIMING (REPEATS PER SPACE)                   */}
            {/* ------------------------------------------------------------- */}
            {activeStep === 3 && (
              <div className="space-y-6 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-semibold text-slate-900 m-0">
                    Step 4: Spaces &amp; Timing ({intake.spaces.length} Space{intake.spaces.length !== 1 ? "s" : ""})
                  </h3>
                  <VisibilityBadge isPublic />
                </div>

                {/* Space Tabs */}
                <div className="flex flex-wrap gap-2">
                  {intake.spaces.map((sp, idx) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setActiveSpaceIdx(idx)}
                      className={cn(
                        "px-3.5 py-2 rounded-xl border text-xs font-medium",
                        activeSpaceIdx === idx
                          ? "bg-purple-600 text-white border-purple-600"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      )}
                    >
                      Space {idx + 1}: {sp.name || `Hall/Lawn ${idx + 1}`}
                    </button>
                  ))}
                </div>

                {(() => {
                  const sp = intake.spaces[activeSpaceIdx] || intake.spaces[0];
                  const updateSpace = (patch: Partial<typeof sp>) => {
                    const next = intake.spaces.map((item, i) =>
                      i === activeSpaceIdx ? { ...item, ...patch } : item
                    );
                    setIntake({ ...intake, spaces: next });
                  };
                  return (
                    <div className="space-y-5 border border-slate-200 rounded-2xl p-5 bg-slate-50/50">
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block font-medium text-slate-600 mb-1">Space Name</label>
                          <input
                            type="text"
                            value={sp.name}
                            onChange={(e) => updateSpace({ name: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-medium text-slate-600 mb-1">Setting</label>
                          <select
                            value={sp.setting}
                            onChange={(e) => updateSpace({ setting: e.target.value as any })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                          >
                            <option value="Indoor">Indoor</option>
                            <option value="Outdoor">Outdoor</option>
                            <option value="Indoor + Outdoor">Indoor + Outdoor</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-medium text-slate-600 mb-1">AC</label>
                          <select
                            value={sp.ac}
                            onChange={(e) => updateSpace({ ac: e.target.value as any })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                          >
                            <option value="AC">AC</option>
                            <option value="Non-AC">Non-AC</option>
                            <option value="Partial AC">Partial AC</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-medium text-slate-600 mb-1">Covered / Open</label>
                          <select
                            value={sp.coverType}
                            onChange={(e) => updateSpace({ coverType: e.target.value as any })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                          >
                            <option value="Covered">Covered</option>
                            <option value="Open">Open</option>
                            <option value="Semi-Covered">Semi-Covered</option>
                          </select>
                        </div>
                      </div>

                      {/* Capacity by layout */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
                          <span className="font-semibold text-slate-800 block">Floating Capacity</span>
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="number"
                              placeholder="Min"
                              value={sp.floatingMin}
                              onChange={(e) => updateSpace({ floatingMin: e.target.value })}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                            />
                            <input
                              type="number"
                              placeholder="Max"
                              value={sp.floatingMax}
                              onChange={(e) => updateSpace({ floatingMax: e.target.value })}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                            />
                          </div>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
                          <span className="font-semibold text-slate-800 block">Banquet Seating</span>
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="number"
                              placeholder="Min"
                              value={sp.banquetMin}
                              onChange={(e) => updateSpace({ banquetMin: e.target.value })}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                            />
                            <input
                              type="number"
                              placeholder="Max"
                              value={sp.banquetMax}
                              onChange={(e) => updateSpace({ banquetMax: e.target.value })}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                            />
                          </div>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
                          <span className="font-semibold text-slate-800 block">Theatre Seating</span>
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="number"
                              placeholder="Min"
                              value={sp.theatreMin}
                              onChange={(e) => updateSpace({ theatreMin: e.target.value })}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                            />
                            <input
                              type="number"
                              placeholder="Max"
                              value={sp.theatreMax}
                              onChange={(e) => updateSpace({ theatreMax: e.target.value })}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Combine & Parallel Events + Per-Space Min Overrides */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <label className="flex items-center gap-2 bg-white px-3 py-2.5 rounded-xl border border-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={sp.canCombine}
                            onChange={(e) => updateSpace({ canCombine: e.target.checked })}
                          />
                          <span>Spaces can be combined</span>
                        </label>
                        <label className="flex items-center gap-2 bg-white px-3 py-2.5 rounded-xl border border-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={sp.parallelEventsAllowed}
                            onChange={(e) => updateSpace({ parallelEventsAllowed: e.target.checked })}
                          />
                          <span>Two events can run simultaneously</span>
                        </label>
                        <input
                          type="number"
                          placeholder="Space Min Guests (if diff)"
                          value={sp.minimumGuestsOverride}
                          onChange={(e) => updateSpace({ minimumGuestsOverride: e.target.value })}
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none"
                        />
                        <input
                          type="number"
                          placeholder="Space Min Spend ₹ (if diff)"
                          value={sp.minimumSpendOverride}
                          onChange={(e) => updateSpace({ minimumSpendOverride: e.target.value })}
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none"
                        />
                      </div>

                      {/* Slots */}
                      <div className="space-y-2">
                        <span className="font-semibold text-slate-800 block">Slots &amp; Exact Timings</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                          {(
                            [
                              ["lunch", "Lunch"],
                              ["dinner", "Dinner"],
                              ["night", "Night"],
                              ["fullDay", "Full Day"],
                              ["hourly", "Hourly"],
                            ] as const
                          ).map(([slotKey, slotLabel]) => {
                            const slot = sp.slots[slotKey];
                            return (
                              <div key={slotKey} className="bg-white p-2.5 rounded-xl border border-slate-200 space-y-2">
                                <label className="flex items-center gap-2 font-medium cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={slot.enabled}
                                    onChange={(e) =>
                                      updateSpace({
                                        slots: {
                                          ...sp.slots,
                                          [slotKey]: { ...slot, enabled: e.target.checked },
                                        },
                                      })
                                    }
                                  />
                                  <span>{slotLabel}</span>
                                </label>
                                {slot.enabled && (
                                  <div className="flex gap-1">
                                    <input
                                      type="text"
                                      placeholder="Start"
                                      value={slot.start}
                                      onChange={(e) =>
                                        updateSpace({
                                          slots: {
                                            ...sp.slots,
                                            [slotKey]: { ...slot, start: e.target.value },
                                          },
                                        })
                                      }
                                      className="w-1/2 px-2 py-1 rounded border border-slate-200 text-[11px]"
                                    />
                                    <input
                                      type="text"
                                      placeholder="End"
                                      value={slot.end}
                                      onChange={(e) =>
                                        updateSpace({
                                          slots: {
                                            ...sp.slots,
                                            [slotKey]: { ...slot, end: e.target.value },
                                          },
                                        })
                                      }
                                      className="w-1/2 px-2 py-1 rounded border border-slate-200 text-[11px]"
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block font-medium text-slate-600 mb-1">Setup Time Allowed</label>
                          <input
                            type="text"
                            value={sp.setupTime}
                            onChange={(e) => updateSpace({ setupTime: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-medium text-slate-600 mb-1">Extra-Hour Charge (₹)</label>
                          <input
                            type="number"
                            value={sp.extraHourCharge}
                            onChange={(e) => updateSpace({ extraHourCharge: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-medium text-slate-600 mb-1">Music Cut-Off Time</label>
                          <input
                            type="time"
                            value={sp.musicCutoff}
                            onChange={(e) => updateSpace({ musicCutoff: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-medium text-slate-600 mb-1">Venue Closing Time</label>
                          <input
                            type="time"
                            value={sp.closingTime}
                            onChange={(e) => updateSpace({ closingTime: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                          />
                        </div>
                      </div>

                      {/* Space Photos */}
                      <div className="space-y-2">
                        <label className="block font-medium text-slate-700">Photos for {sp.name}</label>
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5 font-medium">
                            <Upload size={13} />
                            <span>{uploading ? "Uploading..." : "Upload Space Photos"}</span>
                            <input
                              type="file"
                              multiple
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const urls = await uploadToAppwrite(e.target.files);
                                if (urls.length > 0) {
                                  updateSpace({ spacePhotos: [...sp.spacePhotos, ...urls] });
                                }
                              }}
                            />
                          </label>
                          {sp.spacePhotos.map((u, pIdx) => (
                            <div key={pIdx} className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200">
                              <img src={u} alt={sp.name} className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() =>
                                  updateSpace({
                                    spacePhotos: sp.spacePhotos.filter((_, idx2) => idx2 !== pIdx),
                                  })
                                }
                                className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full px-1 text-[9px]"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Blackout & Peak Season Dates */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-medium text-slate-700">Blackout Dates (Unavailable)</label>
                      <VisibilityBadge isPublic={intake.visibility.showBlackoutDates} />
                    </div>
                    <input
                      type="text"
                      value={intake.blackoutDates}
                      onChange={(e) => setIntake({ ...intake, blackoutDates: e.target.value })}
                      placeholder="e.g. 24-25 Dec, Holi, Diwali"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Peak Season Dates</label>
                    <input
                      type="text"
                      value={intake.peakSeasonDates}
                      onChange={(e) => setIntake({ ...intake, peakSeasonDates: e.target.value })}
                      placeholder="e.g. 15 Nov – 15 Feb, Apr – May"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* STEP 5: PRICING FOR DISPLAY                                   */}
            {/* ------------------------------------------------------------- */}
            {activeStep === 4 && (
              <div className="space-y-6 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-semibold text-slate-900 m-0">Step 5: Pricing for Display</h3>
                  <VisibilityBadge isPublic={intake.visibility.showPricingDisplay} />
                </div>

                <div className="space-y-2">
                  <label className="font-medium text-slate-700 block">Pricing Model (Multi-select)</label>
                  <div className="flex flex-wrap gap-2">
                    {["Per Plate", "Flat Rental", "Package", "Minimum Spend"].map((m) => {
                      const active = intake.pricingDisplay.models.includes(m);
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            const updated = active
                              ? intake.pricingDisplay.models.filter((x) => x !== m)
                              : [...intake.pricingDisplay.models, m];
                            setIntake({
                              ...intake,
                              pricingDisplay: { ...intake.pricingDisplay, models: updated },
                            });
                          }}
                          className={cn(
                            "px-3.5 py-1.5 rounded-full border font-medium",
                            active
                              ? "bg-slate-900 text-white border-slate-900"
                              : "bg-slate-50 text-slate-700 border-slate-200"
                          )}
                        >
                          {m}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ODD SITUATION RULE: Hide Guest Slabs if exclusiveBookingCompulsory */}
                {intake.minimumRequirements.exclusiveBookingCompulsory ? (
                  <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 space-y-1">
                    <div className="font-semibold">
                      Exclusive Booking Compulsory is ON — Guest Slabs Hidden Automatically
                    </div>
                    <p className="m-0">
                      Users will see a flat exclusive price of{" "}
                      <strong>
                        ₹{Number(intake.minimumRequirements.exclusiveFlatCharge || 0).toLocaleString("en-IN")}
                      </strong>{" "}
                      instead of guest-count slab rows.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="font-semibold text-slate-800 block">
                      Rate Table by Guest-Count Slabs (₹)
                    </label>
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                          <tr>
                            <th className="py-2.5 px-3">Guest Slab</th>
                            <th className="py-2.5 px-3">Weekday</th>
                            <th className="py-2.5 px-3">Weekend</th>
                            <th className="py-2.5 px-3">Peak Season</th>
                            <th className="py-2.5 px-3">Off-Season</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {intake.pricingDisplay.rateTable.map((row, idx) => (
                            <tr key={row.slabLabel}>
                              <td className="py-2 px-3 font-medium text-slate-800">{row.slabLabel}</td>
                              {(["weekday", "weekend", "peakSeason", "offSeason"] as const).map((col) => (
                                <td key={col} className="py-2 px-2">
                                  <input
                                    type="number"
                                    value={row[col]}
                                    onChange={(e) => {
                                      const next = [...intake.pricingDisplay.rateTable];
                                      next[idx] = { ...row, [col]: e.target.value };
                                      setIntake({
                                        ...intake,
                                        pricingDisplay: { ...intake.pricingDisplay, rateTable: next },
                                      });
                                    }}
                                    placeholder="₹"
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Veg Rate / Plate (₹)</label>
                    <input
                      type="number"
                      value={intake.pricingDisplay.vegRate}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          pricingDisplay: { ...intake.pricingDisplay, vegRate: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Non-Veg Rate / Plate (₹)</label>
                    <input
                      type="number"
                      value={intake.pricingDisplay.nonVegRate}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          pricingDisplay: { ...intake.pricingDisplay, nonVegRate: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Jain Menu Rate / Plate (₹)</label>
                    <input
                      type="number"
                      value={intake.pricingDisplay.jainRate}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          pricingDisplay: { ...intake.pricingDisplay, jainRate: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Taxes (GST &amp; Service)</label>
                    <select
                      value={intake.pricingDisplay.taxMode}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          pricingDisplay: { ...intake.pricingDisplay, taxMode: e.target.value as any },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    >
                      <option value="Inclusive of GST & Service Charge">Inclusive of GST &amp; Service Charge</option>
                      <option value="Exclusive of GST & Service Charge">Exclusive of GST &amp; Service Charge</option>
                      <option value="GST Extra, Service Charge Included">GST Extra, Service Charge Included</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Room Rate / Night (₹)</label>
                    <input
                      type="number"
                      value={intake.pricingDisplay.roomRate}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          pricingDisplay: { ...intake.pricingDisplay, roomRate: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Free Rooms Included</label>
                    <input
                      type="number"
                      value={intake.pricingDisplay.freeRoomsIncluded}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          pricingDisplay: { ...intake.pricingDisplay, freeRoomsIncluded: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Extra Guest Charge / Head (₹)</label>
                    <input
                      type="number"
                      value={intake.pricingDisplay.extraGuestCharge}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          pricingDisplay: { ...intake.pricingDisplay, extraGuestCharge: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Rental &amp; Catering Billing</label>
                    <select
                      value={intake.pricingDisplay.rentalAndCateringMode}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          pricingDisplay: {
                            ...intake.pricingDisplay,
                            rentalAndCateringMode: e.target.value as any,
                          },
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    >
                      <option value="Charged together">Charged together</option>
                      <option value="Charged separately">Charged separately</option>
                      <option value="Both options available">Both options available</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Discounts or Off-Season Offers</label>
                    <input
                      type="text"
                      value={intake.pricingDisplay.discountsOffer}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          pricingDisplay: { ...intake.pricingDisplay, discountsOffer: e.target.value },
                        })
                      }
                      placeholder="e.g. 15% off on Mon–Wed daytime bookings"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* STEP 6: PAYMENT & CANCELLATION TERMS                          */}
            {/* ------------------------------------------------------------- */}
            {activeStep === 5 && (
              <div className="space-y-6 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-semibold text-slate-900 m-0">
                    Step 6: Payment &amp; Cancellation Terms
                  </h3>
                  <VisibilityBadge isPublic={intake.visibility.showPaymentAndCancellation} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Booking Token Type</label>
                    <select
                      value={intake.paymentTerms.tokenType}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          paymentTerms: { ...intake.paymentTerms, tokenType: e.target.value as "percent" | "fixed" },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    >
                      <option value="percent">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">
                      Token Amount ({intake.paymentTerms.tokenType === "percent" ? "%" : "₹"})
                    </label>
                    <input
                      type="number"
                      value={intake.paymentTerms.tokenAmount}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          paymentTerms: { ...intake.paymentTerms, tokenAmount: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Security Deposit (₹)</label>
                    <input
                      type="number"
                      value={intake.paymentTerms.securityDepositAmount}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          paymentTerms: { ...intake.paymentTerms, securityDepositAmount: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Deposit Refund Days</label>
                    <input
                      type="number"
                      value={intake.paymentTerms.securityDepositRefundDays}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          paymentTerms: { ...intake.paymentTerms, securityDepositRefundDays: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                </div>

                {/* Accepted Payment Modes */}
                <div className="space-y-2">
                  <label className="font-medium text-slate-700 block">Accepted Payment Modes</label>
                  <div className="flex flex-wrap gap-2">
                    {["Cash", "UPI", "Cheque", "NEFT", "Card"].map((mode) => {
                      const active = intake.paymentTerms.acceptedModes.includes(mode);
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            const updated = active
                              ? intake.paymentTerms.acceptedModes.filter((x) => x !== mode)
                              : [...intake.paymentTerms.acceptedModes, mode];
                            setIntake({
                              ...intake,
                              paymentTerms: { ...intake.paymentTerms, acceptedModes: updated },
                            });
                          }}
                          className={cn(
                            "px-3.5 py-1.5 rounded-full border font-medium",
                            active
                              ? "bg-slate-900 text-white border-slate-900"
                              : "bg-slate-50 text-slate-700 border-slate-200"
                          )}
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Payment Schedule */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-50 px-3 py-2 font-semibold text-slate-800 border-b border-slate-200">
                      Payment Schedule (% Due per Milestone)
                    </div>
                    <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <tbody className="divide-y divide-slate-100">
                        {intake.paymentTerms.paymentSchedule.map((row, idx) => (
                          <tr key={row.milestone}>
                            <td className="py-2 px-3 font-medium text-slate-700">{row.milestone}</td>
                            <td className="py-2 px-3 w-28">
                              <input
                                type="number"
                                value={row.percent}
                                onChange={(e) => {
                                  const next = [...intake.paymentTerms.paymentSchedule];
                                  next[idx] = { ...row, percent: e.target.value };
                                  setIntake({
                                    ...intake,
                                    paymentTerms: { ...intake.paymentTerms, paymentSchedule: next },
                                  });
                                }}
                                placeholder="%"
                                className="w-full px-2.5 py-1 rounded border border-slate-200 bg-slate-50"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </div>

                  {/* Cancellation Slabs */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-50 px-3 py-2 font-semibold text-slate-800 border-b border-slate-200">
                      Cancellation Slabs (Refund %)
                    </div>
                    <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <tbody className="divide-y divide-slate-100">
                        {intake.paymentTerms.cancellationSlabs.map((row, idx) => (
                          <tr key={row.windowLabel}>
                            <td className="py-2 px-3 font-medium text-slate-700">{row.windowLabel}</td>
                            <td className="py-2 px-3 w-28">
                              <input
                                type="number"
                                value={row.refundPercent}
                                onChange={(e) => {
                                  const next = [...intake.paymentTerms.cancellationSlabs];
                                  next[idx] = { ...row, refundPercent: e.target.value };
                                  setIntake({
                                    ...intake,
                                    paymentTerms: { ...intake.paymentTerms, cancellationSlabs: next },
                                  });
                                }}
                                placeholder="%"
                                className="w-full px-2.5 py-1 rounded border border-slate-200 bg-slate-50"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Non-Refundable Portion</label>
                    <input
                      type="text"
                      value={intake.paymentTerms.nonRefundablePortion}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          paymentTerms: { ...intake.paymentTerms, nonRefundablePortion: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Rescheduling Rules</label>
                    <input
                      type="text"
                      value={intake.paymentTerms.reschedulingRules}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          paymentTerms: { ...intake.paymentTerms, reschedulingRules: e.target.value },
                        })
                      }
                      placeholder="e.g. Allowed once within 90 days"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Rescheduling Fee (₹ or %)</label>
                    <input
                      type="text"
                      value={intake.paymentTerms.reschedulingFee}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          paymentTerms: { ...intake.paymentTerms, reschedulingFee: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer w-fit">
                  <input
                    type="checkbox"
                    checked={intake.paymentTerms.advanceAdjustableNewDate}
                    onChange={(e) =>
                      setIntake({
                        ...intake,
                        paymentTerms: { ...intake.paymentTerms, advanceAdjustableNewDate: e.target.checked },
                      })
                    }
                  />
                  <span className="font-medium text-slate-800">Advance adjustable against a new date?</span>
                </label>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* STEP 7: FOOD, ALCOHOL & VENDORS                               */}
            {/* ------------------------------------------------------------- */}
            {activeStep === 6 && (
              <div className="space-y-6 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-semibold text-slate-900 m-0">Step 7: Food, Alcohol &amp; Vendors</h3>
                  <VisibilityBadge isPublic={intake.visibility.showFoodAlcoholVendors} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Catering Policy</label>
                    <select
                      value={intake.foodAlcoholVendors.cateringPolicy}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          foodAlcoholVendors: { ...intake.foodAlcoholVendors, cateringPolicy: e.target.value as any },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    >
                      <option value="In-house only">In-house only</option>
                      <option value="Outside allowed">Outside allowed</option>
                      <option value="Both">Both</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Outside Catering Fee / Plate (₹)</label>
                    <input
                      type="number"
                      value={intake.foodAlcoholVendors.outsideCateringFeePerPlate}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          foodAlcoholVendors: {
                            ...intake.foodAlcoholVendors,
                            outsideCateringFeePerPlate: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Alcohol Policy</label>
                    <select
                      value={intake.foodAlcoholVendors.alcoholPolicy}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          foodAlcoholVendors: { ...intake.foodAlcoholVendors, alcoholPolicy: e.target.value as any },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    >
                      <option value="Not allowed">Not allowed</option>
                      <option value="In-house bar">In-house bar</option>
                      <option value="BYOB allowed">BYOB allowed</option>
                      <option value="In-house & BYOB">In-house &amp; BYOB</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">BYOB Corkage Fee (₹)</label>
                    <input
                      type="number"
                      value={intake.foodAlcoholVendors.byobCorkageFee}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          foodAlcoholVendors: { ...intake.foodAlcoholVendors, byobCorkageFee: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Decor Policy</label>
                    <select
                      value={intake.foodAlcoholVendors.decorPolicy}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          foodAlcoholVendors: { ...intake.foodAlcoholVendors, decorPolicy: e.target.value as any },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    >
                      <option value="In-house only">In-house only</option>
                      <option value="Outside allowed">Outside allowed</option>
                      <option value="Both">Both</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Outside Decor Fee (₹)</label>
                    <input
                      type="number"
                      value={intake.foodAlcoholVendors.outsideDecorFee}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          foodAlcoholVendors: { ...intake.foodAlcoholVendors, outsideDecorFee: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                </div>

                {/* Menu Types */}
                <div className="space-y-2">
                  <label className="font-medium text-slate-700 block">Menu Types Offered</label>
                  <div className="flex flex-wrap gap-2">
                    {["Veg Only", "Non-Veg", "Jain", "Live Counters"].map((mt) => {
                      const active = intake.foodAlcoholVendors.menuTypes.includes(mt);
                      return (
                        <button
                          key={mt}
                          type="button"
                          onClick={() => {
                            const updated = active
                              ? intake.foodAlcoholVendors.menuTypes.filter((x) => x !== mt)
                              : [...intake.foodAlcoholVendors.menuTypes, mt];
                            setIntake({
                              ...intake,
                              foodAlcoholVendors: { ...intake.foodAlcoholVendors, menuTypes: updated },
                            });
                          }}
                          className={cn(
                            "px-3.5 py-1.5 rounded-full border font-medium",
                            active
                              ? "bg-slate-900 text-white border-slate-900"
                              : "bg-slate-50 text-slate-700 border-slate-200"
                          )}
                        >
                          {mt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Repeatable Menu Packages */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">Menu Packages</span>
                    <button
                      type="button"
                      onClick={() =>
                        setIntake({
                          ...intake,
                          foodAlcoholVendors: {
                            ...intake.foodAlcoholVendors,
                            menuPackages: [
                              ...intake.foodAlcoholVendors.menuPackages,
                              { name: "", price: "", items: "" },
                            ],
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-medium"
                    >
                      <Plus size={12} /> Add Package
                    </button>
                  </div>
                  <div className="space-y-2">
                    {intake.foodAlcoholVendors.menuPackages.map((pkg, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <input
                          type="text"
                          placeholder="Package Name"
                          value={pkg.name}
                          onChange={(e) => {
                            const next = [...intake.foodAlcoholVendors.menuPackages];
                            next[idx] = { ...pkg, name: e.target.value };
                            setIntake({
                              ...intake,
                              foodAlcoholVendors: { ...intake.foodAlcoholVendors, menuPackages: next },
                            });
                          }}
                          className="sm:col-span-4 px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                        />
                        <input
                          type="number"
                          placeholder="Price (₹)"
                          value={pkg.price}
                          onChange={(e) => {
                            const next = [...intake.foodAlcoholVendors.menuPackages];
                            next[idx] = { ...pkg, price: e.target.value };
                            setIntake({
                              ...intake,
                              foodAlcoholVendors: { ...intake.foodAlcoholVendors, menuPackages: next },
                            });
                          }}
                          className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Included items (e.g. 4 Starters, 3 Mains, 2 Desserts)"
                          value={pkg.items}
                          onChange={(e) => {
                            const next = [...intake.foodAlcoholVendors.menuPackages];
                            next[idx] = { ...pkg, items: e.target.value };
                            setIntake({
                              ...intake,
                              foodAlcoholVendors: { ...intake.foodAlcoholVendors, menuPackages: next },
                            });
                          }}
                          className="sm:col-span-5 px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = intake.foodAlcoholVendors.menuPackages.filter((_, i) => i !== idx);
                            setIntake({
                              ...intake,
                              foodAlcoholVendors: { ...intake.foodAlcoholVendors, menuPackages: next },
                            });
                          }}
                          className="sm:col-span-1 p-2 text-rose-600 hover:bg-rose-50 rounded-lg justify-self-center"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* DJ, Outside Vendors, Fireworks, Baraat */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer font-medium">
                      <span>DJ / Sound / Music Allowed</span>
                      <input
                        type="checkbox"
                        checked={intake.foodAlcoholVendors.djAllowed}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            foodAlcoholVendors: { ...intake.foodAlcoholVendors, djAllowed: e.target.checked },
                          })
                        }
                      />
                    </label>
                    {intake.foodAlcoholVendors.djAllowed && (
                      <input
                        type="time"
                        value={intake.foodAlcoholVendors.musicTimeLimit}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            foodAlcoholVendors: { ...intake.foodAlcoholVendors, musicTimeLimit: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                      />
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer font-medium">
                      <span>Outside Photo / Makeup Allowed</span>
                      <input
                        type="checkbox"
                        checked={intake.foodAlcoholVendors.outsidePhotoMakeupAllowed}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            foodAlcoholVendors: {
                              ...intake.foodAlcoholVendors,
                              outsidePhotoMakeupAllowed: e.target.checked,
                            },
                          })
                        }
                      />
                    </label>
                    {intake.foodAlcoholVendors.outsidePhotoMakeupAllowed && (
                      <input
                        type="number"
                        placeholder="Royalty fee if any (₹)"
                        value={intake.foodAlcoholVendors.outsideVendorFee}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            foodAlcoholVendors: { ...intake.foodAlcoholVendors, outsideVendorFee: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                      />
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span>Fireworks Allowed</span>
                      <input
                        type="checkbox"
                        checked={intake.foodAlcoholVendors.fireworksAllowed}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            foodAlcoholVendors: { ...intake.foodAlcoholVendors, fireworksAllowed: e.target.checked },
                          })
                        }
                      />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span>Cold Pyro Allowed</span>
                      <input
                        type="checkbox"
                        checked={intake.foodAlcoholVendors.coldPyroAllowed}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            foodAlcoholVendors: { ...intake.foodAlcoholVendors, coldPyroAllowed: e.target.checked },
                          })
                        }
                      />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span>Baraat Procession Allowed</span>
                      <input
                        type="checkbox"
                        checked={intake.foodAlcoholVendors.baraatAllowed}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            foodAlcoholVendors: { ...intake.foodAlcoholVendors, baraatAllowed: e.target.checked },
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* STEP 8: FACILITIES, PHOTOS, SEO HIDDEN & DECLARATION          */}
            {/* ------------------------------------------------------------- */}
            {activeStep === 7 && (
              <div className="space-y-6 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-semibold text-slate-900 m-0">
                    Step 8: Facilities, House Rules &amp; SEO / Verification
                  </h3>
                  <VisibilityBadge isPublic={intake.visibility.showFacilities} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Parking (Cars)</label>
                    <input
                      type="number"
                      value={intake.facilities.parkingCars}
                      onChange={(e) =>
                        setIntake({ ...intake, facilities: { ...intake.facilities, parkingCars: e.target.value } })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Parking (Buses)</label>
                    <input
                      type="number"
                      value={intake.facilities.parkingBuses}
                      onChange={(e) =>
                        setIntake({ ...intake, facilities: { ...intake.facilities, parkingBuses: e.target.value } })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Total Rooms Count</label>
                    <input
                      type="number"
                      value={intake.facilities.roomsCount}
                      onChange={(e) =>
                        setIntake({ ...intake, facilities: { ...intake.facilities, roomsCount: e.target.value } })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Room Rate Avg (₹)</label>
                    <input
                      type="number"
                      value={intake.facilities.roomsAvgRate}
                      onChange={(e) =>
                        setIntake({ ...intake, facilities: { ...intake.facilities, roomsAvgRate: e.target.value } })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Check-In Time</label>
                    <input
                      type="time"
                      value={intake.facilities.checkInTime}
                      onChange={(e) =>
                        setIntake({ ...intake, facilities: { ...intake.facilities, checkInTime: e.target.value } })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Check-Out Time</label>
                    <input
                      type="time"
                      value={intake.facilities.checkOutTime}
                      onChange={(e) =>
                        setIntake({ ...intake, facilities: { ...intake.facilities, checkOutTime: e.target.value } })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Site Visit Timings</label>
                    <input
                      type="text"
                      value={intake.facilities.siteVisitTimings}
                      onChange={(e) =>
                        setIntake({
                          ...intake,
                          facilities: { ...intake.facilities, siteVisitTimings: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Menu / Rate Card Upload or URL</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={intake.facilities.rateCardUrl}
                        onChange={(e) =>
                          setIntake({ ...intake, facilities: { ...intake.facilities, rateCardUrl: e.target.value } })
                        }
                        placeholder="Paste or upload..."
                        className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none"
                      />
                      <label className="px-2.5 py-2 rounded-xl bg-slate-900 text-white cursor-pointer inline-flex items-center">
                        <Upload size={12} />
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={async (e) => {
                            const urls = await uploadToAppwrite(e.target.files);
                            if (urls[0]) {
                              setIntake({
                                ...intake,
                                facilities: { ...intake.facilities, rateCardUrl: urls[0] },
                              });
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Facilities & House Rules Checkboxes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="font-semibold text-slate-800 block mb-1">Amenities &amp; Infrastructure</span>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ["powerBackup", "Power Backup"],
                          ["acAvailable", "AC Available"],
                          ["wifiAvailable", "Wi-Fi Available"],
                          ["stageAvailable", "Stage Available"],
                          ["bridalRoomAvailable", "Bridal Room"],
                          ["liftAvailable", "Lift / Elevator"],
                        ] as const
                      ).map(([k, lbl]) => (
                        <label key={k} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={intake.facilities[k]}
                            onChange={(e) =>
                              setIntake({
                                ...intake,
                                facilities: { ...intake.facilities, [k]: e.target.checked },
                              })
                            }
                          />
                          <span>{lbl}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="font-semibold text-slate-800 block mb-1">House Rules</span>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ["smokingAllowed", "Smoking Allowed"],
                          ["petsAllowed", "Pets Allowed"],
                          ["kidsAllowed", "Kids Allowed"],
                          ["outsideCakeAllowed", "Outside Cake Allowed"],
                        ] as const
                      ).map(([k, lbl]) => (
                        <label key={k} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={intake.facilities[k]}
                            onChange={(e) =>
                              setIntake({
                                ...intake,
                                facilities: { ...intake.facilities, [k]: e.target.checked },
                              })
                            }
                          />
                          <span>{lbl}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                {/* HIDDEN FROM USERS: SEO & Internal Call Team Fields */}
                <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">SEO &amp; Internal Call Team Details</span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-slate-200 text-[10px]">
                      <Lock size={10} /> Always Hidden from Public Users
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-300 mb-1">Target SEO Keywords</label>
                      <input
                        type="text"
                        value={intake.seoInternal.seoKeywords}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            seoInternal: { ...intake.seoInternal, seoKeywords: e.target.value },
                          })
                        }
                        placeholder="e.g. best wedding resort in Haldwani, poolside birthday venue"
                        className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-300 mb-1">Verified By (Team Member)</label>
                      <input
                        type="text"
                        value={intake.seoInternal.verifiedByAgent}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            seoInternal: { ...intake.seoInternal, verifiedByAgent: e.target.value },
                          })
                        }
                        placeholder="Call agent name"
                        className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 outline-none"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] text-slate-300 mb-1">
                        SEO Meta Description / Internal Negotiation Notes
                      </label>
                      <textarea
                        rows={2}
                        value={intake.seoInternal.internalCallNotes}
                        onChange={(e) =>
                          setIntake({
                            ...intake,
                            seoInternal: { ...intake.seoInternal, internalCallNotes: e.target.value },
                          })
                        }
                        placeholder="Internal floor pricing notes, manager preferences, SEO summary..."
                        className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Declaration */}
                <label className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50/70 border border-rose-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={intake.facilities.declarationAccepted}
                    onChange={(e) =>
                      setIntake({
                        ...intake,
                        facilities: { ...intake.facilities, declarationAccepted: e.target.checked },
                      })
                    }
                    className="mt-0.5 w-4 h-4 accent-[#e11d48]"
                  />
                  <span className="text-slate-800 font-medium leading-relaxed">
                    Declaration: I confirm that all venue specifications, pricing slabs, minimum guest guarantees, cancellation terms, and house rules above were verified with the venue owner/manager.
                  </span>
                </label>
              </div>
            )}

            {/* Step Footer Navigation */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                disabled={activeStep === 0}
                onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <ChevronLeft size={14} />
                <span>Previous Step</span>
              </button>

              <div className="flex items-center gap-2.5">
                {activeStep < STEP_TITLES.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      void handleSave(false);
                      setActiveStep((s) => Math.min(STEP_TITLES.length - 1, s + 1));
                    }}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-[#9d50bb] text-white text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <span>Save &amp; Next Step</span>
                    <ChevronRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSave(true)}
                    className="px-6 py-2.5 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 size={14} />
                    <span>{saving ? "Saving..." : "Save & Mark Completed"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
