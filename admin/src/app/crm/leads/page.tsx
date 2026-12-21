"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Filter,
  IndianRupee,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  PhoneCall,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PARTYDIAL_PLANS } from "@/lib/plansCatalog";

type LeadStage =
  | "New"
  | "Contacted"
  | "Follow-up"
  | "Proposal Sent"
  | "Negotiation"
  | "Won"
  | "Lost";

type LeadPriority = "High" | "Medium" | "Low";
type FollowUpType = "Call" | "WhatsApp" | "Meeting" | "Site Visit" | "Email";
type ActivityType = "Call" | "WhatsApp" | "Email" | "Meeting" | "Note" | "Follow-up Done" | "Stage Change" | "System";
type ActiveTab = "leads" | "followups" | "reports";

interface LeadActivity {
  id: string;
  type: ActivityType | string;
  summary: string;
  outcome?: string;
  authorId?: string;
  authorName: string;
  createdAt: string;
}

interface CrmLead {
  id: string;
  customerName: string;
  venueName?: string;
  contactName?: string;
  phone: string;
  email: string;
  city: string;
  venueCategory?: string;
  eventType: string;
  interestedPlan?: string;
  paxSegment?: string;
  eventDate: string;
  guests: number;
  estimatedValue: number;
  closedValue: number;
  source: string;
  stage: LeadStage;
  priority: LeadPriority;
  ownerId: string;
  ownerName: string;
  followUpAt: string;
  followUpType: FollowUpType | string;
  followUpNote: string;
  notes: string;
  lostReason: string;
  activities: LeadActivity[];
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
  lastContactedAt: string;
}

interface SalesReport {
  summary: {
    totalLeads: number;
    wonCount: number;
    lostCount: number;
    activeCount: number;
    pipelineValue: number;
    wonValue: number;
    conversionRate: number;
    winRateOnClosed: number;
    dueTodayCount: number;
    overdueCount: number;
    scheduledCount: number;
  };
  byStage: Array<{ stage: LeadStage; count: number; value: number }>;
  bySource: Array<{ source: string; total: number; won: number; value: number }>;
  byOwner: Array<{
    ownerId: string;
    ownerName: string;
    total: number;
    active: number;
    won: number;
    lost: number;
    pipelineValue: number;
    wonValue: number;
    dueFollowUps: number;
  }>;
}

interface TeamUser {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

interface SessionUser {
  $id?: string;
  name?: string;
  email?: string;
  prefs?: {
    role?: string;
  };
}

interface LeadFormState {
  venueName: string;
  contactName: string;
  phone: string;
  email: string;
  city: string;
  venueCategory: string;
  interestedPlan: string;
  paxSegment: string;
  estimatedValue: string;
  closedValue: string;
  source: string;
  stage: LeadStage;
  priority: LeadPriority;
  ownerId: string;
  followUpDate: string;
  followUpTime: string;
  followUpType: FollowUpType;
  followUpNote: string;
  notes: string;
  lostReason: string;
}

const STAGES: LeadStage[] = [
  "New",
  "Contacted",
  "Follow-up",
  "Proposal Sent",
  "Negotiation",
  "Won",
  "Lost",
];

const PRIORITIES: LeadPriority[] = ["High", "Medium", "Low"];
const SOURCES = [
  "Cold Call",
  "Field Visit",
  "Free Listing Signup",
  "WhatsApp",
  "Inbound Partner Enquiry",
  "Referral",
  "Meta / Google Ads",
  "Team Entry",
];
const VENUE_CATEGORIES = [
  "Banquet Hall",
  "Wedding Venue",
  "Marriage Garden",
  "Hotel / Resort",
  "Farmhouse",
  "Cafe / Restaurant",
  "Rooftop / Lounge",
  "Caterer / Decorator / DJ",
  "Other",
];
const PAX_SEGMENTS = ["Above 100 PAX", "Below 100 PAX"];
const PLAN_PITCH_OPTIONS = [
  ...PARTYDIAL_PLANS.map((p) => ({
    label: p.name,
    price: p.totalPrice,
  })),
  { label: "₹11 Trial Plan (30 Days)", price: 11 },
  { label: "Custom Package", price: 0 },
  { label: "Not Decided Yet", price: 0 },
];
const FOLLOWUP_TYPES: FollowUpType[] = ["Call", "WhatsApp", "Meeting", "Site Visit", "Email"];

const STAGE_STYLES: Record<LeadStage, string> = {
  New: "bg-sky-50 text-sky-700 border-sky-200",
  Contacted: "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Follow-up": "bg-amber-50 text-amber-700 border-amber-200",
  "Proposal Sent": "bg-violet-50 text-violet-700 border-violet-200",
  Negotiation: "bg-orange-50 text-orange-700 border-orange-200",
  Won: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Lost: "bg-rose-50 text-rose-700 border-rose-200",
};

const PRIORITY_STYLES: Record<LeadPriority, string> = {
  High: "bg-rose-50 text-rose-700 border-rose-200",
  Medium: "bg-amber-50 text-amber-700 border-amber-200",
  Low: "bg-slate-100 text-slate-600 border-slate-200",
};

const getApiBase = () => {
  const raw = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com";
  const trimmed = raw.replace(/\/+$/, "");
  return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
};

const formatCurrency = (val: number) => {
  const amount = Number(val) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDateTime = (iso?: string) => {
  if (!iso) return "Not set";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDateOnly = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const splitIsoToLocalInputs = (iso?: string) => {
  if (!iso) return { date: "", time: "11:00" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "11:00" };
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${min}` };
};

const combineDateAndTime = (date: string, time: string) => {
  if (!date) return "";
  const safeTime = time || "11:00";
  const d = new Date(`${date}T${safeTime}:00`);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString();
};

const getFollowUpStatus = (lead: CrmLead): "overdue" | "today" | "upcoming" | "none" => {
  if (!lead.followUpAt || lead.stage === "Won" || lead.stage === "Lost") return "none";
  const target = new Date(lead.followUpAt);
  if (Number.isNaN(target.getTime())) return "none";
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const tomorrowStart = todayStart + 86400000;
  const ts = target.getTime();
  if (ts < todayStart) return "overdue";
  if (ts < tomorrowStart) return "today";
  return "upcoming";
};

const emptyReport: SalesReport = {
  summary: {
    totalLeads: 0,
    wonCount: 0,
    lostCount: 0,
    activeCount: 0,
    pipelineValue: 0,
    wonValue: 0,
    conversionRate: 0,
    winRateOnClosed: 0,
    dueTodayCount: 0,
    overdueCount: 0,
    scheduledCount: 0,
  },
  byStage: STAGES.map((stage) => ({ stage, count: 0, value: 0 })),
  bySource: [],
  byOwner: [],
};

const buildEmptyForm = (defaultOwnerId = ""): LeadFormState => ({
  venueName: "",
  contactName: "",
  phone: "",
  email: "",
  city: "",
  venueCategory: "Banquet Hall",
  interestedPlan: PARTYDIAL_PLANS[0]?.name || "Not Decided Yet",
  paxSegment: "Above 100 PAX",
  estimatedValue: PARTYDIAL_PLANS[0]?.totalPrice ? String(PARTYDIAL_PLANS[0].totalPrice) : "",
  closedValue: "",
  source: "Cold Call",
  stage: "New",
  priority: "Medium",
  ownerId: defaultOwnerId,
  followUpDate: "",
  followUpTime: "11:00",
  followUpType: "Call",
  followUpNote: "",
  notes: "",
  lostReason: "",
});

export default function SalesCrmLeadsPage() {
  const apiBase = useMemo(() => getApiBase(), []);

  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [report, setReport] = useState<SalesReport>(emptyReport);
  const [teamUsers, setTeamUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("leads");
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("All");
  const [priorityFilter, setPriorityFilter] = useState<string>("All");
  const [ownerFilter, setOwnerFilter] = useState<string>("All");
  const [myLeadsOnly, setMyLeadsOnly] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<CrmLead | null>(null);
  const [formState, setFormState] = useState<LeadFormState>(() => buildEmptyForm());
  const [submittingForm, setSubmittingForm] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [activityType, setActivityType] = useState<ActivityType>("Call");
  const [activitySummary, setActivitySummary] = useState("");
  const [activityOutcome, setActivityOutcome] = useState("");
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");
  const [nextFollowUpTime, setNextFollowUpTime] = useState("11:00");
  const [nextFollowUpType, setNextFollowUpType] = useState<FollowUpType>("Call");
  const [nextFollowUpNote, setNextFollowUpNote] = useState("");
  const [savingActivity, setSavingActivity] = useState(false);

  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("11:00");
  const [scheduleType, setScheduleType] = useState<FollowUpType>("Call");
  const [scheduleNote, setScheduleNote] = useState("");
  const [savingSchedule, setSavingSchedule] = useState(false);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("party_admin_session");
      if (raw) {
        const parsed = JSON.parse(raw);
        setSessionUser(parsed?.user || null);
      }
    } catch {
      // ignore invalid session payload
    }
  }, []);

  const currentUserId = sessionUser?.$id || "";
  const currentUserName = sessionUser?.name || sessionUser?.email || "Team Member";

  const fetchCrmData = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [crmRes, usersRes] = await Promise.all([
          fetch(`${apiBase}/leads/crm`, { cache: "no-store" }),
          fetch(`${apiBase}/users`, { cache: "no-store" }).catch(() => null),
        ]);

        const crmJson = await crmRes.json().catch(() => ({}));
        if (!crmRes.ok || crmJson.status !== "success") {
          throw new Error(crmJson.message || "Failed to load Sales CRM leads");
        }

        setLeads(Array.isArray(crmJson.data) ? crmJson.data : []);
        setReport(crmJson.salesReport || emptyReport);

        if (usersRes && usersRes.ok) {
          const usersJson = await usersRes.json().catch(() => ({}));
          if (usersJson.status === "success" && Array.isArray(usersJson.data)) {
            const parsed: TeamUser[] = usersJson.data
              .filter((u: any) => {
                const hasAdminRole = Boolean(u.prefs?.role && String(u.prefs.role).trim());
                const isVendorOnly = Array.isArray(u.labels) && u.labels.includes("vendor") && !hasAdminRole;
                return hasAdminRole && !isVendorOnly && u.status !== false;
              })
              .map((u: any) => ({
                id: u.$id,
                name: u.name || u.email || "Team Member",
                email: u.email || "",
                role: u.prefs?.role || "Team",
                active: u.status !== false,
              }));
            setTeamUsers(parsed);
          }
        }
      } catch (err: any) {
        showToast("error", err?.message || "Could not load Sales CRM data");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiBase, showToast]
  );

  useEffect(() => {
    fetchCrmData();
  }, [fetchCrmData]);

  const ownerOptions = useMemo(() => {
    const map = new Map<string, TeamUser>();
    teamUsers.forEach((u) => {
      if (u.id) map.set(u.id, u);
    });
    if (currentUserId && !map.has(currentUserId)) {
      map.set(currentUserId, {
        id: currentUserId,
        name: currentUserName,
        email: sessionUser?.email || "",
        role: sessionUser?.prefs?.role || "Admin",
        active: true,
      });
    }
    return Array.from(map.values());
  }, [teamUsers, currentUserId, currentUserName, sessionUser]);

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) || null,
    [leads, selectedLeadId]
  );

  useEffect(() => {
    if (!selectedLead) return;
    const parts = splitIsoToLocalInputs(selectedLead.followUpAt);
    setScheduleDate(parts.date);
    setScheduleTime(parts.time);
    setScheduleType((selectedLead.followUpType as FollowUpType) || "Call");
    setScheduleNote(selectedLead.followUpNote || "");
  }, [selectedLead]);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (myLeadsOnly && currentUserId && lead.ownerId !== currentUserId) {
        return false;
      }
      if (!myLeadsOnly && ownerFilter !== "All") {
        if (ownerFilter === "unassigned" && lead.ownerId) return false;
        if (ownerFilter !== "unassigned" && lead.ownerId !== ownerFilter) return false;
      }
      if (stageFilter !== "All" && lead.stage !== stageFilter) return false;
      if (priorityFilter !== "All" && lead.priority !== priorityFilter) return false;
      if (searchQuery.trim()) {
        const needle = searchQuery.toLowerCase();
        const hay = [
          lead.venueName,
          lead.contactName,
          lead.customerName,
          lead.phone,
          lead.email,
          lead.city,
          lead.venueCategory,
          lead.eventType,
          lead.interestedPlan,
          lead.ownerName,
          lead.source,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [leads, myLeadsOnly, currentUserId, ownerFilter, stageFilter, priorityFilter, searchQuery]);

  const followUpBuckets = useMemo(() => {
    const overdue: CrmLead[] = [];
    const today: CrmLead[] = [];
    const upcoming: CrmLead[] = [];

    filteredLeads.forEach((lead) => {
      const status = getFollowUpStatus(lead);
      if (status === "overdue") overdue.push(lead);
      else if (status === "today") today.push(lead);
      else if (status === "upcoming") upcoming.push(lead);
    });

    const sortByTime = (a: CrmLead, b: CrmLead) =>
      new Date(a.followUpAt).getTime() - new Date(b.followUpAt).getTime();

    overdue.sort(sortByTime);
    today.sort(sortByTime);
    upcoming.sort(sortByTime);

    return { overdue, today, upcoming };
  }, [filteredLeads]);

  const openCreateModal = () => {
    setEditingLead(null);
    setDuplicateWarning(null);
    setFormState(buildEmptyForm(currentUserId));
    setFormOpen(true);
  };

  const openEditModal = (lead: CrmLead) => {
    setEditingLead(lead);
    setDuplicateWarning(null);
    const fu = splitIsoToLocalInputs(lead.followUpAt);
    setFormState({
      venueName: lead.venueName || lead.customerName || "",
      contactName: lead.contactName || "",
      phone: lead.phone || "",
      email: lead.email || "",
      city: lead.city || "",
      venueCategory: lead.venueCategory || lead.eventType || "Banquet Hall",
      interestedPlan: lead.interestedPlan || "Not Decided Yet",
      paxSegment: lead.paxSegment || "Above 100 PAX",
      estimatedValue: lead.estimatedValue ? String(lead.estimatedValue) : "",
      closedValue: lead.closedValue ? String(lead.closedValue) : "",
      source: lead.source || "Cold Call",
      stage: lead.stage || "New",
      priority: lead.priority || "Medium",
      ownerId: lead.ownerId || "",
      followUpDate: fu.date,
      followUpTime: fu.time,
      followUpType: (lead.followUpType as FollowUpType) || "Call",
      followUpNote: lead.followUpNote || "",
      notes: lead.notes || "",
      lostReason: lead.lostReason || "",
    });
    setFormOpen(true);
  };

  const submitLeadForm = async (allowDuplicate = false) => {
    if (!formState.venueName.trim() || !formState.phone.trim()) {
      showToast("error", "Venue name and phone number are required");
      return;
    }

    setSubmittingForm(true);
    setDuplicateWarning(null);

    try {
      const selectedOwner = ownerOptions.find((u) => u.id === formState.ownerId);
      const followUpAt = combineDateAndTime(formState.followUpDate, formState.followUpTime);

      const payload: Record<string, any> = {
        customerName: formState.venueName.trim(),
        venueName: formState.venueName.trim(),
        contactName: formState.contactName.trim(),
        phone: formState.phone.trim(),
        email: formState.email.trim(),
        city: formState.city.trim(),
        venueCategory: formState.venueCategory,
        eventType: formState.venueCategory,
        interestedPlan: formState.interestedPlan,
        paxSegment: formState.paxSegment,
        estimatedValue: Number(formState.estimatedValue) || 0,
        closedValue: Number(formState.closedValue) || 0,
        source: formState.source,
        stage: formState.stage,
        priority: formState.priority,
        ownerId: formState.ownerId,
        ownerName: selectedOwner ? selectedOwner.name : "Unassigned",
        followUpAt,
        followUpType: formState.followUpType,
        followUpNote: formState.followUpNote.trim(),
        notes: formState.notes.trim(),
        lostReason: formState.lostReason.trim(),
        allowDuplicate,
      };

      const url = editingLead
        ? `${apiBase}/leads/crm/${editingLead.id}`
        : `${apiBase}/leads/crm`;
      const method = editingLead ? "PATCH" : "POST";

      if (editingLead) {
        payload.updatedByName = currentUserName;
      } else {
        payload.createdById = currentUserId;
        payload.createdByName = currentUserName;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));
      if (res.status === 409 && json.duplicateLeadId) {
        setDuplicateWarning(json.message || "A lead with this phone number already exists.");
        setSubmittingForm(false);
        return;
      }
      if (!res.ok || json.status !== "success") {
        throw new Error(json.message || "Failed to save lead");
      }

      setFormOpen(false);
      showToast("success", editingLead ? "Lead updated" : "Lead added to CRM");
      await fetchCrmData(true);
      if (json.data?.id && !editingLead) {
        setSelectedLeadId(json.data.id);
      }
    } catch (err: any) {
      showToast("error", err?.message || "Failed to save lead");
    } finally {
      setSubmittingForm(false);
    }
  };

  const patchLead = async (
    leadId: string,
    updates: Record<string, any>,
    successMsg?: string
  ) => {
    try {
      const res = await fetch(`${apiBase}/leads/crm/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...updates, updatedByName: currentUserName }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.status !== "success") {
        throw new Error(json.message || "Failed to update lead");
      }
      if (successMsg) showToast("success", successMsg);
      await fetchCrmData(true);
    } catch (err: any) {
      showToast("error", err?.message || "Failed to update lead");
    }
  };

  const deleteLead = async (lead: CrmLead) => {
    if (!confirm(`Delete lead "${lead.customerName}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${apiBase}/leads/crm/${lead.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.status !== "success") {
        throw new Error(json.message || "Failed to delete lead");
      }
      if (selectedLeadId === lead.id) setSelectedLeadId(null);
      showToast("success", "Lead removed");
      await fetchCrmData(true);
    } catch (err: any) {
      showToast("error", err?.message || "Failed to delete lead");
    }
  };

  const handleLogActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !activitySummary.trim()) return;
    setSavingActivity(true);
    try {
      const nextFollowUpAt = nextFollowUpDate
        ? combineDateAndTime(nextFollowUpDate, nextFollowUpTime)
        : undefined;

      const res = await fetch(`${apiBase}/leads/crm/${selectedLead.id}/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activityType,
          summary: activitySummary.trim(),
          outcome: activityOutcome.trim(),
          authorId: currentUserId,
          authorName: currentUserName,
          nextFollowUpAt,
          nextFollowUpType: nextFollowUpDate ? nextFollowUpType : undefined,
          nextFollowUpNote: nextFollowUpDate ? nextFollowUpNote.trim() : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.status !== "success") {
        throw new Error(json.message || "Failed to log activity");
      }
      setActivitySummary("");
      setActivityOutcome("");
      setNextFollowUpDate("");
      setNextFollowUpNote("");
      showToast("success", "Activity logged");
      await fetchCrmData(true);
    } catch (err: any) {
      showToast("error", err?.message || "Failed to log activity");
    } finally {
      setSavingActivity(false);
    }
  };

  const handleSaveFollowUpSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    setSavingSchedule(true);
    try {
      const iso = scheduleDate ? combineDateAndTime(scheduleDate, scheduleTime) : "";
      await patchLead(
        selectedLead.id,
        {
          followUpAt: iso,
          followUpType: scheduleType,
          followUpNote: scheduleNote.trim(),
        },
        iso ? "Follow-up scheduled" : "Follow-up cleared"
      );
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleMarkFollowUpDone = async (lead: CrmLead) => {
    try {
      const res = await fetch(`${apiBase}/leads/crm/${lead.id}/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "Follow-up Done",
          summary: `Completed scheduled ${lead.followUpType || "Call"} follow-up${
            lead.followUpNote ? ` (${lead.followUpNote})` : ""
          }`,
          authorId: currentUserId,
          authorName: currentUserName,
          clearFollowUp: true,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.status !== "success") {
        throw new Error(json.message || "Failed to complete follow-up");
      }
      showToast("success", `Follow-up completed for ${lead.customerName}`);
      await fetchCrmData(true);
    } catch (err: any) {
      showToast("error", err?.message || "Could not update follow-up");
    }
  };

  const exportCsv = () => {
    const headers = [
      "Venue Name",
      "Owner / Contact Name",
      "Phone",
      "Email",
      "City",
      "Venue Category",
      "PAX Segment",
      "Pitched Plan",
      "Plan Value (INR)",
      "Closed Deal Value (INR)",
      "Stage",
      "Priority",
      "Source",
      "Assigned To",
      "Next Follow-up",
      "Follow-up Note",
      "Created At",
    ];

    const escapeCell = (v: unknown) => {
      const str = String(v ?? "").replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = filteredLeads.map((l) => [
      l.venueName || l.customerName,
      l.contactName || "",
      l.phone,
      l.email,
      l.city,
      l.venueCategory || l.eventType,
      l.paxSegment || "",
      l.interestedPlan || "",
      l.estimatedValue,
      l.closedValue,
      l.stage,
      l.priority,
      l.source,
      l.ownerName,
      l.followUpAt ? formatDateTime(l.followUpAt) : "",
      l.followUpNote,
      formatDateTime(l.createdAt),
    ]);

    const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `partydial-sales-crm-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Notification */}
      {toast && (
        <div
          className={cn(
            "fixed bottom-5 right-5 z-[110] flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg transition-all",
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          )}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Venue Partner Sales CRM
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Add venue owner leads, pitch PartyDial listing plans, arrange follow-ups, log calls, and track sales conversions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchCrmData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            Refresh
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredLeads.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-slate-800 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Lead
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Leads</span>
            <Users className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">
            {report.summary.totalLeads}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {report.summary.activeCount} active in pipeline
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Follow-ups Due</span>
            <CalendarClock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-slate-900">
              {report.summary.dueTodayCount + report.summary.overdueCount}
            </span>
            {report.summary.overdueCount > 0 && (
              <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-700">
                {report.summary.overdueCount} overdue
              </span>
            )}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {report.summary.dueTodayCount} due today · {report.summary.scheduledCount} total
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Pipeline</span>
            <TrendingUp className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">
            {formatCurrency(report.summary.pipelineValue)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Open opportunities value
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Won Revenue</span>
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-emerald-700">
            {formatCurrency(report.summary.wonValue)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {report.summary.wonCount} deals closed won
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Conversion Rate</span>
            <BarChart3 className="h-4 w-4 text-violet-600" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">
            {report.summary.conversionRate}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {report.summary.winRateOnClosed}% win rate on closed
          </div>
        </div>
      </div>

      {/* Navigation Tabs + Global Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Tabs */}
          <div className="flex w-full lg:w-auto overflow-x-auto rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("leads")}
              className={cn(
                "shrink-0 inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors",
                activeTab === "leads"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Users className="h-3.5 w-3.5" />
              Leads ({filteredLeads.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("followups")}
              className={cn(
                "shrink-0 inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors",
                activeTab === "followups"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <CalendarClock className="h-3.5 w-3.5" />
              Follow-ups ({followUpBuckets.overdue.length + followUpBuckets.today.length + followUpBuckets.upcoming.length})
              {followUpBuckets.overdue.length > 0 && (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  {followUpBuckets.overdue.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("reports")}
              className={cn(
                "shrink-0 inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors",
                activeTab === "reports"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Sales Report
            </button>
          </div>

          {/* Search & Quick Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-auto sm:min-w-[220px] sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, phone, city, owner..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
              />
            </div>

            {currentUserId && (
              <button
                type="button"
                onClick={() => setMyLeadsOnly((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
                  myLeadsOnly
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                )}
              >
                <UserCheck className="h-3.5 w-3.5" />
                My Leads
              </button>
            )}

            {!myLeadsOnly && (
              <select
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
                className="flex-1 sm:flex-initial rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-slate-400"
              >
                <option value="All">All Teammates</option>
                <option value="unassigned">Unassigned</option>
                {ownerOptions.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            )}

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="flex-1 sm:flex-initial rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-slate-400"
            >
              <option value="All">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p} Priority
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Stage Pills (shown on Leads tab) */}
        {activeTab === "leads" && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 mr-1">
              <Filter className="h-3 w-3" /> Stage:
            </span>
            <button
              type="button"
              onClick={() => setStageFilter("All")}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                stageFilter === "All"
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              )}
            >
              All ({leads.length})
            </button>
            {STAGES.map((stage) => {
              const count = leads.filter((l) => l.stage === stage).length;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setStageFilter(stage)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                    stageFilter === stage
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  {stage} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <RefreshCw className="h-6 w-6 animate-spin text-slate-400" />
          <p className="mt-3 text-sm text-slate-500">Loading Sales CRM workspace...</p>
        </div>
      ) : activeTab === "leads" ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {filteredLeads.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <Users className="h-10 w-10 text-slate-300" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">No leads found</h3>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Add your first sales lead or clear the active search/stage filters to see all pipeline records.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" /> Add New Lead
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredLeads.map((lead) => {
                  const fuStatus = getFollowUpStatus(lead);
                  return (
                    <div key={lead.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedLeadId(lead.id)}
                          className="text-left min-w-0 flex-1"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-slate-900">
                              {lead.venueName || lead.customerName}
                            </span>
                            <span
                              className={cn(
                                "rounded-md border px-1.5 py-0.5 text-[10px] font-medium",
                                PRIORITY_STYLES[lead.priority] || PRIORITY_STYLES.Medium
                              )}
                            >
                              {lead.priority}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-slate-500">
                            {lead.contactName ? `${lead.contactName} · ` : ""}
                            {lead.venueCategory || lead.eventType || "Venue"}
                            {lead.city ? ` · ${lead.city}` : ""}
                          </div>
                          {lead.interestedPlan && (
                            <div className="mt-0.5 text-[11px] font-medium text-indigo-700 truncate">
                              {lead.interestedPlan}
                            </div>
                          )}
                        </button>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-semibold text-slate-900">
                            {lead.stage === "Won" && lead.closedValue > 0
                              ? formatCurrency(lead.closedValue)
                              : formatCurrency(lead.estimatedValue)}
                          </div>
                          <div className="text-[11px] text-slate-400">{lead.source}</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={lead.stage}
                          onChange={(e) =>
                            patchLead(
                              lead.id,
                              { stage: e.target.value },
                              `Stage moved to ${e.target.value}`
                            )
                          }
                          className={cn(
                            "rounded-lg border px-2.5 py-1 text-xs font-medium outline-none",
                            STAGE_STYLES[lead.stage] || STAGE_STYLES.New
                          )}
                        >
                          {STAGES.map((st) => (
                            <option key={st} value={st} className="bg-white text-slate-800">
                              {st}
                            </option>
                          ))}
                        </select>

                        {lead.followUpAt && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium",
                              fuStatus === "overdue"
                                ? "bg-rose-50 text-rose-700"
                                : fuStatus === "today"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-slate-100 text-slate-700"
                            )}
                          >
                            <Clock className="h-3 w-3" />
                            {formatDateTime(lead.followUpAt)}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <span className="text-[11px] text-slate-500">
                          Owner: <strong className="font-medium text-slate-700">{lead.ownerName || "Unassigned"}</strong>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <a
                            href={`tel:${lead.phone}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700"
                          >
                            <Phone className="h-3 w-3" /> Call
                          </a>
                          <button
                            type="button"
                            onClick={() => setSelectedLeadId(lead.id)}
                            className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white"
                          >
                            Manage
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(lead)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-500"
                            title="Edit"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[960px] text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Venue &amp; Owner</th>
                    <th className="px-4 py-3">Category &amp; Plan</th>
                    <th className="px-4 py-3">Plan Value</th>
                    <th className="px-4 py-3">Stage</th>
                    <th className="px-4 py-3">Assigned To</th>
                    <th className="px-4 py-3">Next Follow-up</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredLeads.map((lead) => {
                    const fuStatus = getFollowUpStatus(lead);
                    return (
                      <tr
                        key={lead.id}
                        className="group transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-4 py-3.5 align-top">
                          <button
                            type="button"
                            onClick={() => setSelectedLeadId(lead.id)}
                            className="text-left"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 group-hover:text-indigo-700">
                                {lead.venueName || lead.customerName}
                              </span>
                              <span
                                className={cn(
                                  "rounded-md border px-1.5 py-0.5 text-[10px] font-medium",
                                  PRIORITY_STYLES[lead.priority] || PRIORITY_STYLES.Medium
                                )}
                              >
                                {lead.priority}
                              </span>
                            </div>
                            {lead.contactName && (
                              <div className="mt-0.5 text-[11px] font-medium text-slate-600">
                                Owner: {lead.contactName}
                              </div>
                            )}
                            <div className="mt-1 flex items-center gap-3 text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Phone className="h-3 w-3" /> {lead.phone}
                              </span>
                              {lead.source && (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                                  {lead.source}
                                </span>
                              )}
                            </div>
                          </button>
                        </td>

                        <td className="px-4 py-3.5 align-top text-slate-600">
                          <div className="font-medium text-slate-800">
                            {lead.venueCategory || lead.eventType || "Venue"}
                            {lead.city ? ` · ${lead.city}` : ""}
                          </div>
                          {lead.interestedPlan && (
                            <div className="mt-1 text-[11px] font-medium text-indigo-700 max-w-[230px] truncate" title={lead.interestedPlan}>
                              {lead.interestedPlan}
                            </div>
                          )}
                          {lead.paxSegment && (
                            <div className="mt-0.5 text-[11px] text-slate-400">
                              {lead.paxSegment}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <div className="font-semibold text-slate-900">
                            {lead.stage === "Won" && lead.closedValue > 0
                              ? formatCurrency(lead.closedValue)
                              : formatCurrency(lead.estimatedValue)}
                          </div>
                          {lead.stage === "Won" && lead.closedValue > 0 && lead.estimatedValue > 0 && (
                            <div className="text-[11px] text-slate-400">
                              Est. {formatCurrency(lead.estimatedValue)}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <select
                            value={lead.stage}
                            onChange={(e) =>
                              patchLead(
                                lead.id,
                                { stage: e.target.value },
                                `Stage moved to ${e.target.value}`
                              )
                            }
                            className={cn(
                              "rounded-lg border px-2.5 py-1 text-xs font-medium outline-none cursor-pointer",
                              STAGE_STYLES[lead.stage] || STAGE_STYLES.New
                            )}
                          >
                            {STAGES.map((st) => (
                              <option key={st} value={st} className="bg-white text-slate-800">
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <select
                            value={lead.ownerId || ""}
                            onChange={(e) => {
                              const nextId = e.target.value;
                              const found = ownerOptions.find((u) => u.id === nextId);
                              patchLead(
                                lead.id,
                                {
                                  ownerId: nextId,
                                  ownerName: found ? found.name : "Unassigned",
                                },
                                found ? `Assigned to ${found.name}` : "Lead unassigned"
                              );
                            }}
                            className="max-w-[160px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none focus:border-slate-400"
                          >
                            <option value="">Unassigned</option>
                            {ownerOptions.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          {lead.followUpAt ? (
                            <div>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium",
                                  fuStatus === "overdue"
                                    ? "bg-rose-50 text-rose-700"
                                    : fuStatus === "today"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-slate-100 text-slate-700"
                                )}
                              >
                                <Clock className="h-3 w-3" />
                                {formatDateTime(lead.followUpAt)}
                              </span>
                              <div className="mt-1 text-[11px] text-slate-500">
                                {lead.followUpType || "Call"}
                                {lead.followUpNote ? ` · ${lead.followUpNote}` : ""}
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedLeadId(lead.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2.5 py-1 text-[11px] font-medium text-slate-500 hover:border-slate-400 hover:text-slate-700"
                            >
                              <CalendarClock className="h-3 w-3" /> Arrange
                            </button>
                          )}
                        </td>

                        <td className="px-4 py-3.5 align-top text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedLeadId(lead.id)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Manage
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(lead)}
                              title="Edit Lead"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteLead(lead)}
                              title="Delete Lead"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      ) : activeTab === "followups" ? (
        /* Follow-ups Queue View */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {[
            {
              key: "overdue",
              title: "Overdue Follow-ups",
              badgeClass: "bg-rose-100 text-rose-800",
              items: followUpBuckets.overdue,
              emptyText: "No overdue follow-ups.",
            },
            {
              key: "today",
              title: "Due Today",
              badgeClass: "bg-amber-100 text-amber-800",
              items: followUpBuckets.today,
              emptyText: "Nothing scheduled for today.",
            },
            {
              key: "upcoming",
              title: "Upcoming Schedule",
              badgeClass: "bg-sky-100 text-sky-800",
              items: followUpBuckets.upcoming,
              emptyText: "No upcoming follow-ups scheduled.",
            },
          ].map((col) => (
            <div
              key={col.key}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">{col.title}</h2>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", col.badgeClass)}>
                  {col.items.length}
                </span>
              </div>

              {col.items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
                  {col.emptyText}
                </div>
              ) : (
                <div className="space-y-3">
                  {col.items.map((lead) => (
                    <div
                      key={lead.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:bg-white"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <button
                            type="button"
                            onClick={() => setSelectedLeadId(lead.id)}
                            className="text-left text-sm font-semibold text-slate-900 hover:text-indigo-700"
                          >
                            {lead.venueName || lead.customerName}
                          </button>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {lead.contactName ? `${lead.contactName} · ` : ""}
                            {lead.phone} · {lead.venueCategory || lead.eventType} {lead.city ? `in ${lead.city}` : ""}
                          </div>
                          {lead.interestedPlan && (
                            <div className="mt-0.5 text-[11px] font-medium text-indigo-700">
                              {lead.interestedPlan}
                            </div>
                          )}
                        </div>
                        <span
                          className={cn(
                            "rounded-md border px-2 py-0.5 text-[10px] font-medium",
                            STAGE_STYLES[lead.stage]
                          )}
                        >
                          {lead.stage}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-700">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-medium">{formatDateTime(lead.followUpAt)}</span>
                        <span className="rounded bg-white px-1.5 py-0.5 text-[11px] border border-slate-200">
                          {lead.followUpType || "Call"}
                        </span>
                      </div>

                      {lead.followUpNote && (
                        <p className="mt-1.5 text-xs text-slate-600">{lead.followUpNote}</p>
                      )}

                      <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2.5">
                        <span className="text-[11px] text-slate-500">
                          Owner: <strong className="font-medium text-slate-700">{lead.ownerName || "Unassigned"}</strong>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <a
                            href={`tel:${lead.phone}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <PhoneCall className="h-3 w-3" /> Call
                          </a>
                          <button
                            type="button"
                            onClick={() => handleMarkFollowUpDone(lead)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Done
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedLeadId(lead.id)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Reschedule
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        /* Sales Report Tab */
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Pipeline Stage Breakdown */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Pipeline Stage Funnel</h2>
                  <p className="text-xs text-slate-500">Lead count and estimated deal value per stage</p>
                </div>
                <TrendingUp className="h-5 w-5 text-slate-400" />
              </div>

              <div className="space-y-3">
                {report.byStage.map((row) => {
                  const pct =
                    report.summary.totalLeads > 0
                      ? Math.round((row.count / report.summary.totalLeads) * 100)
                      : 0;
                  return (
                    <div key={row.stage} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{row.stage}</span>
                        <span className="text-slate-600">
                          {row.count} leads ({pct}%) · {formatCurrency(row.value)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            row.stage === "Won"
                              ? "bg-emerald-500"
                              : row.stage === "Lost"
                              ? "bg-rose-400"
                              : "bg-slate-800"
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Lead Source Attribution */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Lead Source Performance</h2>
                  <p className="text-xs text-slate-500">Volume, won deals, and revenue by acquisition channel</p>
                </div>
                <BarChart3 className="h-5 w-5 text-slate-400" />
              </div>

              {report.bySource.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No source data available yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-medium uppercase text-slate-500">
                        <th className="py-2">Source</th>
                        <th className="py-2 text-right">Leads</th>
                        <th className="py-2 text-right">Won</th>
                        <th className="py-2 text-right">Win %</th>
                        <th className="py-2 text-right">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.bySource.map((src) => {
                        const rate = src.total > 0 ? Math.round((src.won / src.total) * 100) : 0;
                        return (
                          <tr key={src.source}>
                            <td className="py-2.5 font-medium text-slate-800">{src.source}</td>
                            <td className="py-2.5 text-right text-slate-600">{src.total}</td>
                            <td className="py-2.5 text-right font-medium text-emerald-700">{src.won}</td>
                            <td className="py-2.5 text-right text-slate-600">{rate}%</td>
                            <td className="py-2.5 text-right font-medium text-slate-900">
                              {formatCurrency(src.value)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Teammate Performance Leaderboard */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Teammate Sales Performance</h2>
                <p className="text-xs text-slate-500">
                  Individual lead ownership, active pipeline, closed revenue, and scheduled follow-ups
                </p>
              </div>
              <Users className="h-5 w-5 text-slate-400" />
            </div>

            {report.byOwner.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Add or assign leads to teammates to view leaderboard metrics.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium uppercase text-slate-500">
                      <th className="px-4 py-3">Teammate</th>
                      <th className="px-4 py-3 text-right">Assigned</th>
                      <th className="px-4 py-3 text-right">Active</th>
                      <th className="px-4 py-3 text-right">Won</th>
                      <th className="px-4 py-3 text-right">Lost</th>
                      <th className="px-4 py-3 text-right">Follow-ups Due</th>
                      <th className="px-4 py-3 text-right">Active Pipeline</th>
                      <th className="px-4 py-3 text-right">Won Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.byOwner.map((row) => (
                      <tr key={row.ownerId || row.ownerName} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-900">{row.ownerName}</td>
                        <td className="px-4 py-3 text-right text-slate-600">{row.total}</td>
                        <td className="px-4 py-3 text-right text-slate-600">{row.active}</td>
                        <td className="px-4 py-3 text-right font-medium text-emerald-700">{row.won}</td>
                        <td className="px-4 py-3 text-right text-rose-600">{row.lost}</td>
                        <td className="px-4 py-3 text-right">
                          {row.dueFollowUps > 0 ? (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                              {row.dueFollowUps}
                            </span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-slate-800">
                          {formatCurrency(row.pipelineValue)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                          {formatCurrency(row.wonValue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Lead Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <UserPlus className="h-5 w-5 text-slate-700" />
                <h2 className="text-base font-semibold text-slate-900">
                  {editingLead
                    ? `Edit Venue Lead: ${editingLead.venueName || editingLead.customerName}`
                    : "Add Venue Owner Lead"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {duplicateWarning && (
                <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>{duplicateWarning}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => submitLeadForm(true)}
                    className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 shrink-0"
                  >
                    Create Anyway
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Venue / Business Name *
                  </label>
                  <input
                    type="text"
                    value={formState.venueName}
                    onChange={(e) => setFormState({ ...formState, venueName: e.target.value })}
                    placeholder="e.g. Royal Orchid Banquet & Resort"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Owner / Decision Maker Name
                  </label>
                  <input
                    type="text"
                    value={formState.contactName}
                    onChange={(e) => setFormState({ ...formState, contactName: e.target.value })}
                    placeholder="e.g. Rajesh Verma"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Owner Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={formState.phone}
                    onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Owner Email
                  </label>
                  <input
                    type="email"
                    value={formState.email}
                    onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                    placeholder="owner@venue.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">City / Area</label>
                  <input
                    type="text"
                    value={formState.city}
                    onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                    placeholder="e.g. Haldwani, Dehradun"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Venue Category
                    </label>
                    <select
                      value={formState.venueCategory}
                      onChange={(e) => setFormState({ ...formState, venueCategory: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                    >
                      {VENUE_CATEGORIES.map((vc) => (
                        <option key={vc} value={vc}>
                          {vc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      PAX Segment
                    </label>
                    <select
                      value={formState.paxSegment}
                      onChange={(e) => setFormState({ ...formState, paxSegment: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                    >
                      {PAX_SEGMENTS.map((seg) => (
                        <option key={seg} value={seg}>
                          {seg}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Interested PartyDial Plan
                  </label>
                  <select
                    value={formState.interestedPlan}
                    onChange={(e) => {
                      const chosen = e.target.value;
                      const found = PLAN_PITCH_OPTIONS.find((p) => p.label === chosen);
                      setFormState((prev) => ({
                        ...prev,
                        interestedPlan: chosen,
                        estimatedValue:
                          found && found.price > 0 ? String(found.price) : prev.estimatedValue,
                        paxSegment: chosen.includes("Below 100")
                          ? "Below 100 PAX"
                          : chosen.includes("Above 100")
                            ? "Above 100 PAX"
                            : prev.paxSegment,
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  >
                    {PLAN_PITCH_OPTIONS.map((opt) => (
                      <option key={opt.label} value={opt.label}>
                        {opt.label}
                        {opt.price > 0 ? ` — ${formatCurrency(opt.price)}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Pitched Plan Value (INR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formState.estimatedValue}
                    onChange={(e) => setFormState({ ...formState, estimatedValue: e.target.value })}
                    placeholder="23997"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Closed Deal Value (INR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formState.closedValue}
                    onChange={(e) => setFormState({ ...formState, closedValue: e.target.value })}
                    placeholder="Optional until Won"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Stage</label>
                  <select
                    value={formState.stage}
                    onChange={(e) =>
                      setFormState({ ...formState, stage: e.target.value as LeadStage })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Priority</label>
                  <select
                    value={formState.priority}
                    onChange={(e) =>
                      setFormState({ ...formState, priority: e.target.value as LeadPriority })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Lead Source</label>
                  <select
                    value={formState.source}
                    onChange={(e) => setFormState({ ...formState, source: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  >
                    {SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Assigned Teammate
                  </label>
                  <select
                    value={formState.ownerId}
                    onChange={(e) => setFormState({ ...formState, ownerId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  >
                    <option value="">Unassigned</option>
                    {ownerOptions.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Follow-up Section */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <CalendarClock className="h-4 w-4 text-amber-600" />
                  Arrange Next Follow-up
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">Date</label>
                    <input
                      type="date"
                      value={formState.followUpDate}
                      onChange={(e) =>
                        setFormState({ ...formState, followUpDate: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">Time</label>
                    <input
                      type="time"
                      value={formState.followUpTime}
                      onChange={(e) =>
                        setFormState({ ...formState, followUpTime: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">Mode</label>
                    <select
                      value={formState.followUpType}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          followUpType: e.target.value as FollowUpType,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-400"
                    >
                      {FOLLOWUP_TYPES.map((ft) => (
                        <option key={ft} value={ft}>
                          {ft}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <input
                  type="text"
                  value={formState.followUpNote}
                  onChange={(e) => setFormState({ ...formState, followUpNote: e.target.value })}
                  placeholder="Follow-up agenda (e.g. Send Partner Pro quotation & schedule venue visit)"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-400"
                />
              </div>

              {formState.stage === "Lost" && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Lost Reason</label>
                  <input
                    type="text"
                    value={formState.lostReason}
                    onChange={(e) => setFormState({ ...formState, lostReason: e.target.value })}
                    placeholder="e.g. Price objection, Already listed elsewhere, Not interested"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Venue Pitch &amp; Sales Notes
                </label>
                <textarea
                  rows={3}
                  value={formState.notes}
                  onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                  placeholder="Venue capacity, current listing status, discount discussed, payment commitment..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingForm}
                onClick={() => submitLeadForm(false)}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {submittingForm
                  ? "Saving..."
                  : editingLead
                  ? "Save Changes"
                  : "Create Lead"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lead Detail, Follow-up & Activity Drawer */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="flex h-[100dvh] w-full max-w-xl flex-col bg-white shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {selectedLead.venueName || selectedLead.customerName}
                  </h2>
                  <span
                    className={cn(
                      "rounded-md border px-2 py-0.5 text-[11px] font-medium",
                      STAGE_STYLES[selectedLead.stage]
                    )}
                  >
                    {selectedLead.stage}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <a
                    href={`tel:${selectedLead.phone}`}
                    className="inline-flex items-center gap-1 text-slate-700 hover:text-indigo-700"
                  >
                    <Phone className="h-3.5 w-3.5" /> {selectedLead.phone}
                  </a>
                  {selectedLead.email && (
                    <a
                      href={`mailto:${selectedLead.email}`}
                      className="inline-flex items-center gap-1 text-slate-700 hover:text-indigo-700"
                    >
                      <Mail className="h-3.5 w-3.5" /> {selectedLead.email}
                    </a>
                  )}
                  {selectedLead.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {selectedLead.city}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(selectedLead)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLeadId(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Quick Deal Controls */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-3">
                <div>
                  <span className="block text-[11px] text-slate-500">Stage</span>
                  <select
                    value={selectedLead.stage}
                    onChange={(e) =>
                      patchLead(
                        selectedLead.id,
                        { stage: e.target.value },
                        `Stage moved to ${e.target.value}`
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-[11px] text-slate-500">Assigned Owner</span>
                  <select
                    value={selectedLead.ownerId || ""}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const found = ownerOptions.find((u) => u.id === nextId);
                      patchLead(
                        selectedLead.id,
                        {
                          ownerId: nextId,
                          ownerName: found ? found.name : "Unassigned",
                        },
                        found ? `Assigned to ${found.name}` : "Lead unassigned"
                      );
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none"
                  >
                    <option value="">Unassigned</option>
                    {ownerOptions.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <span className="block text-[11px] text-slate-500">Deal Value</span>
                  <div className="mt-1.5 font-semibold text-slate-900">
                    {selectedLead.stage === "Won" && selectedLead.closedValue > 0
                      ? formatCurrency(selectedLead.closedValue)
                      : formatCurrency(selectedLead.estimatedValue)}
                  </div>
                </div>

                <div className="col-span-2 sm:col-span-3 flex flex-wrap gap-4 border-t border-slate-200 pt-2.5 text-[11px] text-slate-600">
                  {selectedLead.contactName && (
                    <span>Owner: <strong className="font-medium text-slate-800">{selectedLead.contactName}</strong></span>
                  )}
                  <span>Category: <strong className="font-medium text-slate-800">{selectedLead.venueCategory || selectedLead.eventType}</strong></span>
                  {selectedLead.interestedPlan && (
                    <span>Plan: <strong className="font-medium text-indigo-700">{selectedLead.interestedPlan}</strong></span>
                  )}
                  {selectedLead.paxSegment && (
                    <span>Segment: <strong className="font-medium text-slate-800">{selectedLead.paxSegment}</strong></span>
                  )}
                  <span>Source: <strong className="font-medium text-slate-800">{selectedLead.source}</strong></span>
                </div>
                {selectedLead.notes && (
                  <div className="col-span-2 sm:col-span-3 rounded-lg bg-white p-2.5 text-xs text-slate-600 border border-slate-200">
                    {selectedLead.notes}
                  </div>
                )}
              </div>

              {/* Arrange / Reschedule Follow-up */}
              <form
                onSubmit={handleSaveFollowUpSchedule}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <CalendarClock className="h-4 w-4 text-amber-600" />
                    Arrange / Reschedule Follow-up
                  </h3>
                  {selectedLead.followUpAt && (
                    <button
                      type="button"
                      onClick={() => handleMarkFollowUpDone(selectedLead)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Mark Current Done
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                  <input
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                  <select
                    value={scheduleType}
                    onChange={(e) => setScheduleType(e.target.value as FollowUpType)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-400"
                  >
                    {FOLLOWUP_TYPES.map((ft) => (
                      <option key={ft} value={ft}>
                        {ft}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={scheduleNote}
                    onChange={(e) => setScheduleNote(e.target.value)}
                    placeholder="Agenda for follow-up..."
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={savingSchedule}
                    className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {savingSchedule ? "Saving..." : scheduleDate ? "Save Schedule" : "Clear"}
                  </button>
                </div>
              </form>

              {/* Log Call / Activity */}
              <form
                onSubmit={handleLogActivity}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <h3 className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <MessageSquare className="h-4 w-4 text-indigo-600" />
                  Log Call, WhatsApp or Sales Activity
                </h3>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <select
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value as ActivityType)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-400"
                  >
                    <option value="Call">Phone Call</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Meeting">Meeting / Site Visit</option>
                    <option value="Email">Email</option>
                    <option value="Note">Internal Note</option>
                  </select>
                  <input
                    type="text"
                    value={activityOutcome}
                    onChange={(e) => setActivityOutcome(e.target.value)}
                    placeholder="Outcome (e.g. Interested, Callback requested)"
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>

                <textarea
                  rows={2}
                  required
                  value={activitySummary}
                  onChange={(e) => setActivitySummary(e.target.value)}
                  placeholder="Summary of conversation or quote shared..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                />

                {/* Optional inline next follow-up */}
                <div className="rounded-lg bg-slate-50 p-2.5 space-y-2">
                  <div className="text-[11px] font-medium text-slate-600">
                    Optional: Set next follow-up right after logging
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="date"
                      value={nextFollowUpDate}
                      onChange={(e) => setNextFollowUpDate(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-800 outline-none"
                    />
                    <input
                      type="time"
                      value={nextFollowUpTime}
                      onChange={(e) => setNextFollowUpTime(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-800 outline-none"
                    />
                    <select
                      value={nextFollowUpType}
                      onChange={(e) => setNextFollowUpType(e.target.value as FollowUpType)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-800 outline-none"
                    >
                      {FOLLOWUP_TYPES.map((ft) => (
                        <option key={ft} value={ft}>
                          {ft}
                        </option>
                      ))}
                    </select>
                  </div>
                  {nextFollowUpDate && (
                    <input
                      type="text"
                      value={nextFollowUpNote}
                      onChange={(e) => setNextFollowUpNote(e.target.value)}
                      placeholder="Next follow-up note..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-800 outline-none"
                    />
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingActivity || !activitySummary.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {savingActivity ? "Logging..." : "Log Activity"}
                  </button>
                </div>
              </form>

              {/* Timeline */}
              <div>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Activity Timeline ({selectedLead.activities?.length || 0})
                </h3>
                {(!selectedLead.activities || selectedLead.activities.length === 0) ? (
                  <p className="text-xs text-slate-400">No activities recorded yet.</p>
                ) : (
                  <div className="space-y-3 border-l-2 border-slate-200 pl-4">
                    {selectedLead.activities.map((act) => (
                      <div key={act.id} className="relative rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                        <span className="absolute -left-[22px] top-4 h-2.5 w-2.5 rounded-full border-2 border-white bg-slate-500" />
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-slate-800">
                            {act.type}
                            {act.outcome ? ` · ${act.outcome}` : ""}
                          </span>
                          <span className="text-slate-400">{formatDateTime(act.createdAt)}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-700">{act.summary}</p>
                        <div className="mt-1 text-[11px] text-slate-400">By {act.authorName}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
