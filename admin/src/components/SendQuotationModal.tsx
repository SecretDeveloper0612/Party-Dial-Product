"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Check,
  CheckCircle2,
  Users,
  Plus,
  IndianRupee,
  ShieldCheck,
  Zap,
  Target,
  Send,
  ArrowRight,
  MapPin,
  Search,
  ChevronRight,
  Home,
  Pencil
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";

interface SendQuotationModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityName: string;
  entityId: string;
  onSuccess?: () => void;
}

let cachedVenues: any[] | null = null;

const basePlans = [
  {
    id: "above100",
    title: "Partner Pro Above 100 PAX",
    subtitle: "Resorts, Hotels & Banquets",
    leadRule: "Includes Wedding Leads",
    name: "Partner Pro Above 100 PAX (Resorts, Hotels & Banquets — Incl. Wedding Leads)",
    pax: 9999,
    monthlyRate: 7999,
    price: { quarterly: 23997, halfYearly: 47994, annually: 95988 }
  },
  {
    id: "below100",
    title: "Cafe & Restaurant Below 100 PAX",
    subtitle: "Cafes, Lounges & Small Venues",
    leadRule: "Excludes Wedding Leads",
    name: "Cafe & Restaurant Below 100 PAX (Excludes Wedding Category Leads)",
    pax: 100,
    monthlyRate: 4999,
    price: { quarterly: 14997, halfYearly: 29994, annually: 59988 }
  }
];

export default function SendQuotationModal({
  isOpen,
  onClose,
  entityName,
  entityId,
  onSuccess
}: SendQuotationModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<string>("above100");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [discountType, setDiscountType] = useState<"percent" | "value">("percent");
  const [billingDuration, setBillingDuration] = useState<"quarterly" | "halfYearly" | "annually">("quarterly");
  const [isSuccess, setIsSuccess] = useState(false);
  const [step, setStep] = useState(0);
  const [selectedAccount, setSelectedAccount] = useState<string>("");
  const [emailTo, setEmailTo] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualData, setManualData] = useState({
    name: "",
    city: "",
    email: "",
    ownerName: "",
    phone: "",
    address: "",
    pincode: "",
    state: ""
  });
  const [venueSearch, setVenueSearch] = useState("");
  const [inlineEditing, setInlineEditing] = useState(false);
  const [venueDetails, setVenueDetails] = useState<any>(null);
  const [accounts, setAccounts] = useState<any[]>(cachedVenues || []);

  useEffect(() => {
    if (isOpen) {
      setStep(entityId === "QUICK-QUOTE" ? 0 : 1);
      setIsSuccess(false);
      setManualMode(false);
      setInlineEditing(false);
      setManualData({
        name: "",
        city: "",
        email: "",
        ownerName: "",
        phone: "",
        address: "",
        pincode: "",
        state: ""
      });
      setGstNumber("");
      setVenueSearch("");
      setDiscountValue(0);
      setBillingDuration("quarterly");
    }
  }, [isOpen, entityId]);

  useEffect(() => {
    const fetchVenues = async () => {
      if (cachedVenues) return;
      try {
        const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://party-dial-product-server.onrender.com/api";
        const base = rawBase.replace(/\/+$/, "");
        const serverUrl = base.endsWith("/api") ? base : `${base}/api`;
        const res = await fetch(`${serverUrl}/venues`);
        const result = await res.json();
        if (result.status === "success") {
          cachedVenues = result.data;
          setAccounts(result.data);
        }
      } catch (err) {
        console.error("Failed to fetch venues for quotation:", err);
      }
    };
    if (isOpen) fetchVenues();
  }, [isOpen]);

  useEffect(() => {
    const targetId = selectedAccount || (entityId !== "QUICK-QUOTE" ? entityId : "");
    if (!targetId) return;
    const acc = accounts.find((a) => a.$id === targetId);
    if (acc) {
      setVenueDetails(acc);
      setEmailTo(acc.contactEmail || acc.ownerEmail || acc.email || "");
      const cap = Number(acc.capacity || 0);
      if (cap > 0 && cap <= 100) {
        setSelectedPlan("below100");
      } else {
        setSelectedPlan("above100");
      }
    }
  }, [selectedAccount, accounts, entityId]);

  const resolvedAddress = useMemo(() => {
    if (manualMode || inlineEditing) return manualData.address || "";
    if (!venueDetails) return "";
    let parsedAddr = "";
    try {
      if (venueDetails.billingDetails) {
        const bd =
          typeof venueDetails.billingDetails === "string"
            ? JSON.parse(venueDetails.billingDetails)
            : venueDetails.billingDetails;
        parsedAddr = bd?.address || "";
      }
    } catch {
      // ignore parse errors
    }
    return parsedAddr || venueDetails.landmark || venueDetails.address || "";
  }, [manualMode, inlineEditing, manualData.address, venueDetails]);

  const activePlan = useMemo(
    () => basePlans.find((p) => p.id === selectedPlan) || basePlans[0],
    [selectedPlan]
  );

  const currentEntityName = useMemo(
    () =>
      manualMode
        ? manualData.name.trim() || "Manual Partner"
        : venueDetails?.venueName || entityName,
    [manualMode, manualData.name, venueDetails, entityName]
  );

  const currentEntityId = useMemo(
    () => (manualMode ? "MANUAL" : venueDetails?.$id || entityId),
    [manualMode, venueDetails, entityId]
  );

  const baseValue = useMemo(
    () => activePlan.price[billingDuration] || 0,
    [activePlan, billingDuration]
  );

  const discountAmount = useMemo(
    () =>
      Math.round(
        discountType === "percent"
          ? (baseValue * discountValue) / 100
          : discountValue
      ),
    [discountType, baseValue, discountValue]
  );

  const grandTotal = useMemo(
    () => Math.max(0, Math.round(baseValue - discountAmount)),
    [baseValue, discountAmount]
  );

  const handleEditPartner = () => {
    if (!manualMode && !inlineEditing) {
      const current = venueDetails || {};
      setManualData({
        name: current.venueName || current.name || "",
        city: current.city || "",
        state: current.state || "",
        email: current.contactEmail || current.ownerEmail || current.email || "",
        ownerName: current.ownerName || "",
        phone: current.contactNumber || current.phoneNumber || current.phone || "",
        address: resolvedAddress,
        pincode: current.pincode || ""
      });
    }
    setInlineEditing(true);
  };

  const partnerPortalUrl = process.env.NEXT_PUBLIC_VENDOR_URL || "https://partner.partydial.com";

  const checkoutLink = useMemo(() => {
    const compositePlan = `${selectedPlan}_${billingDuration}`;
    let link = `${partnerPortalUrl}/checkout?venueId=${currentEntityId}&plan=${compositePlan}&planId=${selectedPlan}&billingDuration=${billingDuration}`;
    if (discountValue > 0) link += `&discount=${discountValue}&discountType=${discountType}`;
    if (gstNumber) link += `&gst=${gstNumber}`;

    if (manualMode || inlineEditing) {
      const pData = {
        name: manualData.name,
        owner: manualData.ownerName,
        phone: manualData.phone,
        email: manualData.email,
        address: manualData.address,
        city: manualData.city,
        state: manualData.state,
        pincode: manualData.pincode
      };
      const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(pData))));
      link += `&partnerDetails=${encoded}`;
    }

    link += "&directPay=true";
    return link;
  }, [
    partnerPortalUrl,
    currentEntityId,
    selectedPlan,
    billingDuration,
    discountType,
    discountValue,
    gstNumber,
    manualMode,
    inlineEditing,
    manualData
  ]);

  const filteredAccounts = useMemo(() => {
    return accounts
      .filter(
        (acc) =>
          !venueSearch ||
          (acc.venueName || acc.name || "").toLowerCase().includes(venueSearch.toLowerCase()) ||
          (acc.city || "").toLowerCase().includes(venueSearch.toLowerCase())
      )
      .slice(0, 50);
  }, [accounts, venueSearch]);

  const durationLabelMap: Record<"quarterly" | "halfYearly" | "annually", string> = {
    quarterly: "Quarterly (3 Mo)",
    halfYearly: "Half-Yearly (6 Mo)",
    annually: "Yearly (12 Mo)"
  };

  const handleGenerateQuotation = () => {
    if (!selectedPlan) return;
    setIsSuccess(true);
  };

  const handleSendEmail = async () => {
    if (!emailTo) return alert("Please enter a valid email address.");
    setEmailLoading(true);
    try {
      const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://party-dial-product-server.onrender.com/api";
      const base = rawBase.replace(/\/+$/, "");
      const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

      const activeData = manualMode || inlineEditing ? manualData : venueDetails || {};
      const res = await fetch(`${serverUrl}/quotations/send-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailTo,
          venueId: currentEntityId,
          venueName: currentEntityName,
          ownerName: activeData.ownerName || "",
          city: activeData.city || "",
          planName: activePlan.name,
          billingDuration,
          baseAmount: baseValue,
          addons: [],
          discountAmount,
          amount: grandTotal,
          gstNumber,
          checkoutLink
        })
      });
      const result = await res.json();
      if (result.status === "success") {
        alert("Proposal email delivered to " + emailTo);
        onSuccess?.();
      } else {
        alert(result.message || "Email delivery failed.");
      }
    } catch (e: any) {
      console.error("Email send technical error:", e);
      alert("Error: " + (e.message || "Could not send email."));
    } finally {
      setEmailLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedPlan("above100");
    setDiscountValue(0);
    setBillingDuration("quarterly");
    setIsSuccess(false);
    setStep(entityId === "QUICK-QUOTE" ? 0 : 1);
    setSelectedAccount("");
    setManualMode(false);
    setInlineEditing(false);
    setManualData({
      name: "",
      city: "",
      email: "",
      ownerName: "",
      phone: "",
      address: "",
      pincode: "",
      state: ""
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div key="quotation-hub" className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className={cn(
              "relative bg-white rounded-2xl shadow-xl border border-slate-200/80 overflow-hidden flex flex-col max-h-[90vh] transition-all",
              step === 0 ? "max-w-lg w-full" : "max-w-4xl w-full"
            )}
          >
            {step === 0 ? (
              <div className="p-6 sm:p-7 space-y-6 bg-white overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">Select Venue Partner</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Choose an existing venue or enter a new prospect</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-700"
                  >
                    <X size={18} />
                  </button>
                </div>

                {!manualMode ? (
                  <div className="space-y-4">
                    <div className="relative">
                      <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search by venue name or city..."
                        value={venueSearch}
                        onChange={(e) => setVenueSearch(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:bg-white focus:border-purple-400 transition-all"
                      />
                    </div>

                    <div className="max-h-[280px] overflow-y-auto custom-scrollbar space-y-2 pr-1">
                      {filteredAccounts.length === 0 ? (
                        <div className="py-10 text-center text-xs text-slate-400">
                          No venues match your search
                        </div>
                      ) : (
                        filteredAccounts.map((acc) => (
                          <button
                            key={acc.$id}
                            type="button"
                            onClick={() => {
                              setSelectedAccount(acc.$id);
                              setStep(1);
                            }}
                            className="w-full p-3.5 rounded-xl border border-slate-200/80 hover:border-purple-300 hover:bg-purple-50/40 transition-all text-left flex items-center justify-between group bg-white cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-purple-100 group-hover:text-purple-600 transition-colors shrink-0">
                                <Home size={16} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-900 truncate">
                                  {acc.venueName || acc.name}
                                </p>
                                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                                  <MapPin size={11} className="text-slate-400 shrink-0" />
                                  {acc.city || "Unknown"}{acc.pincode ? ` • ${acc.pincode}` : ""}
                                </p>
                              </div>
                            </div>
                            <ChevronRight
                              size={16}
                              className="text-slate-300 group-hover:text-purple-600 shrink-0"
                            />
                          </button>
                        ))
                      )}
                    </div>

                    <div className="flex items-center gap-3 py-1">
                      <div className="flex-1 h-px bg-slate-100" />
                      <span className="text-xs text-slate-400">or</span>
                      <div className="flex-1 h-px bg-slate-100" />
                    </div>

                    <button
                      type="button"
                      onClick={() => setManualMode(true)}
                      className="w-full py-3 bg-slate-900 text-white rounded-xl text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      New Prospect (Manual Entry)
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600">Venue Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. Grand Empire Hall"
                        value={manualData.name}
                        onChange={(e) => setManualData({ ...manualData, name: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-purple-400"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">City *</label>
                        <input
                          type="text"
                          placeholder="e.g. Haldwani"
                          value={manualData.city}
                          onChange={(e) => setManualData({ ...manualData, city: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-purple-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">State</label>
                        <input
                          type="text"
                          placeholder="e.g. Uttarakhand"
                          value={manualData.state}
                          onChange={(e) => setManualData({ ...manualData, state: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-purple-400"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">Email</label>
                        <input
                          type="email"
                          placeholder="contact@venue.com"
                          value={manualData.email}
                          onChange={(e) => {
                            setManualData({ ...manualData, email: e.target.value });
                            setEmailTo(e.target.value);
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-purple-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">Owner Name</label>
                        <input
                          type="text"
                          placeholder="Owner Name"
                          value={manualData.ownerName}
                          onChange={(e) => setManualData({ ...manualData, ownerName: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-purple-400"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">Contact Phone</label>
                        <input
                          type="text"
                          placeholder="Phone Number"
                          value={manualData.phone}
                          onChange={(e) => setManualData({ ...manualData, phone: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-purple-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">Pincode</label>
                        <input
                          type="text"
                          placeholder="Pincode"
                          value={manualData.pincode}
                          onChange={(e) => setManualData({ ...manualData, pincode: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-purple-400"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600">Billing Address</label>
                      <textarea
                        placeholder="Enter street address..."
                        value={manualData.address}
                        onChange={(e) => setManualData({ ...manualData, address: e.target.value })}
                        rows={2}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-purple-400 resize-none"
                      />
                    </div>

                    <div className="pt-2 flex gap-3">
                      <button
                        type="button"
                        onClick={() => setManualMode(false)}
                        className="flex-1 py-2.5 bg-slate-100 text-slate-600 rounded-xl text-xs font-medium hover:bg-slate-200 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={!manualData.name || !manualData.city}
                        onClick={() => setStep(1)}
                        className="flex-[2] py-2.5 grad-purple text-white rounded-xl text-xs font-medium hover:opacity-95 disabled:opacity-50 transition-all"
                      >
                        Continue Configuration
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Modal Top Bar (not overlapping scroll area) */}
                <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between bg-white shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white shrink-0">
                      <IndianRupee size={18} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-slate-900 leading-tight">Quotation Generator</h2>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{currentEntityName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!isSuccess && step === 1 && (
                      <button
                        type="button"
                        onClick={() => setStep(0)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors"
                      >
                        Change Partner
                      </button>
                    )}
                    {!isSuccess && step === 2 && (
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors"
                      >
                        Back to Details
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleClose}
                      className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-700"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                {/* Modal Body */}
                <div className="flex-1 overflow-y-auto p-6 sm:p-7 custom-scrollbar bg-slate-50/40">
                  {isSuccess ? (
                    <div className="py-8 text-center flex flex-col items-center gap-5 max-w-md mx-auto">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                        <CheckCircle2 size={28} />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-slate-900">Proposal Ready</h3>
                        <p className="text-xs text-slate-500 mt-1">
                          {activePlan.title} • {durationLabelMap[billingDuration]} • Total: ₹{grandTotal.toLocaleString("en-IN")}
                        </p>
                      </div>

                      <div className="w-full p-4 bg-white border border-slate-200/80 rounded-2xl flex flex-col gap-2">
                        <p className="text-xs font-medium text-slate-600 text-left">Share One-Click Payment Link</p>
                        <div className="flex gap-2">
                          <input
                            readOnly
                            value={checkoutLink}
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-600 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(checkoutLink);
                              alert("Link copied to clipboard!");
                            }}
                            className="px-3.5 py-2 bg-purple-50 text-purple-700 border border-purple-100 rounded-xl text-xs font-medium hover:bg-purple-100 transition-colors"
                          >
                            Copy
                          </button>
                          <button
                            type="button"
                            onClick={() => window.open(checkoutLink, "_blank")}
                            className="px-3.5 py-2 bg-slate-900 text-white rounded-xl text-xs font-medium hover:bg-slate-800 transition-colors"
                          >
                            Open
                          </button>
                        </div>
                      </div>

                      <div className="w-full p-5 bg-slate-900 rounded-2xl border border-slate-800 shadow-lg flex flex-col gap-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center">
                            <Send size={14} />
                          </div>
                          <p className="text-xs font-medium text-slate-200">Send Proposal Email</p>
                        </div>
                        <div className="space-y-3">
                          <input
                            placeholder="partner@email.com"
                            value={emailTo}
                            onChange={(e) => setEmailTo(e.target.value)}
                            className="w-full bg-slate-800/70 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-purple-400 transition-all"
                          />
                          <button
                            type="button"
                            onClick={handleSendEmail}
                            disabled={emailLoading || !emailTo}
                            className="w-full py-3 bg-white text-slate-900 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                          >
                            <Zap size={14} />
                            {emailLoading ? "Sending Proposal..." : "Deliver Proposal Email"}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsSuccess(false)}
                          className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
                        >
                          Edit Pricing
                        </button>
                        <span className="text-slate-300">&bull;</span>
                        <button
                          type="button"
                          onClick={resetForm}
                          className="text-xs font-medium text-purple-600 hover:text-purple-700 transition-colors"
                        >
                          Create Another Quotation
                        </button>
                      </div>
                    </div>
                  ) : step === 1 ? (
                    <div className="max-w-2xl mx-auto w-full space-y-5">
                      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-5">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                              <Users size={18} />
                            </div>
                            <div>
                              <h3 className="text-sm font-semibold text-slate-900">Review Partner Details</h3>
                              <p className="text-xs text-slate-500">Auto-populated from the venue profile</p>
                            </div>
                          </div>
                          {!inlineEditing && (
                            <button
                              type="button"
                              onClick={handleEditPartner}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                            >
                              <Pencil size={12} /> Edit Details
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/60">
                            <label className="text-xs font-medium text-slate-500 block mb-1">Owner Name</label>
                            {inlineEditing ? (
                              <input
                                type="text"
                                value={manualData.ownerName}
                                onChange={(e) => setManualData({ ...manualData, ownerName: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-purple-400"
                              />
                            ) : (
                              <div className="text-sm font-medium text-slate-900">
                                {manualMode ? manualData.ownerName || "—" : venueDetails?.ownerName || "—"}
                              </div>
                            )}
                          </div>

                          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/60">
                            <label className="text-xs font-medium text-slate-500 block mb-1">Venue Name</label>
                            {inlineEditing ? (
                              <input
                                type="text"
                                value={manualData.name}
                                onChange={(e) => setManualData({ ...manualData, name: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-purple-400"
                              />
                            ) : (
                              <div className="text-sm font-medium text-slate-900">{currentEntityName}</div>
                            )}
                          </div>

                          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/60">
                            <label className="text-xs font-medium text-slate-500 block mb-1">Contact Number</label>
                            {inlineEditing ? (
                              <input
                                type="text"
                                value={manualData.phone}
                                onChange={(e) => setManualData({ ...manualData, phone: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-purple-400"
                              />
                            ) : (
                              <div className="text-sm font-medium text-slate-900">
                                {manualMode ? manualData.phone || "—" : venueDetails?.contactNumber || "—"}
                              </div>
                            )}
                          </div>

                          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/60">
                            <label className="text-xs font-medium text-slate-500 block mb-1">Email Address</label>
                            {inlineEditing ? (
                              <input
                                type="email"
                                value={manualData.email}
                                onChange={(e) => {
                                  setManualData({ ...manualData, email: e.target.value });
                                  setEmailTo(e.target.value);
                                }}
                                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-purple-400"
                              />
                            ) : (
                              <div className="text-sm font-medium text-slate-900 truncate">{emailTo || "—"}</div>
                            )}
                          </div>

                          <div className="sm:col-span-2 p-4 rounded-xl bg-slate-50/80 border border-slate-200/60 space-y-3">
                            <div className="flex items-center gap-1.5">
                              <MapPin size={13} className="text-purple-500" />
                              <span className="text-xs font-medium text-slate-600">Billing Location</span>
                            </div>

                            {inlineEditing ? (
                              <div className="space-y-3">
                                <textarea
                                  rows={2}
                                  value={manualData.address}
                                  onChange={(e) => setManualData({ ...manualData, address: e.target.value })}
                                  placeholder="Street address..."
                                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none focus:border-purple-400 resize-none"
                                />
                                <div className="grid grid-cols-3 gap-2.5">
                                  <input
                                    type="text"
                                    placeholder="City"
                                    value={manualData.city}
                                    onChange={(e) => setManualData({ ...manualData, city: e.target.value })}
                                    className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-purple-400"
                                  />
                                  <input
                                    type="text"
                                    placeholder="State"
                                    value={manualData.state}
                                    onChange={(e) => setManualData({ ...manualData, state: e.target.value })}
                                    className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-purple-400"
                                  />
                                  <input
                                    type="text"
                                    placeholder="Pincode"
                                    value={manualData.pincode}
                                    onChange={(e) => setManualData({ ...manualData, pincode: e.target.value })}
                                    className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-purple-400"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInlineEditing(false);
                                    setManualMode(true);
                                  }}
                                  className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition-colors"
                                >
                                  Apply Edited Details
                                </button>
                              </div>
                            ) : (
                              <>
                                <p className="text-sm text-slate-700">
                                  {resolvedAddress || "No street address recorded"}
                                </p>
                                <div className="flex flex-wrap gap-4 text-xs text-slate-500 pt-1">
                                  <span>
                                    City / State:{" "}
                                    <strong className="font-medium text-slate-800">
                                      {manualMode
                                        ? `${manualData.city || "—"}, ${manualData.state || "—"}`
                                        : `${venueDetails?.city || "—"}, ${venueDetails?.state || "—"}`}
                                    </strong>
                                  </span>
                                  <span>
                                    Pincode:{" "}
                                    <strong className="font-medium text-slate-800">
                                      {manualMode ? manualData.pincode || "—" : venueDetails?.pincode || "—"}
                                    </strong>
                                  </span>
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="pt-2 space-y-1.5">
                          <label className="text-xs font-medium text-slate-600 block">
                            Partner GST Number (Optional)
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. 05AABCU9603R1ZM"
                            value={gstNumber}
                            onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:bg-white focus:border-purple-400"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="w-full py-3.5 grad-brand text-white rounded-xl text-sm font-medium shadow-sm hover:opacity-95 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
                        >
                          Continue to Plan Selection <ArrowRight size={16} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      {/* Left Column: Billing Duration & Plan Cards */}
                      <div className="lg:col-span-7 space-y-6">
                        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                              <Zap size={14} />
                            </div>
                            <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                              01. Billing Duration
                            </h3>
                          </div>
                          <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-xl">
                            {(["quarterly", "halfYearly", "annually"] as const).map((duration) => (
                              <button
                                key={duration}
                                type="button"
                                onClick={() => setBillingDuration(duration)}
                                className={cn(
                                  "py-2.5 px-2 text-xs font-medium rounded-lg transition-all cursor-pointer",
                                  billingDuration === duration
                                    ? "bg-white text-slate-900 shadow-sm border border-slate-200/60"
                                    : "text-slate-500 hover:text-slate-800"
                                )}
                              >
                                {durationLabelMap[duration]}
                              </button>
                            ))}
                          </div>
                        </section>

                        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                              <Target size={14} />
                            </div>
                            <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                              02. Membership Plan
                            </h3>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {basePlans.map((plan) => {
                              const isSelected = selectedPlan === plan.id;
                              const planPrice = plan.price[billingDuration];
                              return (
                                <button
                                  key={plan.id}
                                  type="button"
                                  onClick={() => setSelectedPlan(plan.id)}
                                  className={cn(
                                    "p-4 rounded-xl border text-left transition-all relative bg-white cursor-pointer flex flex-col justify-between gap-3",
                                    isSelected
                                      ? "border-purple-600 ring-2 ring-purple-500/15 shadow-sm"
                                      : "border-slate-200 hover:border-slate-300"
                                  )}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <p className="text-sm font-semibold text-slate-900 leading-snug">
                                        {plan.title}
                                      </p>
                                      <p className="text-xs text-slate-500 mt-0.5">{plan.subtitle}</p>
                                    </div>
                                    <div
                                      className={cn(
                                        "w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors",
                                        isSelected
                                          ? "bg-purple-600 border-purple-600 text-white"
                                          : "border-slate-300 bg-white"
                                      )}
                                    >
                                      {isSelected && <Check size={12} strokeWidth={3} />}
                                    </div>
                                  </div>

                                  <div>
                                    <div className="flex items-baseline gap-1.5">
                                      <span className="text-xl font-semibold text-slate-900">
                                        ₹{planPrice.toLocaleString("en-IN")}
                                      </span>
                                      <span className="text-xs text-slate-400">
                                        / {billingDuration === "quarterly" ? "3 Mo" : billingDuration === "halfYearly" ? "6 Mo" : "12 Mo"}
                                      </span>
                                    </div>
                                    <p className="text-xs font-medium text-pink-600 mt-1">
                                      ₹{plan.monthlyRate.toLocaleString("en-IN")}/mo &bull; {plan.leadRule}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </section>

                        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center">
                              <Plus size={14} />
                            </div>
                            <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                              03. Special Discount (Optional)
                            </h3>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <div className="flex bg-slate-100 p-1 rounded-xl">
                              <button
                                type="button"
                                onClick={() => {
                                  setDiscountValue(0);
                                  setDiscountType("percent");
                                }}
                                className={cn(
                                  "px-3.5 py-2 text-xs font-medium rounded-lg transition-all cursor-pointer",
                                  discountType === "percent" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                                )}
                              >
                                %
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDiscountValue(0);
                                  setDiscountType("value");
                                }}
                                className={cn(
                                  "px-3.5 py-2 text-xs font-medium rounded-lg transition-all cursor-pointer",
                                  discountType === "value" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                                )}
                              >
                                ₹
                              </button>
                            </div>
                            <input
                              type="number"
                              min={0}
                              value={discountValue || ""}
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value));
                                if (discountType === "percent") setDiscountValue(Math.min(val, 20));
                                else setDiscountValue(Math.min(val, Math.round(baseValue * 0.2)));
                              }}
                              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium outline-none focus:bg-white focus:border-purple-400"
                              placeholder={discountType === "percent" ? "Max 20%" : `Max ₹${Math.round(baseValue * 0.2).toLocaleString("en-IN")}`}
                            />
                          </div>
                        </section>
                      </div>

                      {/* Right Column: Investment Summary */}
                      <div className="lg:col-span-5 space-y-4">
                        <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-lg space-y-5">
                          <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
                            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                              <ShieldCheck size={16} />
                            </div>
                            <div>
                              <h4 className="text-sm font-semibold">Investment Summary</h4>
                              <p className="text-xs text-slate-400">{durationLabelMap[billingDuration]}</p>
                            </div>
                          </div>

                          <div className="space-y-3 text-xs">
                            <div className="flex justify-between gap-3 text-slate-300">
                              <span className="truncate">{activePlan.title}</span>
                              <span className="font-medium text-white shrink-0">
                                ₹{baseValue.toLocaleString("en-IN")}
                              </span>
                            </div>

                            {discountAmount > 0 && (
                              <div className="flex justify-between text-emerald-400">
                                <span>Special Discount</span>
                                <span className="font-medium">-₹{discountAmount.toLocaleString("en-IN")}</span>
                              </div>
                            )}

                            <div className="pt-4 border-t border-white/10 text-center space-y-1.5">
                              <p className="text-xs text-slate-400">Net Payable (GST Included)</p>
                              <div className="text-4xl font-semibold tracking-tight text-white">
                                ₹{grandTotal.toLocaleString("en-IN")}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleGenerateQuotation}
                            className="w-full py-3.5 bg-white text-slate-900 rounded-xl text-xs font-semibold hover:bg-slate-100 transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                          >
                            Generate Quotation <ArrowRight size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}</style>
    </AnimatePresence>
  );
}
