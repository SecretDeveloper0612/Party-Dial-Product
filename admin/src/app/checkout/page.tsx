"use client";

import React, { useState, useEffect } from "react";
import { 
  CreditCard, 
  MapPin, 
  User, 
  Phone, 
  Mail, 
  Building2, 
  CheckCircle2, 
  Ticket, 
  ArrowRight, 
  ArrowLeft,
  ShieldCheck,
  Zap,
  Percent, 
  ChevronRight, 
  Hash, 
  Pencil
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { PARTYDIAL_PLANS } from "@/lib/plansCatalog";

interface Plan {
  $id: string;
  name: string;
  price: number;
  description: string;
  duration?: string;
  paxCategory?: string;
  billingDuration?: string;
}

const DEFAULT_CHECKOUT_PLANS: Plan[] = PARTYDIAL_PLANS.map((p) => ({
  $id: p.id,
  name: p.name,
  price: p.totalPrice,
  description: `${p.paxLabel} • ${p.periodLabel} (${p.excludesWeddingLeads ? 'Excludes Wedding Leads' : 'Includes Wedding Leads'})`,
  duration: p.periodLabel,
  paxCategory: p.paxCategory,
  billingDuration: p.billingDuration,
}));

function matchCatalogPlan(
  planList: Plan[],
  planParam?: string | null,
  planIdParam?: string | null,
  durationParam?: string | null
): Plan | undefined {
  const candidates = [
    planParam,
    planIdParam && durationParam ? `${planIdParam}_${durationParam}` : null,
    planIdParam ? `${planIdParam}_quarterly` : null,
    planIdParam,
  ]
    .filter(Boolean)
    .map((s) => String(s).trim().toLowerCase());

  for (const cand of candidates) {
    const exact = planList.find(
      (pl) =>
        pl.$id.toLowerCase() === cand ||
        pl.$id.toLowerCase() === `plan_${cand}` ||
        (pl.paxCategory && pl.billingDuration && `${pl.paxCategory}_${pl.billingDuration}`.toLowerCase() === cand)
    );
    if (exact) return exact;
  }

  for (const cand of candidates) {
    const partial = planList.find((pl) => pl.name.toLowerCase().includes(cand));
    if (partial) return partial;
  }
  return undefined;
}

function CheckoutContent() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState<Plan[]>(DEFAULT_CHECKOUT_PLANS);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  
  const searchParams = useSearchParams();
  const prePlanParam = searchParams.get('plan');
  const prePlanId = searchParams.get('planId');
  const preBillingDuration = searchParams.get('billingDuration');
  const preVenueId = searchParams.get('venueId');
  const preAddonId = searchParams.get('addonId');
  const preDiscount = searchParams.get('discount');
  const preDiscountType = searchParams.get('discountType') || 'percent';
  const preGst = searchParams.get('gst');
  const partnerDetailsEncoded = searchParams.get('partnerDetails');
  
  // Status state (for success/fail)
  const [successData, setSuccessData] = useState<any>(null);
  
  const [billingData, setBillingData] = useState({
    name: "",
    email: "",
    mobile: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    gstNumber: ""
  });

  const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
  const base = rawBase.replace(/\/+$/, "");
  const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

  useEffect(() => {
    fetchPlans();
    if (preGst) {
      setBillingData(prev => ({ ...prev, gstNumber: preGst }));
    }
    if (preVenueId) {
      if (preVenueId !== 'MANUAL') {
        fetchVenueDetails(preVenueId, partnerDetailsEncoded || undefined);
      } else if (partnerDetailsEncoded) {
        try {
          const decoded = JSON.parse(decodeURIComponent(escape(atob(partnerDetailsEncoded))));
          setBillingData(prev => ({
            ...prev,
            name: decoded.name || decoded.owner || prev.name,
            email: decoded.email || prev.email,
            mobile: decoded.phone || prev.mobile,
            address: decoded.address || prev.address,
            city: decoded.city || prev.city,
            state: decoded.state || prev.state,
            pincode: decoded.pincode || prev.pincode,
            gstNumber: preGst || prev.gstNumber,
          }));
        } catch (e) {
          console.error("Failed to decode partner details", e);
        }
      }
      setIsLocked(true);
    }
  }, [preVenueId, partnerDetailsEncoded, preGst]);

  const fetchPlans = async () => {
    try {
      const res = await fetch(`${serverUrl}/plans`);
      const result = await res.json();
      if (result.status === "success") {
        const dbPlans = result.data || [];
        const merged = [...DEFAULT_CHECKOUT_PLANS];
        dbPlans.forEach((dp: any) => {
          if (!merged.find(p => p.$id === dp.$id)) {
            merged.push(dp);
          }
        });
        setPlans(merged);
      } else {
        setPlans(DEFAULT_CHECKOUT_PLANS);
      }
    } catch {
      setPlans(DEFAULT_CHECKOUT_PLANS);
    }
  };

  const fetchVenueDetails = async (id: string, overrideData?: string) => {
    try {
      const res = await fetch(`${serverUrl}/venues/${id}`);
      const result = await res.json();
      if (result.status === 'success') {
        const v = result.data;
        
        let overrides: any = {};
        if (overrideData) {
          try {
            overrides = JSON.parse(decodeURIComponent(escape(atob(overrideData))));
          } catch {}
        }

        let billingMeta: any = {};
        try {
          if (v.billingDetails) {
            billingMeta = typeof v.billingDetails === 'string' ? JSON.parse(v.billingDetails) : v.billingDetails;
          }
        } catch {}

        setBillingData({
          name: overrides.name || overrides.owner || v.venueName || v.name || "",
          email: overrides.email || v.contactEmail || v.ownerEmail || v.email || billingMeta.email || "",
          mobile: overrides.phone || v.contactNumber || v.phoneNumber || v.phone || "",
          address: overrides.address || billingMeta.address || v.landmark || v.address || "",
          city: overrides.city || v.city || billingMeta.city || "",
          state: overrides.state || v.state || billingMeta.state || "",
          pincode: overrides.pincode || v.pincode || billingMeta.pincode || "",
          gstNumber: preGst || billingMeta.gstNumber || v.gstNumber || ""
        });
      }
    } catch (err) {
      console.error("Failed to fetch venue details for pre-fill:", err);
    }
  };

  // 3. Handle Pre-selected Plan
  useEffect(() => {
    if ((prePlanParam || prePlanId) && plans.length > 0) {
      const p = matchCatalogPlan(plans, prePlanParam, prePlanId, preBillingDuration);
      if (p) {
        setSelectedPlan(p);
        setStep(preVenueId ? 3 : 2);
      }
    }
  }, [prePlanParam, prePlanId, preBillingDuration, plans, preVenueId]);

  const validateBilling = () => {
    if (!billingData.name || !billingData.email || !billingData.mobile || !billingData.address || !billingData.city || !billingData.state || !billingData.pincode) {
      alert("Please fill all required billing fields.");
      return false;
    }
    if (billingData.mobile.length < 10) {
      alert("Please enter a valid 10-digit mobile number.");
      return false;
    }
    return true;
  };

  const calculateTotal = () => {
    if (!selectedPlan) return { base: 0, discount: 0, gst: 0, total: 0 };
    let addonPrice = 0;
    if (preAddonId) {
       if (preAddonId === 'a50') addonPrice = 1999;
       if (preAddonId === 'a100') addonPrice = 2999;
       if (preAddonId === 'a200') addonPrice = 3999;
       if (preAddonId === 'a500') addonPrice = 6999;
       if (preAddonId === 'a1000') addonPrice = 9999;
       if (preAddonId === 'a2000') addonPrice = 14999;
    }

    const subtotal = selectedPlan.price + addonPrice;
    let discount = 0;

    if (preDiscount) {
       const numericDiscount = parseFloat(preDiscount) || 0;
       if (preDiscountType === 'value') {
         discount = Math.min(subtotal, Math.round(numericDiscount));
       } else {
         discount = Math.round((subtotal * numericDiscount) / 100);
       }
    }

    const afterDiscount = Math.max(0, subtotal - discount);
    // Plan prices already include 18% GST — avoid charging GST twice
    const gst = Math.round(afterDiscount - afterDiscount / 1.18);
    const total = Math.round(afterDiscount);
    
    return {
      base: subtotal,
      discount,
      gst,
      total
    };
  };

  const totals = calculateTotal();

  const handlePayment = async () => {
    if (!selectedPlan) return;
    setLoading(true);
    try {
        const orderRes = await fetch(`${serverUrl}/payments/create-order`, {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({
              amount: Math.round(totals.total * 100), 
              venueId: preVenueId || null,
              receipt: `rcpt_${Date.now()}`
           })
        });
        const order = await orderRes.json();
        
        if (order.error) {
           alert(order.message || "Order creation failed");
           setLoading(false);
           return;
        }

        const options = {
            key: order.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_live_Tref0fxZCuBhCF",
            amount: order.amount,
            currency: order.currency,
            name: "PartyDial",
            description: `Payment for ${selectedPlan.name}`,
            order_id: order.id,
            handler: async (response: any) => {
                try {
                    const verifyRes = await fetch(`${serverUrl}/payments/verify-payment`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            ...response,
                            venueId: preVenueId,
                            venueName: billingData.name,
                            ownerEmail: billingData.email,
                            planId: selectedPlan.$id,
                            planName: selectedPlan.name,
                            billingDuration: selectedPlan.billingDuration || preBillingDuration || undefined,
                            addonId: preAddonId,
                            discountPercent: preDiscount,
                            amount: totals.total,
                            billingDetails: billingData,
                            couponUsed: null
                        })
                    });
                    const result = await verifyRes.json();
                    if (result.status === 'success') {
                        setSuccessData({
                          ...(result.data || {}),
                          razorpayPaymentId: response?.razorpay_payment_id || '',
                          invoiceNumber: result.invoiceNumber || '',
                        });
                        setStep(4); 
                    } else {
                        alert("Payment verification failed. Contact support.");
                    }
                } catch (e) {
                    alert("Verification error.");
                }
            },
            prefill: {
                name: billingData.name,
                email: billingData.email,
                contact: billingData.mobile
            },
            theme: { color: "#b66dff" }
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.open();
    } catch (err) {
        console.error(err);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] py-12 px-4 sm:px-6 lg:px-8">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      
      <div className="max-w-4xl mx-auto">
        {step < 4 && !isLocked && (
          <div className="flex items-center justify-between mb-12 relative max-w-lg mx-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col items-center z-10">
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500",
                    step >= i ? "grad-brand text-white shadow-lg" : "bg-white border-2 border-slate-200 text-slate-300"
                  )}>
                    {step > i ? <CheckCircle2 size={20} /> : i}
                  </div>
                  <span className={cn(
                    "text-[10px] font-black uppercase tracking-widest mt-2",
                    step >= i ? "text-[#b66dff]" : "text-slate-300"
                  )}>
                    {i === 1 ? 'Details' : i === 2 ? 'Billing' : 'Review'}
                  </span>
              </div>
            ))}
            <div className="absolute top-5 left-0 w-full h-0.5 bg-slate-100 -z-0" />
            <motion.div 
              className="absolute top-5 left-0 h-0.5 grad-brand -z-0" 
              initial={{ width: "0%" }}
              animate={{ width: `${((step - 1) / 2) * 100}%` }}
            />
          </div>
        )}

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div 
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="text-center">
                 <h2 className="text-3xl font-black text-slate-800 tracking-tight">Activate Membership</h2>
                 <p className="text-slate-400 font-medium mt-2">Securely process your premium subscription payment</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {plans
                  .filter(p => !selectedPlan || !(prePlanParam || prePlanId) || selectedPlan.$id === p.$id)
                  .map((p) => (
                    <button 
                      key={p.$id}
                      onClick={() => setSelectedPlan(p)}
                      className={cn(
                        "p-8 bg-white border-2 rounded-[2rem] text-left transition-all relative overflow-hidden group col-span-full",
                        selectedPlan?.$id === p.$id ? "border-[#b66dff] shadow-2xl shadow-purple-500/10" : "border-slate-100 hover:border-slate-300"
                      )}
                    >
                      <div className="flex justify-between items-start mb-6">
                         <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-[#b66dff] group-hover:scale-110 transition-transform">
                            <Zap size={24} />
                         </div>
                         {selectedPlan?.$id === p.$id && <CheckCircle2 className="text-[#b66dff]" size={24} />}
                      </div>
                      <h3 className="text-xl font-black text-slate-800 mb-2">{p.name}</h3>
                      <p className="text-xs text-slate-400 font-medium leading-relaxed mb-6">{p.description}</p>
                      <div className="flex items-baseline gap-1">
                         <span className="text-3xl font-black text-slate-900">₹{p.price.toLocaleString()}</span>
                      </div>
                      {selectedPlan?.$id === p.$id && (
                        <div className="absolute top-0 right-0 grad-brand px-4 py-1 text-[9px] font-black text-white uppercase tracking-widest rounded-bl-xl shadow-lg">
                          Selected
                        </div>
                      )}
                    </button>
                  ))}
              </div>

              <div className="flex justify-center mt-12">
                 <button 
                    disabled={!selectedPlan}
                    onClick={() => setStep(2)}
                    className="px-12 h-16 grad-brand text-white rounded-2xl text-sm font-black uppercase tracking-widest shadow-xl shadow-purple-500/20 hover:scale-105 transition-all flex items-center gap-3 disabled:opacity-30"
                 >
                    Continue <ArrowRight size={20} />
                 </button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div 
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-2xl mx-auto"
            >
              <div className="bg-white rounded-[2rem] shadow-2xl shadow-slate-200/50 border border-slate-50 overflow-hidden">
                 <div className="bg-slate-900 p-8 text-white relative">
                    <div className="relative z-10">
                       <h2 className="text-2xl font-black tracking-tight">Billing Information</h2>
                       <p className="text-white/40 text-sm font-medium mt-1">Details for your subscription billing record</p>
                    </div>
                    <MapPin size={60} className="absolute right-[-10px] top-[-10px] text-white/5 rotate-12" />
                 </div>

                 <div className="p-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div className="space-y-2">
                          <div className="flex items-center justify-between">
                             <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Venue Owner Name</label>
                             {isLocked && (
                                <button onClick={() => setIsLocked(false)} className="text-[#b66dff] hover:opacity-70 transition-opacity">
                                   <Pencil size={12} />
                                </button>
                             )}
                          </div>
                          <div className="relative">
                            <input 
                              type="text"
                              readOnly={isLocked}
                              value={billingData.name}
                              placeholder="Venue / Business Name"
                              onChange={(e) => setBillingData({...billingData, name: e.target.value})}
                              className={cn("w-full h-14 border border-slate-200 rounded-xl px-5 pl-12 text-sm font-bold outline-none focus:border-[#b66dff] focus:bg-white transition-all", isLocked ? "bg-slate-100 text-slate-500" : "bg-slate-50 text-slate-800")}
                            />
                            <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                          </div>
                       </div>
                       <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Email Address</label>
                          <div className="relative">
                            <input 
                              type="email"
                              readOnly={isLocked}
                              value={billingData.email}
                              placeholder="For payment confirmation"
                              onChange={(e) => setBillingData({...billingData, email: e.target.value})}
                              className={cn("w-full h-14 border border-slate-200 rounded-xl px-5 pl-12 text-sm font-bold outline-none focus:border-[#b66dff] focus:bg-white transition-all", isLocked ? "bg-slate-100 text-slate-500" : "bg-slate-50 text-slate-800")}
                            />
                            <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                          </div>
                       </div>
                       <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Mobile number</label>
                          <div className="relative">
                            <input 
                              type="tel"
                              maxLength={10}
                              readOnly={isLocked}
                              value={billingData.mobile}
                              placeholder="10-digit mobile"
                              onChange={(e) => setBillingData({...billingData, mobile: e.target.value})}
                              className={cn("w-full h-14 border border-slate-200 rounded-xl px-5 pl-12 text-sm font-bold outline-none focus:border-[#b66dff] focus:bg-white transition-all", isLocked ? "bg-slate-100 text-slate-500" : "bg-slate-50 text-slate-800")}
                            />
                            <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                          </div>
                       </div>
                       <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">GST Number (Optional)</label>
                          <div className="relative">
                            <input 
                              type="text"
                              readOnly={isLocked}
                              value={billingData.gstNumber}
                              placeholder="Optional"
                              onChange={(e) => setBillingData({...billingData, gstNumber: e.target.value.toUpperCase()})}
                              className={cn("w-full h-14 border border-slate-200 rounded-xl px-5 pl-12 text-sm font-bold outline-none focus:border-[#b66dff] focus:bg-white transition-all uppercase", isLocked ? "bg-slate-100 text-slate-500" : "bg-slate-50 text-slate-800")}
                            />
                            <ShieldCheck size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                          </div>
                       </div>
                    </div>

                    <div className="space-y-2">
                       <div className="flex items-center justify-between">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Billing Address Details</label>
                          {isLocked && (
                             <button onClick={() => setIsLocked(false)} className="text-[#b66dff] hover:opacity-70 transition-opacity">
                                <Pencil size={12} />
                             </button>
                          )}
                       </div>
                       <textarea 
                          rows={2}
                          readOnly={isLocked}
                          value={billingData.address}
                          placeholder={isLocked ? "Street address not provided in profile" : "Complete street address"}
                          onChange={(e) => setBillingData({...billingData, address: e.target.value})}
                          className={cn("w-full border border-slate-200 rounded-xl p-5 text-sm font-bold outline-none focus:border-[#b66dff] focus:bg-white transition-all resize-none", isLocked ? "bg-slate-100 text-slate-500" : "bg-slate-50 text-slate-800")}
                       />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                       <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">City</label>
                          <input 
                            type="text"
                            readOnly={isLocked}
                            value={billingData.city}
                            onChange={(e) => setBillingData({...billingData, city: e.target.value})}
                            className={cn("w-full h-14 border border-slate-200 rounded-xl px-5 text-sm font-bold", isLocked ? "bg-slate-100 text-slate-500" : "bg-slate-50 text-slate-800")}
                          />
                       </div>
                       <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">State</label>
                          <input 
                            type="text"
                            readOnly={isLocked}
                            value={billingData.state}
                            onChange={(e) => setBillingData({...billingData, state: e.target.value})}
                            className={cn("w-full h-14 border border-slate-200 rounded-xl px-5 text-sm font-bold", isLocked ? "bg-slate-100 text-slate-500" : "bg-slate-50 text-slate-800")}
                          />
                       </div>
                       <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Pincode</label>
                          <input 
                            type="text"
                            readOnly={isLocked}
                            value={billingData.pincode}
                            onChange={(e) => setBillingData({...billingData, pincode: e.target.value})}
                            className={cn("w-full h-14 border border-slate-200 rounded-xl px-5 text-sm font-bold", isLocked ? "bg-slate-100 text-slate-500" : "bg-slate-50 text-slate-800")}
                          />
                       </div>
                    </div>

                    <div className="pt-8 flex gap-4">
                       <button 
                          onClick={() => setStep(1)}
                          className="flex-1 h-16 bg-slate-100 text-slate-500 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all flex items-center justify-center gap-2"
                       >
                          <ArrowLeft size={16} /> Back
                       </button>
                       <button 
                          onClick={() => validateBilling() && setStep(3)}
                          className="flex-[2] h-16 grad-brand text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-purple-500/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-3"
                       >
                          Review Summary <ChevronRight size={18} />
                       </button>
                    </div>
                 </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div 
              key="step3"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-md mx-auto"
            >
              <div className="bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 mb-8">
                 <div className="p-8 border-b border-slate-100 bg-slate-50/50">
                    <h3 className="text-xl font-black text-slate-800">Order Summary</h3>
                    <p className="text-xs text-slate-400 font-bold mt-1 uppercase tracking-widest">Verify and Pay</p>
                 </div>

                 <div className="p-8 space-y-6">
                    {/* Partner Review Section for Pre-identified Venues */}
                    <div className="p-5 bg-slate-50/50 rounded-3xl border border-slate-100 space-y-4 mb-2 relative group">
                      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                         <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-violet-500 shadow-sm">
                            <Building2 size={18} />
                         </div>
                         <div className="pr-8">
                            <p className="text-[11px] font-black uppercase tracking-widest text-slate-800">{billingData.name || "Venue Partner"}</p>
                            <p className="text-[9px] text-emerald-500 font-black uppercase tracking-widest">Verified Account</p>
                         </div>
                      </div>

                      <div className="space-y-3">
                         <div className="flex items-start gap-3">
                            <MapPin size={14} className="text-slate-300 mt-0.5" />
                            <div className="space-y-1">
                               <p className="text-[10px] font-bold text-slate-600 leading-relaxed ">{billingData.address}</p>
                               <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">{billingData.city}, {billingData.state} - {billingData.pincode}</p>
                            </div>
                         </div>
                         
                         <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100/50">
                            <div className="flex items-center gap-2 text-slate-500">
                               <Phone size={12} className="text-slate-300" />
                               <span className="text-[10px] font-black">{billingData.mobile}</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-500">
                               <Mail size={12} className="text-slate-300" />
                               <span className="text-[10px] font-black truncate">{billingData.email}</span>
                            </div>
                         </div>

                         {billingData.gstNumber && (
                           <div className="flex items-center gap-2 text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-xl w-fit border border-indigo-100">
                              <Hash size={12} />
                              <span className="text-[9px] font-black uppercase tracking-widest">GST: {billingData.gstNumber}</span>
                           </div>
                         )}
                      </div>
                    </div>

                    {/* Items */}
                    <div className="flex items-center justify-between px-2">
                       <div>
                          <p className="text-sm font-black text-slate-800">{selectedPlan?.name}</p>
                          <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">Growth Tier Membership</p>
                       </div>
                       <span className="text-sm font-black text-slate-800">₹{totals.base.toLocaleString()}</span>
                    </div>




                    {/* Breakdown */}
                    <div className="space-y-4 pt-6 border-t-2 border-dashed border-slate-100">
                       <div className="flex items-center justify-between text-xs font-black text-slate-400 uppercase tracking-widest">
                          <span>Subtotal <span className="text-[8px] lowercase  ml-1">(Include GST)</span></span>
                          <span className="text-slate-600">₹{totals.base.toLocaleString()}</span>
                       </div>
                       {totals.discount > 0 && (
                         <div className="flex items-center justify-between text-xs font-black text-emerald-500 uppercase tracking-widest">
                            <span>Special Savings</span>
                            <span>-₹{totals.discount.toLocaleString()}</span>
                         </div>
                       )}

                       <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-base font-black text-slate-800 uppercase tracking-tight">Total Investment</span>
                          <span className="text-3xl font-black text-[#b66dff] ">₹{totals.total.toFixed(2)}</span>
                       </div>
                    </div>

                    <button 
                       disabled={loading}
                       onClick={handlePayment}
                       className="w-full h-16 grad-brand text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-purple-500/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-3 disabled:opacity-50 mt-4"
                    >
                       <CreditCard size={20} />
                       Complete Safe Payment
                    </button>
                    
                    {!isLocked && (
                        <button 
                           onClick={() => setStep(2)}
                           className="w-full text-center text-[10px] font-black uppercase tracking-widest text-slate-300 hover:text-slate-500 transition-colors py-2"
                        >
                           Edit Billing Details
                        </button>
                    )}
                 </div>
              </div>

              <div className="flex items-center justify-center gap-4 text-slate-400 bg-white/50 py-4 rounded-3xl border border-white">
                 <ShieldCheck size={20} className="text-emerald-500" />
                 <p className="text-[10px] font-black uppercase tracking-widest opacity-80">Secure 256-bit Encrypted Checkout</p>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div 
              key="step4"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-md mx-auto text-center"
            >
              <div className="w-24 h-24 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-emerald-500/10">
                 <CheckCircle2 size={48} />
              </div>
              <h2 className="text-3xl font-black text-slate-800 tracking-tight mb-4">Payment Successful!</h2>
              <p className="text-slate-500 font-medium leading-relaxed mb-8">
                Your subscription has been activated. Payment confirmation has been sent to 
                <span className="font-bold text-slate-700"> {billingData.email}</span>. GST tax invoices are shared manually by our billing team on request.
              </p>
              <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl mb-8">
                 <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest text-left">Recipient</span>
                    <span className="text-xs font-black text-slate-700">{billingData.name}</span>
                 </div>
                 <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest text-left">Transaction ID</span>
                    <span className="text-xs font-black text-slate-700">
                      {successData?.razorpayPaymentId || successData?.invoiceNumber || 'Confirmed'}
                    </span>
                 </div>
                 <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest text-left">Activation</span>
                    <span className="text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-full font-black uppercase">Instant</span>
                 </div>
              </div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 opacity-60 mb-12">
                 You can now close this window safely.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style jsx global>{`
        .grad-brand {
          background: linear-gradient(135deg, #b66dff 0%, #fe7096 100%);
        }
      `}</style>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={null}>
      <CheckoutContent />
    </Suspense>
  );
}
