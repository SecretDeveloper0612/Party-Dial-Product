"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  Send,
  CheckCircle2,
  Clock,
  XCircle,
  X,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Mail,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import SendQuotationModal from "@/components/SendQuotationModal";

interface QuotationRecord {
  docId: string;
  id: string;
  venueId: string;
  client: string;
  email: string;
  ownerName: string;
  city: string;
  event: string;
  billingDuration: string;
  baseAmount: number;
  addons: Array<{ name: string; price: number }>;
  discountAmount: number;
  amount: number;
  gstNumber: string;
  checkoutLink: string;
  date: string;
  status: string;
}

const DURATION_LABELS: Record<string, string> = {
  quarterly: "Quarterly (3 Mo)",
  halfYearly: "Half-Yearly (6 Mo)",
  annually: "Annual (12 Mo)"
};

export default function QuotationsPage() {
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewQuotation, setViewQuotation] = useState<QuotationRecord | null>(null);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);

  const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://party-dial-product-server.onrender.com/api";
  const base = rawBase.replace(/\/+$/, "");
  const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

  const fetchRealData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${serverUrl}/payments`);
      const result = await res.json();
      if (result.status === "success") {
        const mapped: QuotationRecord[] = (result.data || [])
          .filter((p: any) => p.method === "quote")
          .map((p: any) => {
            let meta: any = {};
            try {
              if (p.billingDetails) {
                meta = typeof p.billingDetails === "string" ? JSON.parse(p.billingDetails) : p.billingDetails;
              }
            } catch {
              // Ignore malformed billingDetails JSON
            }

            const rawStatus = String(p.status || "Sent");
            const normalizedStatus =
              rawStatus === "captured" || rawStatus === "Accepted"
                ? "Accepted"
                : rawStatus === "failed" || rawStatus === "Expired"
                  ? "Expired"
                  : rawStatus === "Draft"
                    ? "Draft"
                    : "Sent";

            return {
              docId: p.$id,
              id: meta.quoteNo || p.invoiceNumber || String(p.razorpayOrderId || p.$id || "").slice(-8).toUpperCase(),
              venueId: p.venueId || "",
              client: meta.name || p.venueName || p.ownerEmail || "Private Client",
              email: meta.email || p.ownerEmail || "",
              ownerName: meta.ownerName || "",
              city: meta.city || "",
              event: meta.planName || p.planName || "Membership Quotation",
              billingDuration: meta.billingDuration || "",
              baseAmount: Number(meta.baseAmount || p.amount || 0),
              addons: Array.isArray(meta.addons) ? meta.addons : [],
              discountAmount: Number(meta.discountAmount || 0),
              amount: Number(p.amount || 0),
              gstNumber: meta.gstNumber || "",
              checkoutLink: meta.checkoutLink || "",
              date: p.paidAt ? new Date(p.paidAt).toISOString().split("T")[0] : p.$createdAt ? new Date(p.$createdAt).toISOString().split("T")[0] : "—",
              status: normalizedStatus
            };
          });
        setQuotations(mapped);
      }
    } catch (err) {
      console.error("Failed to fetch quotations:", err);
    } finally {
      setLoading(false);
    }
  }, [serverUrl]);

  useEffect(() => {
    fetchRealData();
  }, [fetchRealData]);

  const filteredQuotations = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return quotations.filter((q) => {
      const matchesStatus = statusFilter === "All" || q.status === statusFilter;
      if (!matchesStatus) return false;
      if (!qLower) return true;
      return (
        q.client.toLowerCase().includes(qLower) ||
        q.id.toLowerCase().includes(qLower) ||
        q.email.toLowerCase().includes(qLower) ||
        q.event.toLowerCase().includes(qLower) ||
        q.city.toLowerCase().includes(qLower)
      );
    });
  }, [quotations, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const totalCount = quotations.length;
    const sentCount = quotations.filter((q) => q.status === "Sent").length;
    const acceptedCount = quotations.filter((q) => q.status === "Accepted").length;
    const totalValue = quotations.reduce((sum, q) => sum + (Number(q.amount) || 0), 0);
    return { totalCount, sentCount, acceptedCount, totalValue };
  }, [quotations]);

  const handleCopyLink = (q: QuotationRecord) => {
    if (!q.checkoutLink) return;
    navigator.clipboard.writeText(q.checkoutLink);
    setCopiedId(q.docId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleResendEmail = async (q: QuotationRecord) => {
    const targetEmail = q.email || window.prompt("Enter recipient email address:", "");
    if (!targetEmail) return;

    setResendingId(q.docId);
    try {
      const res = await fetch(`${serverUrl}/quotations/send-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: targetEmail,
          venueId: q.venueId,
          venueName: q.client,
          ownerName: q.ownerName,
          city: q.city,
          planName: q.event,
          billingDuration: q.billingDuration,
          baseAmount: q.baseAmount,
          addons: q.addons,
          discountAmount: q.discountAmount,
          amount: q.amount,
          gstNumber: q.gstNumber,
          checkoutLink: q.checkoutLink,
          quoteNo: q.id,
          skipRecord: true
        })
      });
      const data = await res.json();
      if (data.status === "success") {
        alert(`Proposal email sent to ${targetEmail}`);
      } else {
        alert(data.message || "Failed to send proposal email.");
      }
    } catch (err: any) {
      console.error("Failed to resend quotation email:", err);
      alert("Error sending proposal email.");
    } finally {
      setResendingId(null);
    }
  };

  const handleUpdateStatus = async (docId: string, newStatus: string) => {
    try {
      setMenuOpen(null);
      const res = await fetch(`${serverUrl}/payments/${docId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchRealData();
        if (viewQuotation?.docId === docId) {
          setViewQuotation((prev) =>
            prev
              ? {
                  ...prev,
                  status:
                    newStatus === "captured"
                      ? "Accepted"
                      : newStatus === "failed"
                        ? "Expired"
                        : newStatus
                }
              : null
          );
        }
      }
    } catch (err) {
      console.error("Failed to update status", err);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!confirm("Are you sure you want to delete this quotation?")) return;
    try {
      setMenuOpen(null);
      const res = await fetch(`${serverUrl}/payments/${docId}`, { method: "DELETE" });
      if (res.ok) {
        if (viewQuotation?.docId === docId) setViewQuotation(null);
        fetchRealData();
      }
    } catch (err) {
      console.error("Failed to delete quotation", err);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl grad-purple flex items-center justify-center text-white shadow-sm shrink-0">
            <FileText size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight m-0">Quotations</h1>
            <p className="text-sm text-slate-500 mt-0.5 m-0">
              Create, track, and send membership proposals directly by email
            </p>
          </div>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-5 py-2.5 grad-purple text-white rounded-xl font-medium text-sm shadow-sm hover:opacity-95 transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus size={17} /> <span>New Quotation</span>
        </button>
      </div>

      <SendQuotationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        entityId="QUICK-QUOTE"
        entityName="Manual Client / Venue"
        onSuccess={() => {
          setIsModalOpen(false);
          fetchRealData();
        }}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Quotations</p>
          <p className="text-2xl font-semibold text-slate-900 mt-1">{stats.totalCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Sent / Active</p>
          <p className="text-2xl font-semibold text-blue-600 mt-1">{stats.sentCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Accepted</p>
          <p className="text-2xl font-semibold text-emerald-600 mt-1">{stats.acceptedCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Quoted Value</p>
          <p className="text-2xl font-semibold text-slate-900 mt-1">₹{stats.totalValue.toLocaleString("en-IN")}</p>
        </div>
      </div>

      {/* Search & Status Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
          <input
            type="text"
            placeholder="Search by quote number, venue, email, city, or plan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200/80 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:bg-white focus:border-purple-400 transition-all"
          />
        </div>
        <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl overflow-x-auto">
          {["All", "Sent", "Accepted", "Draft", "Expired"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer",
                statusFilter === tab
                  ? "bg-white text-slate-900 shadow-sm border border-slate-200/70"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-visible">
        <div className="overflow-x-auto min-h-[340px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/70">
                <th className="py-3.5 px-5 text-xs font-medium text-slate-500">Quote &amp; Partner</th>
                <th className="py-3.5 px-5 text-xs font-medium text-slate-500">Plan &amp; Cycle</th>
                <th className="py-3.5 px-5 text-xs font-medium text-slate-500">Amount</th>
                <th className="py-3.5 px-5 text-xs font-medium text-slate-500">Date</th>
                <th className="py-3.5 px-5 text-xs font-medium text-slate-500">Status</th>
                <th className="py-3.5 px-5 text-xs font-medium text-slate-500 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-16 text-center text-sm text-slate-400">
                    Loading quotations...
                  </td>
                </tr>
              ) : filteredQuotations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-16 text-center">
                    <p className="text-sm font-medium text-slate-500">No quotations found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Create a new quotation or adjust your search/status filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredQuotations.map((q) => (
                  <tr key={q.docId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-semibold text-xs shrink-0 border border-purple-100">
                          QT
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate max-w-[220px]">
                            {q.client}
                          </div>
                          <div className="text-xs text-slate-500 truncate max-w-[240px]">
                            {q.id}{q.email ? ` • ${q.email}` : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      <div className="text-sm text-slate-800 max-w-[240px] truncate">{q.event}</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {DURATION_LABELS[q.billingDuration] || "Custom Cycle"}
                        {q.addons.length > 0 ? ` • +${q.addons.length} Add-on${q.addons.length > 1 ? "s" : ""}` : ""}
                      </div>
                    </td>
                    <td className="py-4 px-5 text-sm font-semibold text-slate-900 whitespace-nowrap">
                      ₹{q.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-4 px-5 text-xs text-slate-500 whitespace-nowrap">{q.date}</td>
                    <td className="py-4 px-5">
                      <span
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 w-fit",
                          q.status === "Accepted"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : q.status === "Sent"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : q.status === "Draft"
                                ? "bg-slate-100 text-slate-600 border-slate-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
                        )}
                      >
                        {q.status === "Accepted" ? (
                          <CheckCircle2 size={12} />
                        ) : q.status === "Sent" ? (
                          <Send size={12} />
                        ) : q.status === "Draft" ? (
                          <Clock size={12} />
                        ) : (
                          <XCircle size={12} />
                        )}
                        {q.status}
                      </span>
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-1.5 justify-end relative">
                        <button
                          type="button"
                          onClick={() => setViewQuotation(q)}
                          title="View Quotation Details"
                          className="p-2 rounded-lg text-slate-500 hover:text-purple-700 hover:bg-purple-50 transition-colors cursor-pointer"
                        >
                          <Eye size={16} />
                        </button>
                        {q.checkoutLink && (
                          <button
                            type="button"
                            onClick={() => handleCopyLink(q)}
                            title="Copy Payment Link"
                            className="p-2 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                          >
                            {copiedId === q.docId ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleResendEmail(q)}
                          disabled={resendingId === q.docId}
                          title="Send Proposal Email"
                          className="p-2 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {resendingId === q.docId ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
                        </button>

                        <button
                          type="button"
                          onClick={() => setMenuOpen(menuOpen === q.docId ? null : q.docId)}
                          className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="More Actions"
                        >
                          <MoreHorizontal size={17} />
                        </button>

                        <AnimatePresence>
                          {menuOpen === q.docId && (
                            <motion.div
                              initial={{ opacity: 0, y: 6, scale: 0.96 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 6, scale: 0.96 }}
                              className="absolute top-10 right-0 z-30 w-48 bg-white rounded-xl shadow-xl border border-slate-200/80 overflow-hidden"
                            >
                              <div className="p-1.5 space-y-0.5 text-left">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(q.docId, "captured")}
                                  className="w-full px-3 py-2 flex items-center gap-2.5 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg transition-colors"
                                >
                                  <CheckCircle2 size={14} /> Mark Accepted
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(q.docId, "Sent")}
                                  className="w-full px-3 py-2 flex items-center gap-2.5 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition-colors"
                                >
                                  <Send size={14} /> Mark Sent
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(q.docId, "Draft")}
                                  className="w-full px-3 py-2 flex items-center gap-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                                >
                                  <Clock size={14} /> Mark Draft
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(q.docId, "Expired")}
                                  className="w-full px-3 py-2 flex items-center gap-2.5 text-xs font-medium text-slate-700 hover:bg-amber-50 hover:text-amber-700 rounded-lg transition-colors"
                                >
                                  <XCircle size={14} /> Mark Expired
                                </button>
                                <div className="h-px bg-slate-100 my-1" />
                                <button
                                  type="button"
                                  onClick={() => handleDelete(q.docId)}
                                  className="w-full px-3 py-2 flex items-center gap-2.5 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                >
                                  <Trash2 size={14} /> Delete Quote
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details Modal */}
      <AnimatePresence>
        {viewQuotation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewQuotation(null)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden p-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">Quotation Details</h2>
                    <p className="text-xs text-slate-500">{viewQuotation.id}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewQuotation(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3 py-5">
                <div className="p-3.5 bg-slate-50 rounded-xl flex justify-between items-center border border-slate-200/70">
                  <span className="text-xs font-medium text-slate-500">Venue / Client</span>
                  <span className="text-sm font-medium text-slate-900 text-right">{viewQuotation.client}</span>
                </div>
                {viewQuotation.email && (
                  <div className="p-3.5 bg-slate-50 rounded-xl flex justify-between items-center border border-slate-200/70">
                    <span className="text-xs font-medium text-slate-500">Recipient Email</span>
                    <span className="text-sm text-slate-800">{viewQuotation.email}</span>
                  </div>
                )}
                <div className="p-3.5 bg-slate-50 rounded-xl flex justify-between items-center gap-4 border border-slate-200/70">
                  <span className="text-xs font-medium text-slate-500 shrink-0">Plan</span>
                  <span className="text-sm text-slate-900 text-right">{viewQuotation.event}</span>
                </div>
                {viewQuotation.billingDuration && (
                  <div className="p-3.5 bg-slate-50 rounded-xl flex justify-between items-center border border-slate-200/70">
                    <span className="text-xs font-medium text-slate-500">Billing Cycle</span>
                    <span className="text-sm text-slate-800">
                      {DURATION_LABELS[viewQuotation.billingDuration] || viewQuotation.billingDuration}
                    </span>
                  </div>
                )}
                {viewQuotation.discountAmount > 0 && (
                  <div className="p-3.5 bg-emerald-50/60 rounded-xl flex justify-between items-center border border-emerald-100">
                    <span className="text-xs font-medium text-emerald-700">Special Discount</span>
                    <span className="text-sm font-medium text-emerald-700">
                      -₹{viewQuotation.discountAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
                <div className="p-4 bg-purple-50/60 rounded-xl flex justify-between items-center border border-purple-100">
                  <span className="text-xs font-medium text-purple-800">Total Payable (GST Inc)</span>
                  <span className="text-lg font-semibold text-purple-700">
                    ₹{viewQuotation.amount.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl flex justify-between items-center border border-slate-200/70">
                  <span className="text-xs font-medium text-slate-500">Issued Date</span>
                  <span className="text-sm text-slate-700">{viewQuotation.date}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100">
                {viewQuotation.checkoutLink && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleCopyLink(viewQuotation)}
                      className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
                    >
                      {copiedId === viewQuotation.docId ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                      {copiedId === viewQuotation.docId ? "Copied" : "Copy Link"}
                    </button>
                    <button
                      type="button"
                      onClick={() => window.open(viewQuotation.checkoutLink, "_blank")}
                      className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
                    >
                      <ExternalLink size={14} /> Open
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => handleResendEmail(viewQuotation)}
                  disabled={resendingId === viewQuotation.docId}
                  className="flex-1 py-2.5 px-4 grad-purple text-white rounded-xl text-xs font-medium shadow-sm hover:opacity-95 transition-opacity flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {resendingId === viewQuotation.docId ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Mail size={14} />
                  )}
                  Send Proposal Email
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
