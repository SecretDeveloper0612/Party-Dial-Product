"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap,
  Plus,
  RefreshCw,
  X,
  Edit2,
  Trash2,
  Clock,
  IndianRupee,
  Layers,
  ShieldCheck,
  ChevronRight,
  TrendingUp,
  Target,
  Building2,
  Ban,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PARTYDIAL_PLANS, isBelow100PlanString } from "@/lib/plansCatalog";

interface Plan {
  $id: string;
  name: string;
  price: number;
  monthlyRate?: number;
  duration: number; // in days
  billingDuration?: string;
  paxCategory?: "above100" | "below100";
  excludesWeddingLeads?: boolean;
  leadLimit: number;
  features: string[];
  status: "active" | "inactive";
  $createdAt?: string;
}

export default function PlanManagementPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [segmentFilter, setSegmentFilter] = useState<"ALL" | "above100" | "below100">("ALL");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: "Partner Pro Above 100 PAX (Quarterly Plan)",
    price: 23997,
    duration: 90,
    leadLimit: 99999,
    features: [
      "For Resorts, Hotels & Venues Above 100 PAX",
      "All Event Categories Incl. Wedding Leads",
      "Billed ₹23,997 for 3 Months (₹7,999/mo, Incl. GST)",
    ],
    status: "active" as "active" | "inactive",
  });

  const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
  const base = rawBase.replace(/\/+$/, "");
  const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${serverUrl}/plans`, { cache: "no-store" });
      const result = await res.json();
      if (result.status === "success" && Array.isArray(result.data) && result.data.length > 0) {
        setPlans(result.data);
      } else {
        setPlans(
          PARTYDIAL_PLANS.map((p) => ({
            $id: p.id,
            name: p.name,
            price: p.totalPrice,
            monthlyRate: p.monthlyRate,
            duration: p.durationDays,
            billingDuration: p.billingDuration,
            paxCategory: p.paxCategory,
            excludesWeddingLeads: p.excludesWeddingLeads,
            leadLimit: 99999,
            features: p.features,
            status: "active",
          }))
        );
      }
    } catch {
      setPlans(
        PARTYDIAL_PLANS.map((p) => ({
          $id: p.id,
          name: p.name,
          price: p.totalPrice,
          monthlyRate: p.monthlyRate,
          duration: p.durationDays,
          billingDuration: p.billingDuration,
          paxCategory: p.paxCategory,
          excludesWeddingLeads: p.excludesWeddingLeads,
          leadLimit: 99999,
          features: p.features,
          status: "active",
        }))
      );
    } finally {
      setLoading(false);
    }
  }, [serverUrl]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => {
      if (segmentFilter === "ALL") return true;
      const isBelow =
        plan.paxCategory === "below100" ||
        plan.excludesWeddingLeads === true ||
        isBelow100PlanString(plan.name);
      return segmentFilter === "below100" ? isBelow : !isBelow;
    });
  }, [plans, segmentFilter]);

  const handleOpenModal = (plan?: Plan) => {
    if (plan) {
      setEditingPlan(plan);
      setFormData({
        name: plan.name,
        price: plan.price,
        duration: plan.duration,
        leadLimit: plan.leadLimit,
        features: plan.features,
        status: plan.status,
      });
    } else {
      setEditingPlan(null);
      setFormData({
        name: "Partner Pro Above 100 PAX (Quarterly Plan)",
        price: 23997,
        duration: 90,
        leadLimit: 99999,
        features: [
          "For Resorts, Hotels & Venues Above 100 PAX",
          "All Event Categories Incl. Wedding Leads",
          "Billed ₹23,997 for 3 Months (₹7,999/mo, Incl. GST)",
        ],
        status: "active",
      });
    }
    setIsModalOpen(true);
  };

  const applyTemplate = (pax: "above100" | "below100", months: 3 | 6 | 12) => {
    const monthly = pax === "above100" ? 7999 : 4999;
    const total = monthly * months;
    const days = months === 3 ? 90 : months === 6 ? 180 : 365;
    const cycleLabel = months === 3 ? "Quarterly" : months === 6 ? "Half-Yearly" : "Yearly";
    const name =
      pax === "above100"
        ? `Partner Pro Above 100 PAX (${cycleLabel} Plan)`
        : `Cafe & Restaurant Below 100 PAX (${cycleLabel} Plan)`;
    const features =
      pax === "above100"
        ? [
            "For Resorts, Hotels & Venues Above 100 PAX",
            "All Event Categories Incl. Wedding Leads",
            `Billed ₹${total.toLocaleString("en-IN")} for ${months} Months (₹7,999/mo, Incl. GST)`,
          ]
        : [
            "For Cafes & Restaurants Below 100 PAX",
            "Excludes Wedding Category Leads",
            `Billed ₹${total.toLocaleString("en-IN")} for ${months} Months (₹4,999/mo, Incl. GST)`,
          ];
    setFormData((prev) => ({
      ...prev,
      name,
      price: total,
      duration: days,
      leadLimit: 99999,
      features,
    }));
  };

  const handleSavePlan = async () => {
    setIsSaving(true);
    try {
      const endpoint = editingPlan ? `${serverUrl}/plans/${editingPlan.$id}` : `${serverUrl}/plans`;
      const method = editingPlan ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await res.json();

      if (result.status === "success") {
        await fetchPlans();
        setIsModalOpen(false);
      } else {
        alert("Action failed: " + (result.message || "Unknown error"));
      }
    } catch (err) {
      console.error("Save failed", err);
      alert("Network error occurred while synchronizing.");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (plan: Plan) => {
    try {
      const newStatus = plan.status === "active" ? "inactive" : "active";
      const res = await fetch(`${serverUrl}/plans/${plan.$id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const result = await res.json();
      if (result.status === "success") {
        setPlans((prev) => prev.map((p) => (p.$id === plan.$id ? { ...p, status: newStatus } : p)));
      } else {
        alert("Toggle failed: " + (result.message || "Please check server plan sync."));
      }
    } catch (err) {
      console.error("Status toggle failed", err);
      alert("Network error: Could not synchronize status.");
    }
  };

  const deletePlan = async (id: string) => {
    if (confirm("Are you sure you want to permanently delete this plan?")) {
      try {
        const res = await fetch(`${serverUrl}/plans/${id}`, { method: "DELETE" });
        const result = await res.json().catch(() => ({}));
        if (res.ok && result.status === "success") {
          setPlans((prev) => prev.filter((p) => p.$id !== id));
        } else {
          alert(result.message || "Could not delete plan (default platform plans can only be disabled, not permanently deleted).");
        }
      } catch (err) {
        console.error("Delete failed", err);
        alert("Network error while deleting plan.");
      }
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-rose-500 to-purple-600 flex items-center justify-center text-white shadow-xl shadow-rose-500/20">
            <Zap size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-800 m-0 tracking-tight">Subscription Plan Management</h1>
            <p className="text-sm text-slate-500 font-medium mt-1">
              Mapped to current PartyDial pricing: ₹7,999/mo (Above 100 PAX) &amp; ₹4,999/mo (Below 100 PAX • No Wedding Leads) billed 3, 6 &amp; 12 months
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchPlans}
            className="flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 rounded-2xl text-slate-600 hover:text-rose-600 hover:border-rose-200 transition-all shadow-sm font-bold text-sm"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl hover:bg-[#e11d48] transition-all shadow-xl shadow-slate-900/10 font-bold text-sm"
          >
            <Plus size={18} />
            Create New Plan
          </button>
        </div>
      </div>

      {/* Segment Filter Bar */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200/80 shadow-sm inline-flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSegmentFilter("ALL")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold transition-all",
            segmentFilter === "ALL" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50"
          )}
        >
          All Active Plans ({plans.length})
        </button>
        <button
          type="button"
          onClick={() => setSegmentFilter("above100")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5",
            segmentFilter === "above100"
              ? "bg-purple-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-50"
          )}
        >
          <Building2 size={13} />
          <span>Above 100 PAX • ₹7,999/mo</span>
        </button>
        <button
          type="button"
          onClick={() => setSegmentFilter("below100")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5",
            segmentFilter === "below100"
              ? "bg-[#e11d48] text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-50"
          )}
        >
          <Ban size={13} />
          <span>Below 100 PAX • ₹4,999/mo (No Wedding Leads)</span>
        </button>
      </div>

      {/* Grid of Plans */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {loading ? null : filteredPlans.length === 0 ? (
          <div className="col-span-full py-20 text-center bg-white rounded-[32px] border border-dashed border-slate-200">
            <Layers className="mx-auto text-slate-300 mb-4" size={56} />
            <h2 className="text-xl font-black text-slate-800 mb-2">No Plans Configured</h2>
            <p className="text-sm text-slate-400 font-medium mb-8">Start by creating a subscription package</p>
            <button
              onClick={() => handleOpenModal()}
              className="px-8 py-3.5 bg-slate-900 text-white rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-[#e11d48] transition-all"
            >
              Create Plan
            </button>
          </div>
        ) : (
          filteredPlans.map((plan) => {
            const isBelow100 =
              plan.paxCategory === "below100" ||
              plan.excludesWeddingLeads === true ||
              isBelow100PlanString(plan.name);
            const months = plan.duration >= 360 ? 12 : plan.duration >= 170 ? 6 : 3;
            const inferredMonthly = plan.monthlyRate || Math.round(plan.price / months);

            return (
              <motion.div
                key={plan.$id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "bg-white rounded-[28px] p-7 border hover:shadow-xl transition-all duration-300 group relative overflow-hidden flex flex-col",
                  plan.status === "inactive" ? "opacity-60 border-slate-200" : "border-slate-200/80 shadow-sm"
                )}
              >
                <div className="flex justify-between items-start gap-2 mb-5">
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border",
                        isBelow100
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-purple-50 text-purple-700 border-purple-200"
                      )}
                    >
                      {isBelow100 ? "Below 100 PAX" : "Above 100 PAX"}
                    </span>
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border inline-flex items-center gap-1",
                        isBelow100
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      )}
                    >
                      {isBelow100 ? (
                        <>
                          <Ban size={10} /> No Wedding Leads
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={10} /> Incl. Wedding Leads
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleOpenModal(plan)}
                      className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-all"
                      title="Edit Plan"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => deletePlan(plan.$id)}
                      className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-all"
                      title="Delete Plan"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="text-lg font-black text-slate-900 tracking-tight m-0">{plan.name}</h3>
                  <div className="flex items-baseline gap-2 mt-3">
                    <span className="text-3xl font-black text-slate-900 tracking-tight">
                      ₹{Number(plan.price || 0).toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs font-bold text-slate-400">
                      / {months} Months ({plan.duration} Days)
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#e11d48] mt-1">
                    Effective Rate: ₹{inferredMonthly.toLocaleString("en-IN")} / month
                  </p>
                </div>

                <div className="space-y-4 mb-6 flex-1">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-0.5">Lead Access</p>
                      <p className="text-xs font-black text-slate-800">
                        {plan.leadLimit >= 9999 ? "Unlimited Leads" : `${plan.leadLimit} Leads`}
                      </p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-0.5">Billing Cycle</p>
                      <p className="text-xs font-black text-slate-800">{months} Months ({plan.duration}d)</p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    {plan.features.map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#e11d48] mt-1.5 shrink-0" />
                        <span className="text-xs font-medium text-slate-600">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => toggleStatus(plan)}
                    className={cn(
                      "flex-1 py-3 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all",
                      plan.status === "active"
                        ? "bg-slate-900 text-white hover:bg-rose-600"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    )}
                  >
                    {plan.status === "active" ? "Active • Click to Hide" : "Inactive • Click to Activate"}
                  </button>
                  <button
                    onClick={() => handleOpenModal(plan)}
                    className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900"
                    title="Configure"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: "Active Plans", val: plans.filter((p) => p.status === "active").length, icon: <Zap size={20} />, col: "text-rose-600 bg-rose-50" },
          { label: "Above 100 PAX SKUs", val: plans.filter((p) => !isBelow100PlanString(p.name)).length, icon: <Building2 size={20} />, col: "text-purple-600 bg-purple-50" },
          { label: "Below 100 PAX SKUs", val: plans.filter((p) => isBelow100PlanString(p.name)).length, icon: <ShieldCheck size={20} />, col: "text-emerald-600 bg-emerald-50" },
          { label: "Billing Cycles", val: "3 / 6 / 12 Mo", icon: <TrendingUp size={20} />, col: "text-blue-600 bg-blue-50" },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-sm flex items-center gap-4">
            <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center", stat.col)}>{stat.icon}</div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">{stat.label}</p>
              <h4 className="text-lg font-black text-slate-800 m-0">{stat.val}</h4>
            </div>
          </div>
        ))}
      </div>

      {/* Plan Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 16 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
            >
              <div className="p-8 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-rose-50 text-[#e11d48] flex items-center justify-center">
                      <Zap size={22} />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-slate-900 m-0">
                        {editingPlan ? "Edit Plan Mapping" : "Create Plan Mapping"}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Use quick templates or customize pricing &amp; duration
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Quick Pricing Templates */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Quick PartyDial Rate Templates
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button type="button" onClick={() => applyTemplate("above100", 3)} className="px-3 py-2 rounded-xl border border-purple-200 bg-purple-50/70 text-[11px] font-bold text-purple-800 hover:bg-purple-100 text-left">
                      Above 100 • 3 Mo (₹23,997)
                    </button>
                    <button type="button" onClick={() => applyTemplate("above100", 6)} className="px-3 py-2 rounded-xl border border-purple-200 bg-purple-50/70 text-[11px] font-bold text-purple-800 hover:bg-purple-100 text-left">
                      Above 100 • 6 Mo (₹47,994)
                    </button>
                    <button type="button" onClick={() => applyTemplate("above100", 12)} className="px-3 py-2 rounded-xl border border-purple-200 bg-purple-50/70 text-[11px] font-bold text-purple-800 hover:bg-purple-100 text-left">
                      Above 100 • 12 Mo (₹95,988)
                    </button>
                    <button type="button" onClick={() => applyTemplate("below100", 3)} className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/70 text-[11px] font-bold text-rose-800 hover:bg-rose-100 text-left">
                      Below 100 • 3 Mo (₹14,997)
                    </button>
                    <button type="button" onClick={() => applyTemplate("below100", 6)} className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/70 text-[11px] font-bold text-rose-800 hover:bg-rose-100 text-left">
                      Below 100 • 6 Mo (₹29,994)
                    </button>
                    <button type="button" onClick={() => applyTemplate("below100", 12)} className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/70 text-[11px] font-bold text-rose-800 hover:bg-rose-100 text-left">
                      Below 100 • 12 Mo (₹59,988)
                    </button>
                  </div>
                </div>

                {/* Name & Price */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Plan Name</label>
                    <input
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:bg-white focus:border-[#e11d48]"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Billed Amount (₹)</label>
                    <div className="relative">
                      <IndianRupee size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="number"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-3 text-sm font-bold outline-none focus:bg-white focus:border-[#e11d48]"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: parseInt(e.target.value, 10) || 0 })}
                      />
                    </div>
                  </div>
                </div>

                {/* Duration & Lead Limit */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Duration (Days: 90 / 180 / 365)</label>
                    <div className="relative">
                      <Clock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="number"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-3 text-sm font-bold outline-none focus:bg-white focus:border-[#e11d48]"
                        value={formData.duration}
                        onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value, 10) || 0 })}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Lead Access Limit</label>
                    <div className="relative">
                      <Target size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="number"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-3 text-sm font-bold outline-none focus:bg-white focus:border-[#e11d48]"
                        value={formData.leadLimit}
                        onChange={(e) => setFormData({ ...formData, leadLimit: parseInt(e.target.value, 10) || 0 })}
                      />
                    </div>
                  </div>
                </div>

                {/* Status Toggle */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Visibility</label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, status: "active" })}
                      className={cn(
                        "flex-1 py-3 rounded-xl text-xs font-bold border transition-all",
                        formData.status === "active"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-500"
                          : "bg-slate-50 text-slate-400 border-slate-200"
                      )}
                    >
                      Active &amp; Live
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, status: "inactive" })}
                      className={cn(
                        "flex-1 py-3 rounded-xl text-xs font-bold border transition-all",
                        formData.status === "inactive"
                          ? "bg-rose-50 text-rose-700 border-rose-500"
                          : "bg-slate-50 text-slate-400 border-slate-200"
                      )}
                    >
                      Hidden / Draft
                    </button>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-3.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePlan}
                    disabled={isSaving || !formData.name}
                    className="flex-[2] py-3.5 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase tracking-wider hover:bg-[#e11d48] transition-all disabled:opacity-50"
                  >
                    {isSaving ? "Synchronizing..." : editingPlan ? "Save Plan Changes" : "Deploy Plan"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

