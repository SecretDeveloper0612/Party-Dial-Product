"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Target,
  Sliders,
  Layers,
  Activity,
  FileSearch,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  PauseCircle,
  PlayCircle,
  Phone,
  MapPin,
  Users,
  Send,
  Play,
  ShieldAlert,
  Lock,
  Building2,
  Filter,
  ChevronRight,
  Award,
  IndianRupee
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ScoreBreakdown {
  distanceLocality: number;
  budgetFit: number;
  capacityFit: number;
  planTier: number;
  responseHistory: number;
  fairness: number;
}

interface SetVenueEntry {
  venueId: string;
  venueName: string;
  city: string;
  landmark?: string;
  pincode?: string;
  capacity: number;
  segment: "above100" | "below100";
  tier: "Platinum" | "Gold" | "Silver";
  subscriptionPlan: string;
  ownerKey: string;
  monthlyLeads: number;
  consecutiveSet1Count: number;
  rotationDemoted: boolean;
  missingPhone?: boolean;
  score: number;
  scoreBreakdown: ScoreBreakdown;
  contactNumber?: string;
  deliveryStatus?: string;
  accessRevoked?: boolean;
}

interface SetGroup {
  setNumber: number;
  rankRange: string;
  released?: boolean;
  releasedAt?: string | null;
  venues: SetVenueEntry[];
}

interface ExcludedVenueEntry {
  venueId: string;
  venueName: string;
  city?: string;
  stage: string;
  reason: string;
  tier?: string;
  subscriptionPlan?: string;
}

interface CityCategoryMatrixItem {
  city: string;
  category: "above100" | "below100";
  eventCategoryKey?: string;
  eventCategoryLabel?: string;
  categoryLabel: string;
  totalRegistered: number;
  eligibleCount: number;
  excludedCount: number;
  paidExcludedCount?: number;
  paidExcluded?: ExcludedVenueEntry[];
  sets: SetGroup[];
  overflow: any[];
  excluded: ExcludedVenueEntry[];
}

interface CategoryBucketSpec {
  key: string;
  label: string;
  above100Only?: boolean;
}

interface CitySummaryItem {
  city: string;
  totalRegistered: number;
  paidCount: number;
}

interface AutoPolicy {
  autoModeEnabled: boolean;
  weights: {
    distanceLocality: number;
    budgetFit: number;
    capacityFit: number;
    planTier: number;
    responseHistory: number;
    fairness: number;
  };
  setSize: number;
  maxSets: number;
  engagementTarget: number;
  releaseDelayHours: number;
  keepPreviousSetAccess: boolean;
  countedActions: string[];
  budgetTolerancePct: number;
  localityRadiusKm: number;
  maxTopTierPerSet: number;
  rotationLookbackLeads: number;
  capMode: "hard" | "soft";
  requirePhoneStrictly?: boolean;
  above100MonthlyCap: number;
  below100MonthlyCap: number;
  below100AllowFallbackToAbove100: boolean;
  distributionRotationMode?: "score_with_cooldown" | "round_robin_sets";
}

interface VenueControl {
  paused?: boolean;
  complaintFlag?: boolean;
  complaintNote?: string;
  tierOverride?: "Auto" | "Platinum" | "Gold" | "Silver";
  ownerKeyOverride?: string;
  customMonthlyCap?: number | null;
}

interface LeadBatch {
  batchId: string;
  inquiryId: string;
  createdAt: string;
  segment: "above100" | "below100";
  city: string;
  inquiry: {
    name: string;
    phone: string;
    email?: string;
    eventType: string;
    guests: number;
    eventDate?: string;
    budget?: string;
    location?: string;
    pincode?: string;
    leadSource?: string;
  };
  policySnapshot: {
    engagementTarget: number;
    releaseDelayHours: number;
    keepPreviousSetAccess: boolean;
    countedActions: string[];
    capMode: string;
  };
  totalEvaluated: number;
  eligibleCount: number;
  excludedCount: number;
  excluded: ExcludedVenueEntry[];
  sets: SetGroup[];
  currentReleasedSet: number;
  lastSetReleasedAt?: string;
  engagementCount: number;
  engagements: {
    id: string;
    venueId: string;
    venueName: string;
    setNumber: number;
    actionType: string;
    timestamp: string;
  }[];
  status: string;
  closedAt?: string | null;
  closeReason?: string | null;
  auditLog: { at: string; action: string; detail: string }[];
}

const TIER_BADGE: Record<string, string> = {
  Platinum: "bg-purple-50 text-purple-700 border-purple-200",
  Gold: "bg-amber-50 text-amber-700 border-amber-200",
  Silver: "bg-slate-100 text-slate-700 border-slate-200",
};

const STATUS_BADGE: Record<string, string> = {
  ACTIVE_SET_1: "bg-blue-50 text-blue-700 border-blue-200",
  ACTIVE_SET_2: "bg-amber-50 text-amber-700 border-amber-200",
  ACTIVE_SET_3: "bg-orange-50 text-orange-700 border-orange-200",
  CLOSED_TARGET_REACHED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CLOSED_BOOKED: "bg-emerald-50 text-emerald-800 border-emerald-300",
  CLOSED_UNREACHABLE: "bg-rose-50 text-rose-700 border-rose-200",
  COMPLETED_ALL_SETS: "bg-slate-100 text-slate-700 border-slate-200",
  UNMATCHED: "bg-red-50 text-red-700 border-red-200",
};

export default function AutoLeadDistributionPage() {
  const [activeTab, setActiveTab] = useState<"sets" | "batches" | "policy" | "audit">("sets");
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [policy, setPolicy] = useState<AutoPolicy | null>(null);
  const [matrix, setMatrix] = useState<CityCategoryMatrixItem[]>([]);
  const [allCities, setAllCities] = useState<CitySummaryItem[]>([]);
  const [categoryBuckets, setCategoryBuckets] = useState<CategoryBucketSpec[]>([]);
  const [batches, setBatches] = useState<LeadBatch[]>([]);
  const [venueControls, setVenueControls] = useState<Record<string, VenueControl>>({});
  const [totalVenuesScanned, setTotalVenuesScanned] = useState(0);

  // Filters on Tab 1
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [cityPickerSearch, setCityPickerSearch] = useState<string>("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<"BOTH" | "below100" | "above100">("BOTH");
  const [selectedEventCategory, setSelectedEventCategory] = useState<string>("BY_CATEGORY");
  const [expandedExcludedKey, setExpandedExcludedKey] = useState<string | null>(null);

  // Simulator / Dispatch Lead Modal State
  const [showSimModal, setShowSimModal] = useState(false);
  const [simMode, setSimMode] = useState<"simulate" | "dispatch">("simulate");
  const [simResult, setSimResult] = useState<any>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simForm, setSimForm] = useState({
    name: "Test Inquiry",
    phone: "9876543210",
    email: "",
    eventType: "Wedding",
    guests: "250",
    budget: "500000",
    city: "",
    location: "",
    pincode: "",
    eventDate: ""
  });

  // Tab 2 & 4 Filters
  const [batchStatusFilter, setBatchStatusFilter] = useState<string>("ALL");
  const [batchSegmentFilter, setBatchSegmentFilter] = useState<string>("ALL");
  const [selectedAuditBatchId, setSelectedAuditBatchId] = useState<string>("");

  const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
  const base = rawBase.replace(/\/+$/, "");
  const serverUrl = base.endsWith("/api") ? base : `${base}/api`;
  const [phoneDrafts, setPhoneDrafts] = useState<Record<string, string>>({});

  const handleSaveVenuePhone = async (venueId: string) => {
    const phone = (phoneDrafts[venueId] || "").trim();
    if (phone.replace(/\D/g, "").length < 10) {
      notify("error", "Enter a valid 10-digit working phone number.");
      return;
    }
    try {
      const res = await fetch(`${serverUrl}/leads/auto/venue-phone/${venueId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone })
      });
      const json = await res.json();
      if (json.status === "success") {
        notify("success", json.message || "Working phone saved — Set updated!");
        setPhoneDrafts((prev) => ({ ...prev, [venueId]: "" }));
        fetchOverview();
      } else {
        notify("error", json.message || "Failed to save phone");
      }
    } catch (err: any) {
      notify("error", err?.message || "Failed to save phone");
    }
  };

  const notify = (type: "success" | "error", text: string) => {
    setActionMsg({ type, text });
    setTimeout(() => setActionMsg(null), 5000);
  };

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const cityParam = selectedCity && selectedCity !== "ALL" ? `&city=${encodeURIComponent(selectedCity)}` : "";
      const res = await fetch(
        `${serverUrl}/leads/auto/overview?eventCategory=${encodeURIComponent(selectedEventCategory)}${cityParam}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (json.status === "success" && json.data) {
        setPolicy(json.data.policy);
        setMatrix(json.data.matrix || []);
        setAllCities(json.data.allCities || []);
        setCategoryBuckets(json.data.categoryBuckets || []);
        setBatches(json.data.batches || []);
        setVenueControls(json.data.venueControls || {});
        setTotalVenuesScanned(json.data.totalVenuesScanned || 0);
        if (!selectedAuditBatchId && json.data.batches?.length > 0) {
          setSelectedAuditBatchId(json.data.batches[0].batchId);
        }
      } else {
        notify("error", json.message || "Failed to load auto distribution data");
      }
    } catch (err: any) {
      notify("error", err?.message || "Server unreachable");
    } finally {
      setLoading(false);
    }
  }, [serverUrl, selectedAuditBatchId, selectedEventCategory, selectedCity]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const sortedAllCities = useMemo(() => {
    const list = allCities.length > 0
      ? [...allCities]
      : Array.from(new Set(matrix.map((m) => m.city))).map((c) => ({
          city: c,
          totalRegistered: 0,
          paidCount: 1,
        }));
    return list.sort((a, b) => {
      if ((b.paidCount > 0 ? 1 : 0) !== (a.paidCount > 0 ? 1 : 0)) {
        return b.paidCount - a.paidCount;
      }
      return a.city.localeCompare(b.city);
    });
  }, [allCities, matrix]);

  const filteredMatrixByCity = useMemo(() => {
    if (!selectedCity) return [];
    const grouped: Record<string, { below100: CityCategoryMatrixItem[]; above100: CityCategoryMatrixItem[] }> = {};
    for (const item of matrix) {
      if (selectedCity !== "ALL" && item.city.toLowerCase() !== selectedCity.toLowerCase()) continue;
      if (selectedCategoryFilter !== "BOTH" && item.category !== selectedCategoryFilter) continue;
      if (!grouped[item.city]) grouped[item.city] = { below100: [], above100: [] };
      grouped[item.city][item.category].push(item);
    }
    return Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b));
  }, [matrix, selectedCity, selectedCategoryFilter]);

  const kpis = useMemo(() => {
    const belowSet = new Set<string>();
    const aboveSet = new Set<string>();
    matrix.forEach((m) => {
      m.sets.forEach((s) =>
        s.venues.forEach((v) => {
          if (m.category === "below100") belowSet.add(v.venueId);
          else aboveSet.add(v.venueId);
        })
      );
    });
    const activeBatches = batches.filter((b) => b.status.startsWith("ACTIVE")).length;
    const closedAt5 = batches.filter((b) => b.status === "CLOSED_TARGET_REACHED").length;
    return {
      citiesCount: sortedAllCities.length,
      below100Eligible: belowSet.size,
      above100Eligible: aboveSet.size,
      activeBatches,
      closedAt5
    };
  }, [matrix, sortedAllCities, batches]);

  const handleToggleVenueControl = async (venueId: string, patch: Partial<VenueControl>) => {
    try {
      const res = await fetch(`${serverUrl}/leads/auto/venue-control/${venueId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch)
      });
      const json = await res.json();
      if (json.status === "success") {
        notify("success", "Venue control updated — recalculating Sets of 3...");
        fetchOverview();
      } else {
        notify("error", json.message || "Update failed");
      }
    } catch (err: any) {
      notify("error", err?.message || "Failed to update venue control");
    }
  };

  const handleSavePolicy = async () => {
    if (!policy) return;
    try {
      const res = await fetch(`${serverUrl}/leads/auto/policy`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(policy)
      });
      const json = await res.json();
      if (json.status === "success") {
        notify("success", "Lead distribution weights, caps & release rules saved.");
        fetchOverview();
      } else {
        notify("error", json.message || "Failed to save policy");
      }
    } catch (err: any) {
      notify("error", err?.message || "Failed to save policy");
    }
  };

  const handleRunDueCheck = async () => {
    try {
      const res = await fetch(`${serverUrl}/leads/auto/process-due`, { method: "POST" });
      const json = await res.json();
      notify("success", json.message || "Checked due releases.");
      fetchOverview();
    } catch (err: any) {
      notify("error", err?.message || "Failed escalation sweep");
    }
  };

  const handleReleaseNextSet = async (batchId: string) => {
    try {
      const res = await fetch(`${serverUrl}/leads/auto/batches/${batchId}/release-next`, { method: "POST" });
      const json = await res.json();
      notify("success", json.message || "Updated set release");
      fetchOverview();
    } catch (err: any) {
      notify("error", err?.message || "Release failed");
    }
  };

  const handleCloseBatch = async (batchId: string, reason: "CLOSED_BOOKED" | "CLOSED_UNREACHABLE") => {
    try {
      const res = await fetch(`${serverUrl}/leads/auto/batches/${batchId}/close`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason })
      });
      const json = await res.json();
      notify("success", json.message || "Batch closed");
      fetchOverview();
    } catch (err: any) {
      notify("error", err?.message || "Failed to close batch");
    }
  };

  const handleRunSimOrDispatch = async () => {
    setSimLoading(true);
    setSimResult(null);
    try {
      const endpoint = simMode === "simulate" ? `${serverUrl}/leads/auto/simulate` : `${serverUrl}/leads/auto/dispatch`;
      const payload = {
        ...simForm,
        guests: parseInt(simForm.guests, 10) || 0,
        locations: simForm.location ? [simForm.location] : (simForm.city ? [simForm.city] : []),
        pincodes: simForm.pincode ? [simForm.pincode] : []
      };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.status === "success") {
        setSimResult(json.data);
        if (simMode === "dispatch") {
          notify("success", json.message || "Lead dispatched to Set 1!");
          fetchOverview();
        }
      } else {
        notify("error", json.message || "Operation failed");
      }
    } catch (err: any) {
      notify("error", err?.message || "Request failed");
    } finally {
      setSimLoading(false);
    }
  };

  const weightsSum = policy
    ? Number(policy.weights.distanceLocality || 0) +
      Number(policy.weights.budgetFit || 0) +
      Number(policy.weights.capacityFit || 0) +
      Number(policy.weights.planTier || 0) +
      Number(policy.weights.responseHistory || 0) +
      Number(policy.weights.fairness || 0)
    : 100;

  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      if (batchStatusFilter !== "ALL" && b.status !== batchStatusFilter) return false;
      if (batchSegmentFilter !== "ALL" && b.segment !== batchSegmentFilter) return false;
      return true;
    });
  }, [batches, batchStatusFilter, batchSegmentFilter]);

  const activeAuditBatch = useMemo(() => {
    return batches.find((b) => b.batchId === selectedAuditBatchId) || batches[0] || null;
  }, [batches, selectedAuditBatchId]);

  const renderCategoryBlock = (item: CityCategoryMatrixItem) => {
    const isBelow = item.category === "below100";
    const excludedKey = `${item.city}__${item.category}__${item.eventCategoryKey || "all"}`;
    const showExcluded = expandedExcludedKey === excludedKey;

    return (
      <div
        key={excludedKey}
        className={cn(
          "rounded-2xl border p-5 space-y-4 bg-white shadow-sm",
          isBelow ? "border-amber-200/80" : "border-purple-200/80"
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {item.eventCategoryLabel && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-900 text-white">
                  {item.eventCategoryLabel}
                </span>
              )}
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-[11px] font-medium border",
                  isBelow
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-purple-50 text-purple-800 border-purple-200"
                )}
              >
                {isBelow ? "Below 100 PAX • ₹4,999/mo" : "Above 100 PAX • ₹7,999/mo"}
              </span>
              {isBelow && (
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-rose-50 text-rose-700 border border-rose-200">
                  No Wedding Leads
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">{item.categoryLabel}</p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
              {item.eligibleCount} Eligible
            </span>
            <button
              onClick={() => setExpandedExcludedKey(showExcluded ? null : excludedKey)}
              className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs transition-colors"
            >
              {item.excludedCount} Excluded {showExcluded ? "▲" : "▼"}
            </button>
          </div>
        </div>

        {/* Sets Columns (All sets 1..N for 50-venue cities, max 3 per set; Sets 1-3 active per lead) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {item.sets.map((setGroup) => (
            <div
              key={setGroup.setNumber}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-3 flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "w-6 h-6 rounded-md text-xs font-semibold flex items-center justify-center text-white",
                      setGroup.setNumber === 1
                        ? "bg-emerald-600"
                        : setGroup.setNumber === 2
                        ? "bg-amber-600"
                        : "bg-slate-600"
                    )}
                  >
                    S{setGroup.setNumber}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Set {setGroup.setNumber} (Ranks {setGroup.rankRange})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {setGroup.setNumber === 1
                        ? "Immediate release"
                        : setGroup.setNumber === 2
                        ? `Release after ${policy?.releaseDelayHours || 24}h (<${policy?.engagementTarget || 5} eng)`
                        : `Final release after ${(policy?.releaseDelayHours || 24) * 2}h`}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 font-medium">
                  {setGroup.venues.length}/{policy?.setSize || 3}
                </span>
              </div>

              {setGroup.venues.length === 0 ? (
                <div className="flex-1 flex items-center justify-center py-6 text-center text-xs text-slate-400">
                  No venue queued in Set {setGroup.setNumber}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {setGroup.venues.map((v, idx) => {
                    const ctrl = venueControls[v.venueId] || {};
                    return (
                      <div
                        key={v.venueId}
                        className="bg-white rounded-xl border border-slate-200/80 p-3 space-y-2 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-semibold text-slate-400">
                                #{(setGroup.setNumber - 1) * (policy?.setSize || 3) + idx + 1}
                              </span>
                              <p className="text-xs font-semibold text-slate-900 truncate">{v.venueName}</p>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {v.landmark || v.city} • {v.pincode || "No Pin"} • Cap {v.capacity}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="inline-block px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-semibold">
                              {v.score}/100
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={cn("px-2 py-0.5 rounded text-[10px] font-medium border", TIER_BADGE[v.tier])}>
                            {v.tier}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600">
                            Mo Leads: {v.monthlyLeads}
                          </span>
                          {v.rotationDemoted && (
                            <span className="px-2 py-0.5 rounded text-[10px] bg-amber-50 text-amber-700 border border-amber-200">
                              Rotated from S1
                            </span>
                          )}
                          {v.missingPhone && (
                            <span className="px-2 py-0.5 rounded text-[10px] bg-amber-50 text-amber-800 border border-amber-200" title="Email + Dashboard delivery only until phone is added">
                              No Phone (Email Only)
                            </span>
                          )}
                        </div>

                        {/* 6-Factor Mini Score Bar */}
                        <div className="grid grid-cols-6 gap-1 pt-1 text-[10px] text-center text-slate-500 border-t border-slate-100">
                          <div title="Distance & Locality">
                            <span className="block text-slate-400">Dist</span>
                            <span className="font-medium text-slate-700">{v.scoreBreakdown.distanceLocality}</span>
                          </div>
                          <div title="Budget Fit">
                            <span className="block text-slate-400">Bud</span>
                            <span className="font-medium text-slate-700">{v.scoreBreakdown.budgetFit}</span>
                          </div>
                          <div title="Capacity Fit">
                            <span className="block text-slate-400">Cap</span>
                            <span className="font-medium text-slate-700">{v.scoreBreakdown.capacityFit}</span>
                          </div>
                          <div title="Plan Tier">
                            <span className="block text-slate-400">Tier</span>
                            <span className="font-medium text-slate-700">{v.scoreBreakdown.planTier}</span>
                          </div>
                          <div title="Response History (30d)">
                            <span className="block text-slate-400">Resp</span>
                            <span className="font-medium text-slate-700">{v.scoreBreakdown.responseHistory}</span>
                          </div>
                          <div title="Fairness">
                            <span className="block text-slate-400">Fair</span>
                            <span className="font-medium text-slate-700">{v.scoreBreakdown.fairness}</span>
                          </div>
                        </div>

                        {/* Quick Partner Operational Controls */}
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                          <select
                            value={ctrl.tierOverride || "Auto"}
                            onChange={(e) => handleToggleVenueControl(v.venueId, { tierOverride: e.target.value as any })}
                            className="text-[11px] bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-slate-700"
                            title="Override plan tier"
                          >
                            <option value="Auto">Tier: Auto</option>
                            <option value="Platinum">Platinum</option>
                            <option value="Gold">Gold</option>
                            <option value="Silver">Silver</option>
                          </select>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleToggleVenueControl(v.venueId, { paused: !ctrl.paused })}
                              className="px-2 py-0.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] border border-amber-200"
                              title="Pause lead delivery"
                            >
                              Pause
                            </button>
                            <button
                              onClick={() =>
                                handleToggleVenueControl(v.venueId, {
                                  complaintFlag: !ctrl.complaintFlag,
                                  complaintNote: !ctrl.complaintFlag ? "Complaint flag raised by Admin" : ""
                                })
                              }
                              className="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] border border-rose-200"
                              title="Flag complaint"
                            >
                              Flag
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Excluded Venues Drawer */}
        {showExcluded && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Excluded from Eligible Pool ({item.excluded.length})
            </p>
            {item.excluded.length === 0 ? (
              <p className="text-xs text-slate-400">No excluded venues in this city & category.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto">
                {item.excluded.map((ex) => {
                  const ctrl = venueControls[ex.venueId] || {};
                  return (
                    <div
                      key={ex.venueId}
                      className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 truncate">{ex.venueName}</p>
                        <p className="text-[11px] text-rose-600 truncate">
                          {ex.stage}: {ex.reason}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {ex.stage === "NO_WORKING_PHONE" && (
                          <>
                            <input
                              type="text"
                              placeholder="10-digit phone"
                              value={phoneDrafts[ex.venueId] || ""}
                              onChange={(e) =>
                                setPhoneDrafts((prev) => ({ ...prev, [ex.venueId]: e.target.value }))
                              }
                              className="w-28 px-2 py-1 rounded border border-slate-200 text-[11px]"
                            />
                            <button
                              onClick={() => handleSaveVenuePhone(ex.venueId)}
                              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white text-[11px]"
                            >
                              Save Phone
                            </button>
                          </>
                        )}
                        {(ctrl.paused || ctrl.complaintFlag) && (
                          <button
                            onClick={() =>
                              handleToggleVenueControl(ex.venueId, {
                                paused: false,
                                complaintFlag: false,
                                complaintNote: ""
                              })
                            }
                            className="shrink-0 px-2 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px]"
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/70 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-500 to-purple-600 flex items-center justify-center text-white shadow-sm">
            <Layers size={24} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Auto Lead Distribution (Sets of 3)</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              City-wise Below 100 PAX & Above 100 PAX Sets of 3 • 5-Engagement Auto-Close • 24h Escalation
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              setSimMode("simulate");
              setSimResult(null);
              setShowSimModal(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <Play size={14} /> Dry-Run Simulator
          </button>
          <button
            onClick={() => {
              setSimMode("dispatch");
              setSimResult(null);
              setShowSimModal(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-purple-600 hover:opacity-95 text-white text-xs font-medium flex items-center gap-1.5 shadow-sm"
          >
            <Send size={14} /> Dispatch Auto Lead
          </button>
          <button
            onClick={handleRunDueCheck}
            className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-medium flex items-center gap-1.5"
            title="Check & release any batches past 24h window"
          >
            <Clock size={14} /> Run 24h Escalation
          </button>
          <button
            onClick={fetchOverview}
            className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600"
            title="Refresh"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {actionMsg && (
        <div
          className={cn(
            "px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between",
            actionMsg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          )}
        >
          <span>{actionMsg.text}</span>
          <button onClick={() => setActionMsg(null)} className="text-slate-500 hover:text-slate-800">
            ×
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200/70 shadow-sm">
          <p className="text-[11px] text-slate-500">Cities Covered</p>
          <p className="text-lg font-semibold text-slate-900 mt-1">{kpis.citiesCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/70 shadow-sm">
          <p className="text-[11px] text-slate-500">Eligible Below 100 PAX</p>
          <p className="text-lg font-semibold text-amber-700 mt-1">{kpis.below100Eligible}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/70 shadow-sm">
          <p className="text-[11px] text-slate-500">Eligible Above 100 PAX</p>
          <p className="text-lg font-semibold text-purple-700 mt-1">{kpis.above100Eligible}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/70 shadow-sm">
          <p className="text-[11px] text-slate-500">Open Auto Batches</p>
          <p className="text-lg font-semibold text-blue-700 mt-1">{kpis.activeBatches}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/70 shadow-sm">
          <p className="text-[11px] text-slate-500">Closed at 5 Engagements</p>
          <p className="text-lg font-semibold text-emerald-700 mt-1">{kpis.closedAt5}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border border-slate-200/70 shadow-sm">
        {[
          { id: "sets", label: "City Sets of 3 (Below 100 & Above 100)", icon: Building2 },
          { id: "batches", label: `Active Lead Batches (${batches.length})`, icon: Activity },
          { id: "policy", label: "Weights, Caps & Release Rules", icon: Sliders },
          { id: "audit", label: "Dispute & Audit Ledger", icon: FileSearch },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors",
                active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              )}
            >
              <Icon size={15} /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CITY SETS OF 3 */}
      {activeTab === "sets" && (
        <div className="space-y-5">
          {/* City + Party Category + Paid Tier Filter Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200/70 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                  <MapPin size={14} /> City:
                </span>
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                >
                  <option value="">-- Select a City ({sortedAllCities.length}) --</option>
                  {sortedAllCities.map((c) => (
                    <option key={c.city} value={c.city}>
                      {c.city} ({c.paidCount > 0 ? `${c.paidCount} paid • ` : ""}{c.totalRegistered} total)
                    </option>
                  ))}
                  <option value="ALL">Show All Active Paid Cities</option>
                </select>
                {selectedCity && (
                  <button
                    type="button"
                    onClick={() => setSelectedCity("")}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Category:</span>
                <select
                  value={selectedEventCategory}
                  onChange={(e) => setSelectedEventCategory(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                >
                  <option value="BY_CATEGORY">All Categories (Split Per Category)</option>
                  {(categoryBuckets.length > 0
                    ? categoryBuckets
                    : [
                        { key: "wedding", label: "Wedding & Pre-Wedding" },
                        { key: "birthday", label: "Birthday & Kids Party" },
                        { key: "corporate", label: "Corporate & Conference" },
                        { key: "family", label: "Anniversary & Family" },
                        { key: "social", label: "Kitty & Social" },
                        { key: "nightlife", label: "DJ, Pool & Theme Party" },
                      ]
                  ).map((b) => (
                    <option key={b.key} value={b.key}>
                      {b.label}
                    </option>
                  ))}
                  <option value="ALL_COMBINED">Combined (No Category Split)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {[
                { id: "BOTH", label: "Both Paid Categories" },
                { id: "below100", label: "Below 100 PAX Only" },
                { id: "above100", label: "Above 100 PAX Only" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setSelectedCategoryFilter(opt.id as any)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors",
                    selectedCategoryFilter === opt.id
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {!selectedCity ? (
            <div className="bg-white rounded-2xl p-6 border border-slate-200/70 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Select a City to View Sets of 3</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pick any city below (or from the City dropdown above) to view its Below 100 PAX, Above 100 PAX &amp; Category Sets.
                  </p>
                </div>
                <input
                  type="text"
                  value={cityPickerSearch}
                  onChange={(e) => setCityPickerSearch(e.target.value)}
                  placeholder="Search city..."
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs w-full sm:w-56 outline-none focus:border-slate-400"
                />
              </div>

              {loading ? (
                <p className="text-xs text-slate-400 py-6 text-center">Loading cities...</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                  {sortedAllCities
                    .filter((c) => !cityPickerSearch.trim() || c.city.toLowerCase().includes(cityPickerSearch.toLowerCase()))
                    .map((c) => (
                      <button
                        key={c.city}
                        type="button"
                        onClick={() => setSelectedCity(c.city)}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-900 text-left transition-all"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">{c.city}</p>
                          <p className="text-[11px] text-slate-500">{c.totalRegistered} venue(s)</p>
                        </div>
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 border",
                            c.paidCount > 0
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          )}
                        >
                          {c.paidCount} Paid
                        </span>
                      </button>
                    ))}
                </div>
              )}
            </div>
          ) : loading ? (
            <div className="bg-white rounded-2xl p-12 text-center text-xs text-slate-500 border border-slate-200/70">
              Evaluating {totalVenuesScanned || "registered"} venues for {selectedCity}...
            </div>
          ) : filteredMatrixByCity.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-xs text-slate-500 border border-slate-200/70 space-y-2">
              <p className="font-medium text-slate-700">
                No eligible paid venues formed Sets in {selectedCity} for the selected category filter.
              </p>
              <p className="text-slate-400">
                Try switching Category to &quot;Combined (No Category Split)&quot; or check Paid Tier / Excluded status.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredMatrixByCity.map(([cityName, categories]) => (
                <div key={cityName} className="space-y-3">
                  <div className="flex items-center gap-2 px-1">
                    <MapPin size={16} className="text-rose-500" />
                    <h2 className="text-base font-semibold text-slate-900">{cityName}</h2>
                    <span className="text-xs text-slate-400">• Sets of 3 by Paid Tier &amp; Category</span>
                  </div>
                  <div className="space-y-4">
                    {categories.below100.map((item) => renderCategoryBlock(item))}
                    {categories.above100.map((item) => renderCategoryBlock(item))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ACTIVE LEAD BATCHES */}
      {activeTab === "batches" && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200/70 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {["ALL", "ACTIVE_SET_1", "ACTIVE_SET_2", "ACTIVE_SET_3", "CLOSED_TARGET_REACHED", "CLOSED_BOOKED", "UNMATCHED"].map(
                (st) => (
                  <button
                    key={st}
                    onClick={() => setBatchStatusFilter(st)}
                    className={cn(
                      "px-3 py-1 rounded-lg text-[11px] font-medium border",
                      batchStatusFilter === st
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-600 border-slate-200"
                    )}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
            <select
              value={batchSegmentFilter}
              onChange={(e) => setBatchSegmentFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5"
            >
              <option value="ALL">All Categories</option>
              <option value="above100">Above 100 PAX</option>
              <option value="below100">Below 100 PAX</option>
            </select>
          </div>

          {filteredBatches.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-xs text-slate-500 border border-slate-200/70">
              No lead batches found. Incoming website leads or dispatched test leads appear here with live Set 1/2/3 release and 5-engagement tracking.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBatches.map((batch) => {
                const target = batch.policySnapshot?.engagementTarget || 5;
                const pct = Math.min(100, Math.round((batch.engagementCount / target) * 100));
                const isActive = batch.status.startsWith("ACTIVE");
                return (
                  <div
                    key={batch.batchId}
                    className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-900">{batch.inquiry.name}</span>
                          <span className="text-xs text-slate-500">{batch.inquiry.phone}</span>
                          <span
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[11px] font-medium border",
                              STATUS_BADGE[batch.status] || "bg-slate-100 text-slate-700"
                            )}
                          >
                            {batch.status}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] border",
                              batch.segment === "below100"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-purple-50 text-purple-800 border-purple-200"
                            )}
                          >
                            {batch.segment === "below100" ? "Below 100 PAX" : "Above 100 PAX"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {batch.inquiry.eventType} • {batch.inquiry.guests} Guests •{" "}
                          {batch.city || batch.inquiry.location || "N/A"} • {batch.batchId}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isActive && batch.currentReleasedSet < 3 && (
                          <button
                            onClick={() => handleReleaseNextSet(batch.batchId)}
                            className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-medium"
                          >
                            Release Set {batch.currentReleasedSet + 1} Now
                          </button>
                        )}
                        {isActive && (
                          <>
                            <button
                              onClick={() => handleCloseBatch(batch.batchId, "CLOSED_BOOKED")}
                              className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-medium"
                            >
                              Mark Booked
                            </button>
                            <button
                              onClick={() => handleCloseBatch(batch.batchId, "CLOSED_UNREACHABLE")}
                              className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-medium"
                            >
                              Unreachable
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => {
                            setSelectedAuditBatchId(batch.batchId);
                            setActiveTab("audit");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
                        >
                          Audit Log
                        </button>
                      </div>
                    </div>

                    {/* Engagement Progress Bar */}
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          Tracked Engagements (Open / Call / WhatsApp)
                        </span>
                        <span className="font-semibold text-slate-900">
                          {batch.engagementCount} / {target}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={cn(
                            "h-full transition-all duration-300",
                            batch.engagementCount >= target ? "bg-emerald-500" : "bg-rose-500"
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* Sets Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {batch.sets.map((s) => (
                        <div
                          key={s.setNumber}
                          className={cn(
                            "rounded-xl border p-3 text-xs space-y-1.5",
                            s.released ? "bg-white border-emerald-200" : "bg-slate-50 border-slate-200 opacity-75"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-800">Set {s.setNumber}</span>
                            <span
                              className={cn(
                                "text-[10px] px-2 py-0.5 rounded-full font-medium",
                                s.released ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-600"
                              )}
                            >
                              {s.released ? "Released" : "Staged"}
                            </span>
                          </div>
                          {s.venues.length === 0 ? (
                            <p className="text-[11px] text-slate-400">No venues in this set</p>
                          ) : (
                            s.venues.map((sv) => (
                              <div key={sv.venueId} className="flex items-center justify-between text-[11px] text-slate-700">
                                <span className="truncate">{sv.venueName}</span>
                                <span className="font-medium shrink-0 ml-2">{sv.score} pts</span>
                              </div>
                            ))
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: POLICY, WEIGHTS & CAPS */}
      {activeTab === "policy" && policy && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Scoring Formula, Balance Rules & Release Policy</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Applied uniformly to every incoming lead and city category queue
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-medium border",
                  weightsSum === 100
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                )}
              >
                Weights Total: {weightsSum} / 100
              </span>
              <button
                onClick={handleSavePolicy}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium"
              >
                Save Policy
              </button>
            </div>
          </div>

          {/* Toggle Global Engine */}
          <label className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900">Enable Auto Set-of-3 Engine on All Incoming Leads</p>
              <p className="text-xs text-slate-500">
                Routes website inquiries, general inquiries & GSheet syncs through Sets of 3 instead of broadcasting to all venues.
              </p>
            </div>
            <input
              type="checkbox"
              checked={policy.autoModeEnabled}
              onChange={(e) => setPolicy({ ...policy, autoModeEnabled: e.target.checked })}
              className="w-5 h-5 accent-rose-600"
            />
          </label>

          {/* 6 Scoring Weights */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Step 2: Venue Scoring Weights (Suggested Total = 100)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { key: "distanceLocality", label: "Distance & Locality Match" },
                { key: "budgetFit", label: "Budget Fit (±Tolerance)" },
                { key: "capacityFit", label: "Capacity Fit" },
                { key: "planTier", label: "Plan Tier (Silver / Gold / Platinum)" },
                { key: "responseHistory", label: "Response History (30d Opens & Calls)" },
                { key: "fairness", label: "Fairness (Fewer Monthly Leads)" },
              ].map((w) => (
                <div key={w.key} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 block">{w.label}</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={(policy.weights as any)[w.key]}
                    onChange={(e) =>
                      setPolicy({
                        ...policy,
                        weights: { ...policy.weights, [w.key]: Number(e.target.value) || 0 }
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Monthly Cap Strategy + Parameters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Monthly Lead Cap & Fairness Controls
              </h3>
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-700 block">Monthly Cap Behaviour</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "soft", label: "Soft Cap (Lower Fairness Score)" },
                    { id: "hard", label: "Hard Cap (Remove from Pool)" },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPolicy({ ...policy, capMode: m.id as any })}
                      className={cn(
                        "p-2.5 rounded-xl border text-xs font-medium text-left",
                        policy.capMode === m.id
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Above 100 PAX Monthly Cap</label>
                  <input
                    type="number"
                    min={1}
                    value={policy.above100MonthlyCap}
                    onChange={(e) => setPolicy({ ...policy, above100MonthlyCap: Number(e.target.value) || 1 })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Below 100 PAX Monthly Cap</label>
                  <input
                    type="number"
                    min={1}
                    value={policy.below100MonthlyCap}
                    onChange={(e) => setPolicy({ ...policy, below100MonthlyCap: Number(e.target.value) || 1 })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Max Platinum per Set</label>
                  <input
                    type="number"
                    min={1}
                    max={3}
                    value={policy.maxTopTierPerSet}
                    onChange={(e) => setPolicy({ ...policy, maxTopTierPerSet: Number(e.target.value) || 2 })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Rotation Demote After Set-1 Streak</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={policy.rotationLookbackLeads}
                    onChange={(e) => setPolicy({ ...policy, rotationLookbackLeads: Number(e.target.value) || 2 })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Set Size, 5-Engagement & Escalation Rules
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Venues per Set (Max 3)</label>
                  <input
                    type="number"
                    min={1}
                    max={3}
                    value={Math.min(3, policy.setSize || 3)}
                    onChange={(e) => setPolicy({ ...policy, setSize: Math.max(1, Math.min(3, Number(e.target.value) || 3)) })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Engagement Close Target</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={policy.engagementTarget}
                    onChange={(e) => setPolicy({ ...policy, engagementTarget: Number(e.target.value) || 5 })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Escalation Window (Hours)</label>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={policy.releaseDelayHours}
                    onChange={(e) => setPolicy({ ...policy, releaseDelayHours: Number(e.target.value) || 24 })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Budget Tolerance (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={policy.budgetTolerancePct}
                    onChange={(e) => setPolicy({ ...policy, budgetTolerancePct: Number(e.target.value) || 15 })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="text-xs font-medium text-slate-700 block">
                  Large City Pool Rotation (for 20–50+ Paid Venues per City)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { id: "score_with_cooldown", label: "Score + 2-Lead Set-1 Cooldown" },
                    { id: "round_robin_sets", label: "Full-Pool Round-Robin Across Sets" },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPolicy({ ...policy, distributionRotationMode: mode.id as any })}
                      className={cn(
                        "p-2.5 rounded-xl border text-xs font-medium text-left",
                        (policy.distributionRotationMode || "score_with_cooldown") === mode.id
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      )}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={policy.keepPreviousSetAccess}
                  onChange={(e) => setPolicy({ ...policy, keepPreviousSetAccess: e.target.checked })}
                  className="w-4 h-4 accent-rose-600"
                />
                <span>Keep Set 1 access active once Set 2 / Set 3 is released</span>
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!policy.requirePhoneStrictly}
                  onChange={(e) => setPolicy({ ...policy, requirePhoneStrictly: e.target.checked })}
                  className="w-4 h-4 accent-rose-600"
                />
                <span>Require 10-digit venue phone strictly (otherwise allow verified paid partners via email/dashboard)</span>
              </label>

              <div>
                <p className="text-xs text-slate-600 mb-1.5">Actions Counted Toward 5-Engagement Limit:</p>
                <div className="flex flex-wrap gap-3 text-xs">
                  {["open", "call", "whatsapp"].map((act) => {
                    const checked = policy.countedActions.includes(act);
                    return (
                      <label key={act} className="flex items-center gap-1.5 cursor-pointer capitalize">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? Array.from(new Set([...policy.countedActions, act]))
                              : policy.countedActions.filter((x) => x !== act);
                            setPolicy({ ...policy, countedActions: next });
                          }}
                          className="w-4 h-4 accent-rose-600"
                        />
                        <span>{act}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT & PARTNER DISPUTE LEDGER */}
      {activeTab === "audit" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2 max-h-[650px] overflow-y-auto">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-1 pb-2 border-b border-slate-100">
              Select Lead Batch ({batches.length})
            </h3>
            {batches.map((b) => (
              <button
                key={b.batchId}
                onClick={() => setSelectedAuditBatchId(b.batchId)}
                className={cn(
                  "w-full text-left p-3 rounded-xl border text-xs transition-colors space-y-1",
                  activeAuditBatch?.batchId === b.batchId
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold truncate">{b.inquiry.name}</span>
                  <span className="text-[10px] opacity-80">{b.engagementCount}/{b.policySnapshot?.engagementTarget || 5}</span>
                </div>
                <p className="text-[11px] opacity-75 truncate">
                  {b.city || b.inquiry.location} • {b.inquiry.eventType} • {b.inquiry.guests} pax
                </p>
                <p className="text-[10px] opacity-65">{b.status}</p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-5">
            {!activeAuditBatch ? (
              <p className="text-xs text-slate-400">Select a lead batch on the left to inspect its Step 1–Step 6 dispute log.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Batch {activeAuditBatch.batchId} — {activeAuditBatch.inquiry.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Evaluated {activeAuditBatch.totalEvaluated} • Eligible {activeAuditBatch.eligibleCount} • Excluded {activeAuditBatch.excludedCount}
                    </p>
                  </div>
                  <span className={cn("px-2.5 py-1 rounded-full text-xs border font-medium", STATUS_BADGE[activeAuditBatch.status])}>
                    {activeAuditBatch.status}
                  </span>
                </div>

                {/* Timeline */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Execution & Release Timeline</h4>
                  <div className="space-y-1.5 max-h-52 overflow-y-auto bg-slate-50 rounded-xl p-3 border border-slate-100">
                    {activeAuditBatch.auditLog.map((ev, i) => (
                      <div key={i} className="text-xs flex items-start gap-2.5">
                        <span className="text-[10px] text-slate-400 shrink-0 mt-0.5">
                          {new Date(ev.at).toLocaleString("en-IN", { hour12: true })}
                        </span>
                        <span className="font-semibold text-slate-700 shrink-0">{ev.action}:</span>
                        <span className="text-slate-600">{ev.detail}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Exclusions to answer "Why didn't I get this lead?" */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Excluded Venues & Exact Rejection Reasons ({activeAuditBatch.excluded.length})
                  </h4>
                  <div className="space-y-1.5 max-h-64 overflow-y-auto">
                    {activeAuditBatch.excluded.map((ex) => (
                      <div key={ex.venueId} className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                        <span className="font-medium text-slate-800">{ex.venueName}</span>
                        <span className="text-rose-600 text-[11px]">{ex.stage}: {ex.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Simulator / Dispatch Modal */}
      {showSimModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">
                {simMode === "simulate" ? "Dry-Run Lead Match Simulator" : "Dispatch Lead via Sets-of-3 Engine"}
              </h3>
              <button onClick={() => setShowSimModal(false)} className="text-slate-400 hover:text-slate-700 text-lg">
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              {simMode === "dispatch" && (
                <>
                  <div>
                    <label className="text-slate-600 block mb-1">Customer Name</label>
                    <input
                      value={simForm.name}
                      onChange={(e) => setSimForm({ ...simForm, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-1">Customer Phone</label>
                    <input
                      value={simForm.phone}
                      onChange={(e) => setSimForm({ ...simForm, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="text-slate-600 block mb-1">Event Type</label>
                <input
                  value={simForm.eventType}
                  onChange={(e) => setSimForm({ ...simForm, eventType: e.target.value })}
                  placeholder="Wedding, Birthday, Corporate..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-600 block mb-1">Guests (PAX)</label>
                <input
                  type="number"
                  value={simForm.guests}
                  onChange={(e) => setSimForm({ ...simForm, guests: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-600 block mb-1">City</label>
                <input
                  value={simForm.city}
                  onChange={(e) => setSimForm({ ...simForm, city: e.target.value })}
                  placeholder="e.g. Haldwani, Agra, Delhi"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-600 block mb-1">Locality / Pincode</label>
                <input
                  value={simForm.location}
                  onChange={(e) => setSimForm({ ...simForm, location: e.target.value, pincode: e.target.value })}
                  placeholder="Area or 6-digit pincode"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-600 block mb-1">Budget (₹ Total or Per-Plate)</label>
                <input
                  value={simForm.budget}
                  onChange={(e) => setSimForm({ ...simForm, budget: e.target.value })}
                  placeholder="e.g. 500000"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-600 block mb-1">Event Date</label>
                <input
                  type="date"
                  value={simForm.eventDate}
                  onChange={(e) => setSimForm({ ...simForm, eventDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={handleRunSimOrDispatch}
                disabled={simLoading}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-medium disabled:opacity-50"
              >
                {simLoading
                  ? "Running..."
                  : simMode === "simulate"
                  ? "Run Step 1–4 Simulation"
                  : "Dispatch & Release Set 1 Now"}
              </button>
            </div>

            {simResult && (
              <div className="space-y-3 pt-3 border-t border-slate-100 text-xs">
                <p className="font-semibold text-slate-900">
                  Eligible: {simResult.eligibleCount ?? simResult.matchCount} • Excluded: {simResult.excludedCount}
                </p>
                {Array.isArray(simResult.sets) && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {simResult.sets.map((s: SetGroup) => (
                      <div key={s.setNumber} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                        <p className="font-semibold text-slate-800">Set {s.setNumber}</p>
                        {s.venues.length === 0 ? (
                          <p className="text-slate-400">Empty</p>
                        ) : (
                          s.venues.map((v) => (
                            <div key={v.venueId} className="flex justify-between text-[11px]">
                              <span className="truncate">{v.venueName}</span>
                              <span className="font-semibold">{v.score}</span>
                            </div>
                          ))
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
