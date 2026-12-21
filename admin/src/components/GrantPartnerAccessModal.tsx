"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  KeyRound,
  Mail,
  User,
  Lock,
  Eye,
  EyeOff,
  RefreshCw,
  Crown,
  X,
  CheckCircle2,
  Send,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PARTYDIAL_PLANS } from "@/lib/plansCatalog";

export interface PartnerAccessVenueTarget {
  id: string;
  name: string;
  city?: string;
  capacity?: number;
  ownerEmail?: string;
  ownerName?: string;
  stage?: "partydial" | "own" | "paid";
  currentPlanName?: string;
}

interface GrantPartnerAccessModalProps {
  venue: PartnerAccessVenueTarget | null;
  onClose: () => void;
  onSuccess: (updatedVenue: any, message: string) => void;
}

function generateStrongPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let out = "PD@";
  for (let i = 0; i < 7; i += 1) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export default function GrantPartnerAccessModal({
  venue,
  onClose,
  onSuccess,
}: GrantPartnerAccessModalProps) {
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(true);
  const [makePaidPartner, setMakePaidPartner] = useState(false);
  const [selectedPlanName, setSelectedPlanName] = useState(PARTYDIAL_PLANS[0].name);
  const [days, setDays] = useState(String(PARTYDIAL_PLANS[0].durationDays));
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [sendEmail, setSendEmail] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!venue) return;
    const isAdminPlaceholderEmail =
      !venue.ownerEmail ||
      venue.ownerEmail === "—" ||
      venue.ownerEmail.toLowerCase() === "admin@partydial.com";
    const isAdminPlaceholderName =
      !venue.ownerName ||
      venue.ownerName === "—" ||
      venue.ownerName.toLowerCase() === "partydial admin";

    setOwnerName(isAdminPlaceholderName ? venue.name : venue.ownerName || "");
    setEmail(isAdminPlaceholderEmail ? "" : venue.ownerEmail || "");
    setPassword(generateStrongPassword());
    setMakePaidPartner(venue.stage === "paid");

    const matchedExisting = venue.currentPlanName
      ? PARTYDIAL_PLANS.find((p) => p.name.toLowerCase() === venue.currentPlanName!.toLowerCase())
      : undefined;
    const defaultPlan =
      matchedExisting ||
      (venue.capacity && venue.capacity > 0 && venue.capacity < 100
        ? PARTYDIAL_PLANS.find((p) => p.paxCategory === "below100" && p.billingDuration === "quarterly") ||
          PARTYDIAL_PLANS[3]
        : PARTYDIAL_PLANS[0]);
    setSelectedPlanName(defaultPlan.name);
    setDays(String(defaultPlan.durationDays));
    setSendEmail(true);
    setError("");
  }, [venue]);

  if (!venue) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter a valid partner email ID.");
      return;
    }
    if (password.trim().length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
      const base = rawBase.replace(/\/+$/, "");
      const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

      const res = await fetch(`${serverUrl}/venues/${encodeURIComponent(venue.id)}/grant-partner-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerName: ownerName.trim(),
          email: cleanEmail,
          password: password.trim(),
          grantSubscription: makePaidPartner,
          planName: makePaidPartner ? selectedPlanName : "",
          days: parseInt(days, 10) || 90,
          startDate,
          sendEmail,
        }),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok || result.status !== "success") {
        setError(result.message || "Could not assign partner access.");
        return;
      }

      const summary = result.emailSent
        ? `Access assigned & credentials emailed to ${cleanEmail}`
        : result.emailError
          ? `Access assigned for ${cleanEmail} (Email failed: ${result.emailError})`
          : `Access assigned for ${cleanEmail}`;
      onSuccess(result.data, summary);
      onClose();
    } catch {
      setError("Network error while creating partner credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[170] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !submitting && onClose()}
          className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="relative w-full max-w-xl bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto space-y-5"
        >
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <KeyRound size={21} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 m-0">
                  {venue.stage && venue.stage !== "partydial" ? "Update Partner Access & Plan" : "Give Partner Login Access"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {venue.name}
                  {venue.city ? ` • ${venue.city}` : ""}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  Partner / Owner Name
                </label>
                <div className="relative">
                  <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  Partner Login Email ID *
                </label>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="partner@venue.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-medium text-slate-600">
                  Partner Login Password (min 8 chars) *
                </label>
                <button
                  type="button"
                  onClick={() => setPassword(generateStrongPassword())}
                  className="text-[11px] font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
                >
                  <Wand2 size={12} />
                  <span>Auto-Generate</span>
                </button>
              </div>
              <div className="relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono outline-none focus:border-indigo-500 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Optional: Also upgrade to Paid Partner right now */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Crown size={16} className="text-emerald-600 shrink-0" />
                  <div>
                    <span className="text-xs font-semibold text-slate-800 block">
                      Also Activate Paid Partner Plan Now
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Leave unchecked to give standard Owner access (Listed by Own)
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={makePaidPartner}
                  onChange={(e) => setMakePaidPartner(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
              </label>

              {makePaidPartner && (
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PARTYDIAL_PLANS.map((plan) => {
                      const active = selectedPlanName === plan.name;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() => {
                            setSelectedPlanName(plan.name);
                            setDays(String(plan.durationDays));
                          }}
                          className={cn(
                            "p-2.5 rounded-xl border text-left transition-all",
                            active
                              ? "bg-slate-900 text-white border-slate-900"
                              : "bg-white border-slate-200 hover:border-slate-300 text-slate-800"
                          )}
                        >
                          <div className="text-xs font-medium">{plan.shortLabel}</div>
                          <div className={cn("text-[10px]", active ? "text-slate-300" : "text-slate-500")}>
                            ₹{plan.totalPrice.toLocaleString("en-IN")} (₹{plan.monthlyRate.toLocaleString("en-IN")}/mo)
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[10px] font-medium text-slate-500 block mb-1">Days</label>
                      <input
                        type="number"
                        min={1}
                        value={days}
                        onChange={(e) => setDays(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-medium text-slate-500 block mb-1">Start Date</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="w-4 h-4 accent-[#e11d48]"
              />
              <span>Automatically email Partner Login ID &amp; Password to this email</span>
            </label>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-[2] py-3 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white text-xs font-medium inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Creating Access &amp; Sending Email...</span>
                  </>
                ) : (
                  <>
                    {sendEmail ? <Send size={14} /> : <CheckCircle2 size={14} />}
                    <span>
                      {venue.stage && venue.stage !== "partydial"
                        ? (sendEmail ? "Update Access & Send Email" : "Update Partner Access")
                        : (sendEmail ? "Assign Partner Access & Send Email" : "Assign Partner Access")}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
