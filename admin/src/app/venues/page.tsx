"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  Search,
  Plus,
  Edit2,
  TrendingUp,
  Filter,
  XCircle,
  MapPin,
  Phone,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Clock,
  Mail,
  Save,
  Layers,
  Crown,
  Calendar,
  KeyRound,
  Video,
  X,
  Snowflake, Car, Zap, Home, Sun, Utensils, ChefHat, Music, UserCircle, Shield, Wifi, Cake, Heart, Camera, Gift, Briefcase, Coffee, Users, PartyPopper, Smile, GlassWater, Baby, Gem, Ticket
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isBelow100PlanString, PARTYDIAL_PLANS } from "@/lib/plansCatalog";
import GrantPartnerAccessModal, { PartnerAccessVenueTarget } from "@/components/GrantPartnerAccessModal";

export type VenueStage = "partydial" | "own" | "paid";

// Shape of a venue document coming from Appwrite via the server
interface LiveVenue {
  id: string;
  name: string;
  city: string;
  state: string;
  pincode: string;
  contactNumber: string;
  ownerEmail: string;
  subscriptionPlan: string;
  subscriptionExpiry?: string | null;
  isExpired: boolean;
  hasActivePlan: boolean;
  stage: VenueStage;
  isVerified: boolean;
  status: string;
  totalLeads: number;
  onboardingComplete: boolean;
  venueType: string;
  capacity: number;
  logo?: string | null;
  raw: any;
}

const venueCategoriesList = [
  "Banquet Hall",
  "Hotel",
  "Resort",
  "Party Lawn",
  "Marriage Garden",
  "Farmhouse",
  "Rooftop Venue",
  "Restaurant",
  "Café",
  "Villa",
  "Club",
  "Lounge / Bar",
  "Conference Hall",
  "Heritage Hotel"
];

const eventTypesList = [
  "Birthday Party",
  "Wedding Events",
  "Pre-Wedding Events",
  "Anniversary Party",
  "Corporate Events",
  "Kitty Party",
  "Family Functions",
  "Festival Parties",
  "Social Gatherings",
  "Kids Parties",
  "Bachelor / Bachelorette Party",
  "Housewarming Party",
  "Baby Shower",
  "Engagement Ceremony",
  "Entertainment / Theme Parties"
];

const amenitiesList = [
  { id: 'ac', name: 'Air Conditioning', icon: Snowflake },
  { id: 'parking', name: 'Parking Available', icon: Car },
  { id: 'power', name: 'Power Backup', icon: Zap },
  { id: 'indoor', name: 'Indoor Hall', icon: Home },
  { id: 'outdoor', name: 'Outdoor Lawn', icon: Sun },
  { id: 'catering_in', name: 'In-House Catering', icon: Utensils },
  { id: 'catering_out', name: 'Outside Catering Allowed', icon: ChefHat },
  { id: 'dj', name: 'DJ Allowed', icon: Music },
  { id: 'decoration', name: 'Decoration Available', icon: PartyPopper },
  { id: 'bridal', name: 'Bridal Room', icon: UserCircle },
  { id: 'security', name: 'Security Available', icon: Shield },
  { id: 'wifi', name: 'Wi-Fi Available', icon: Wifi },
];

const getEventIcon = (event: string) => {
  const e = event.toLowerCase();
  if (e.includes('birthday')) return <Cake size={12} />;
  if (e.includes('wedding')) return <Heart size={12} />;
  if (e.includes('anniversary')) return <Gift size={12} />;
  if (e.includes('corporate')) return <Briefcase size={12} />;
  if (e.includes('kitty')) return <Coffee size={12} />;
  if (e.includes('family')) return <Users size={12} />;
  if (e.includes('festival')) return <PartyPopper size={12} />;
  if (e.includes('kids')) return <Smile size={12} />;
  if (e.includes('bachelor')) return <GlassWater size={12} />;
  if (e.includes('housewarming')) return <Home size={12} />;
  if (e.includes('baby')) return <Baby size={12} />;
  if (e.includes('engagement')) return <Gem size={12} />;
  if (e.includes('theme') || e.includes('entertainment')) return <Ticket size={12} />;
  return <PartyPopper size={12} />;
};

function getAppwriteImageUrl(fileId: any) {
  if (!fileId) return null;
  const id = typeof fileId === 'string' ? fileId : (fileId.id || fileId.$id);
  if (!id) return null;
  if (id.startsWith('http') || id.startsWith('/') || id.startsWith('file:')) return id;
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://sgp.cloud.appwrite.io/v1';
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '69ae84bc001ca4edf8c2';
  const bucketId = process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ID || 'venues_photos';
  return `${endpoint}/storage/buckets/${bucketId}/files/${id}/view?project=${projectId}`;
}

// Map raw Appwrite doc → LiveVenue
function mapDoc(doc: any): LiveVenue {
  let sub = doc.subscriptionPlan || "None";
  const subStatus = (doc.subscriptionStatus || "").toString().trim().toLowerCase();
  const expiryStr = doc.subscriptionExpiry || doc.subscriptionExpiryDate || null;
  
  let isExpired = false;

  // 1. Explicit status check
  if (subStatus === 'expired') {
    isExpired = true;
  }

  // 2. Explicit expiry date check
  if (expiryStr) {
    const expDate = new Date(expiryStr);
    if (!isNaN(expDate.getTime()) && Date.now() > expDate.getTime()) {
      isExpired = true;
    }
  }

  // 3. Trial 30 plan expiration check
  if (sub === 'trial_30') {
    const createdAt = doc.$createdAt ? new Date(doc.$createdAt).getTime() : Date.now();
    if ((Date.now() - createdAt) > (30 * 24 * 60 * 60 * 1000)) {
      isExpired = true;
    }
  }

  // If marked expired, it cannot have an active plan
  const hasActivePlan = !isExpired && !!(sub && sub !== "None" && sub !== "free");

  const isPartyDialListed =
    doc.userId === "admin_import" ||
    doc.userId === "admin_claimed" ||
    doc.source === "Admin Import" ||
    doc.claimStatus === "Unclaimed" ||
    String(doc.ownerName || "").toLowerCase() === "partydial admin" ||
    doc.contactEmail === "admin@partydial.com" ||
    doc.contactNumber === "0000000000";

  const stage: VenueStage = hasActivePlan
    ? "paid"
    : isPartyDialListed
      ? "partydial"
      : "own";

  let logoUrl = null;
  try {
     const rawPhotos = typeof doc.photos === 'string' ? JSON.parse(doc.photos) : doc.photos;
     if (Array.isArray(rawPhotos) && rawPhotos.length > 0) {
        const logoObj = rawPhotos.find((p: any) => p.category === 'Profile') || rawPhotos[0];
        logoUrl = getAppwriteImageUrl(logoObj);
     }
  } catch(e) {}

  return {
    id: doc.$id,
    name: doc.venueName || doc.businessName || "Unnamed Venue",
    city: doc.city || "—",
    state: doc.state || "",
    pincode: doc.pincode || "",
    contactNumber: doc.contactNumber || "—",
    ownerEmail: doc.contactEmail || doc.ownerEmail || "—",
    subscriptionPlan: sub,
    subscriptionExpiry: expiryStr,
    isExpired,
    hasActivePlan,
    stage,
    isVerified: doc.isVerified === true,
    status: doc.status || "active",
    totalLeads: doc.totalLeads || 0,
    onboardingComplete: doc.onboardingComplete === true,
    venueType: doc.venueType || "Venue",
    capacity: parseInt(doc.capacity) || 0,
    logo: logoUrl,
    raw: doc,
  };
}

function VenueManagementContent() {
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get("filter");

  const [venues, setVenues] = useState<LiveVenue[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVenue, setSelectedVenue] = useState<LiveVenue | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [updating, setUpdating] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [listingFilter, setListingFilter] = useState<"All" | VenueStage | "Expired">("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [visibleCount, setVisibleCount] = useState<number>(30);
  const [customVenueCategory, setCustomVenueCategory] = useState<string>("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [venueToDelete, setVenueToDelete] = useState<LiveVenue | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Grant Access / Make Paid Partner Modal State
  const [accessVenue, setAccessVenue] = useState<LiveVenue | null>(null);
  const [grantForm, setGrantForm] = useState({
    planName: PARTYDIAL_PLANS[0].name,
    days: String(PARTYDIAL_PLANS[0].durationDays),
    startDate: new Date().toISOString().split("T")[0],
  });
  const [grantingAccess, setGrantingAccess] = useState(false);
  const [partnerAccessTarget, setPartnerAccessTarget] = useState<PartnerAccessVenueTarget | null>(null);

  const handleOpenGrantModal = (venue: LiveVenue) => {
    const existingMatched = venue.hasActivePlan
      ? PARTYDIAL_PLANS.find((p) => p.name.toLowerCase() === venue.subscriptionPlan.toLowerCase())
      : undefined;
    const defaultPlan =
      existingMatched ||
      (venue.capacity > 0 && venue.capacity < 100
        ? PARTYDIAL_PLANS.find((p) => p.paxCategory === "below100" && p.billingDuration === "quarterly") || PARTYDIAL_PLANS[3]
        : PARTYDIAL_PLANS[0]);
    setAccessVenue(venue);
    setGrantForm({
      planName: venue.hasActivePlan && venue.subscriptionPlan && venue.subscriptionPlan !== "free" && venue.subscriptionPlan !== "None"
        ? venue.subscriptionPlan
        : defaultPlan.name,
      days: String(defaultPlan.durationDays),
      startDate: new Date().toISOString().split("T")[0],
    });
  };

  const handleGrantPaidPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessVenue) return;
    setGrantingAccess(true);
    try {
      const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
      const base = rawBase.replace(/\/+$/, "");
      const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

      const res = await fetch(`${serverUrl}/access/grant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId: accessVenue.id,
          days: parseInt(grantForm.days, 10) || 90,
          startDate: grantForm.startDate,
          planName: grantForm.planName,
        }),
      });
      const result = await res.json();
      if (res.ok && result.status === "success") {
        showToast(`✓ ${accessVenue.name} promoted to Paid Partner (${grantForm.planName})`, "success");
        setAccessVenue(null);
        await fetchVenues();
        if (selectedVenue?.id === accessVenue.id && result.data) {
          setSelectedVenue(mapDoc(result.data));
        }
      } else {
        showToast(`✗ ${result.message || "Failed to grant access"}`, "error");
      }
    } catch {
      showToast("✗ Network error while granting access", "error");
    } finally {
      setGrantingAccess(false);
    }
  };

  const handleRevokePaidAccess = async (venue: LiveVenue) => {
    if (!confirm(`Revoke paid access for "${venue.name}"?`)) return;
    setUpdating(true);
    try {
      const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
      const base = rawBase.replace(/\/+$/, "");
      const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

      const res = await fetch(`${serverUrl}/access/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ venueId: venue.id }),
      });
      const result = await res.json();
      if (res.ok && result.status === "success") {
        showToast(`✓ Paid access revoked for ${venue.name}`, "success");
        await fetchVenues();
        if (selectedVenue?.id === venue.id && result.data) {
          setSelectedVenue(mapDoc(result.data));
        }
      } else {
        showToast(`✗ ${result.message || "Failed to revoke access"}`, "error");
      }
    } catch {
      showToast("✗ Network error while revoking access", "error");
    } finally {
      setUpdating(false);
    }
  };

  const showToast = (msg: string, type: "success" | "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchCurrentUser = useCallback(async () => {
    const sessionStr = localStorage.getItem("party_admin_session");
    if (!sessionStr) return;
    
    try {
      const session = JSON.parse(sessionStr);
      const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
  const base = rawBase.replace(/\/+$/, "");
  const serverUrl = base.endsWith("/api") ? base : `${base}/api`;
      
      const res = await fetch(`${serverUrl}/users/${session.user.$id}`);
      const result = await res.json();
      
      if (result.status === "success") {
        setCurrentUser(result.data);
        localStorage.setItem("party_admin_session", JSON.stringify({
          ...session,
          user: result.data
        }));
      } else {
        setCurrentUser(session.user);
      }
    } catch (e) {
      console.error("Failed to fetch fresh user data", e);
      try {
        const session = JSON.parse(sessionStr);
        setCurrentUser(session.user);
      } catch (err) {}
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const fetchVenues = async () => {
    setLoading(true);
    setError(null);
    try {
      const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
  const base = rawBase.replace(/\/+$/, "");
  const serverUrl = base.endsWith("/api") ? base : `${base}/api`;
      const res = await fetch(`${serverUrl}/venues`, { cache: "no-store" });
      const result = await res.json();

      if (result.status === "success") {
        let data: LiveVenue[] = (result.data || []).map(mapDoc);

        // Apply dashboard quick-filter if navigated from stats cards
        if (initialFilter === "subscribed") {
          data = data.filter((v) => v.hasActivePlan);
        } else if (initialFilter === "unsubscribed") {
          data = data.filter((v) => !v.hasActivePlan);
        } else if (initialFilter === "expired") {
          data = data.filter((v) => v.isExpired);
        }

        setVenues(data);
      } else {
        setError("Failed to load venues from server.");
      }
    } catch {
      setError("Could not connect to server. Make sure the server is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVenue) return;
    setUpdating(true);
    try {
      const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
  const base = rawBase.replace(/\/+$/, "");
  const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

      // Send arrays as real arrays — DO NOT JSON.stringify them.
      // Appwrite expects native array attributes, not JSON strings.
      const payload = {
        ...editForm,
        amenities: Array.isArray(editForm.amenities) ? editForm.amenities : [],
        eventTypes: Array.isArray(editForm.eventTypes) ? editForm.eventTypes : [],
        photos: Array.isArray(editForm.photos) ? editForm.photos : [],
        videos: Array.isArray(editForm.videos)
          ? editForm.videos.map((v: string) => String(v || "").trim()).filter(Boolean)
          : [],
        capacity: parseInt(editForm.capacity) || 0,
      };

      const res = await fetch(`${serverUrl}/venues/${selectedVenue.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (result.status === "success") {
        setVenues(prev => prev.map(v => v.id === selectedVenue.id ? mapDoc(result.data) : v));
        setSelectedVenue(mapDoc(result.data));
        setIsEditing(false);
        showToast("✓ Venue Profile Updated Successfully", "success");
      } else {
        showToast(`✗ Save failed: ${result.message || "Unknown error"}`, "error");
      }
    } catch (e: any) {
      console.error("Update failed", e);
      showToast(`✗ Save failed: ${e?.message || "Network error"}`, "error");
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteVenue = async () => {
    if (!venueToDelete) return;
    setDeleting(true);
    try {
      const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
      const base = rawBase.replace(/\/+$/, "");
      const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

      const res = await fetch(`${serverUrl}/venues/${venueToDelete.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status !== "error") {
        showToast(`✓ "${venueToDelete.name}" deleted successfully`, "success");
        setVenues((prev) => prev.filter((v) => v.id !== venueToDelete.id));
        if (selectedVenue?.id === venueToDelete.id) {
          setSelectedVenue(null);
        }
        setVenueToDelete(null);
      } else {
        showToast(`✗ ${data.message || "Failed to delete venue"}`, "error");
      }
    } catch (err: any) {
      console.error("Delete failed", err);
      showToast(`✗ Failed to delete venue: ${err?.message || "Network error"}`, "error");
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (selectedVenue) {
      const parseField = (val: any) => {
        if (!val) return [];
        if (Array.isArray(val)) return val;
        try {
          const parsed = JSON.parse(val);
          return Array.isArray(parsed) ? parsed : [parsed];
        } catch (e) {
          return val.split(",").map((s: string) => s.trim()).filter((s: string) => s !== "");
        }
      };

      setEditForm({
        venueName: selectedVenue.raw.venueName || selectedVenue.name,
        description: selectedVenue.raw.description || "",
        city: selectedVenue.city,
        state: selectedVenue.state,
        pincode: selectedVenue.pincode,
        capacity: selectedVenue.capacity,
        venueType: selectedVenue.venueType,
        contactNumber: selectedVenue.contactNumber,
        contactEmail: selectedVenue.ownerEmail,
        landmark: selectedVenue.raw.landmark || "",
        amenities: parseField(selectedVenue.raw.amenities),
        eventTypes: parseField(selectedVenue.raw.eventTypes),
        photos: parseField(selectedVenue.raw.photos),
        videos: (() => {
          try {
            if (!selectedVenue.raw.packages) return [];
            const parsed = typeof selectedVenue.raw.packages === "string"
              ? JSON.parse(selectedVenue.raw.packages)
              : selectedVenue.raw.packages;
            return Array.isArray(parsed?.videos) ? parsed.videos : [];
          } catch {
            return [];
          }
        })(),
      });
    }
  }, [selectedVenue]);

  useEffect(() => {
    fetchVenues();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFilter]);

  useEffect(() => {
    setVisibleCount(30);
  }, [searchQuery, listingFilter, categoryFilter]);

  const filteredVenues = venues.filter(
    (v) => {
      const matchesSearch = 
        v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.ownerEmail.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesListing =
        listingFilter === "All" ||
        (listingFilter === "partydial" && v.stage === "partydial") ||
        (listingFilter === "own" && v.stage === "own") ||
        (listingFilter === "paid" && v.stage === "paid") ||
        (listingFilter === "Expired" && v.isExpired);

      const matchesCategory = (() => {
        if (categoryFilter === "All") return true;
        const catLower = categoryFilter.toLowerCase();
        const typeMatch = String(v.venueType || "").toLowerCase().includes(catLower);
        let evMatch = false;
        try {
          const evs = Array.isArray(v.raw?.eventTypes)
            ? v.raw.eventTypes
            : JSON.parse(v.raw?.eventTypes || "[]");
          if (Array.isArray(evs)) {
            evMatch = evs.some((ev: string) => String(ev).toLowerCase().includes(catLower));
          }
        } catch {}
        return typeMatch || evMatch;
      })();

      if (!matchesSearch || !matchesListing || !matchesCategory) return false;

      // Role-based Access Logic
      const userRole = currentUser?.prefs?.role;
      if (userRole === "Super Admin") return true;

      let assignedVenues: string[] = [];
      try {
        const rawAssigned = currentUser?.prefs?.assignedVenues;
        const parsed = Array.isArray(rawAssigned) ? rawAssigned : JSON.parse(rawAssigned || "[]");
        if (Array.isArray(parsed)) assignedVenues = parsed;
      } catch {
        assignedVenues = [];
      }
      const hasDirectAccess = assignedVenues.includes(v.id);
      
      // If the user has explicitly assigned venues, restrict them strictly to those venues
      if (assignedVenues.length > 0) return hasDirectAccess;

      const userCity = currentUser?.prefs?.city;
      const userState = currentUser?.prefs?.state;
      const hasTerritorialAccess = (userCity && v.city === userCity) || (userState && v.state === userState);

      return hasTerritorialAccess;
    }
  );

  return (
    <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={cn(
              "fixed top-6 right-6 z-[200] px-6 py-4 rounded-2xl text-white text-sm font-bold shadow-2xl flex items-center gap-3",
              toast.type === "success" ? "bg-emerald-500" : "bg-rose-500"
            )}
          >
            {toast.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl grad-purple flex items-center justify-center text-white shadow-xl shadow-purple-500/20">
            <Building2 size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800 m-0">
              Venue Management
            </h1>
            <p className="text-sm text-slate-400 font-medium mt-1">
              Live partner venues registered on the platform
            </p>
          </div>
        </div>
        <button
          onClick={fetchVenues}
          className="px-6 py-3 grad-purple text-white rounded-xl font-bold text-sm shadow-lg shadow-purple-500/25 hover:scale-[1.02] transition-all flex items-center gap-2 active:scale-95"
        >
          <RefreshCw size={16} />
          <span>Refresh</span>
        </button>
      </div>

      {/* 3-Stage Shortlisting Bar + Search */}
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              key: "All" as const,
              label: "All Venues",
              sub: "Complete directory",
              count: venues.length,
              activeCls: "bg-slate-900 text-white border-slate-900",
              dotCls: "bg-slate-400",
            },
            {
              key: "partydial" as const,
              label: "Listed by PartyDial",
              sub: "Admin imported / curated",
              count: venues.filter((v) => v.stage === "partydial").length,
              activeCls: "bg-indigo-600 text-white border-indigo-600",
              dotCls: "bg-indigo-500",
            },
            {
              key: "own" as const,
              label: "Listed by Own",
              sub: "Owner registered (Free)",
              count: venues.filter((v) => v.stage === "own").length,
              activeCls: "bg-amber-600 text-white border-amber-600",
              dotCls: "bg-amber-500",
            },
            {
              key: "paid" as const,
              label: "Paid Partner",
              sub: "Active subscription plan",
              count: venues.filter((v) => v.stage === "paid").length,
              activeCls: "bg-emerald-600 text-white border-emerald-600",
              dotCls: "bg-emerald-500",
            },
            {
              key: "Expired" as const,
              label: "Expired",
              sub: "Renewal pending",
              count: venues.filter((v) => v.isExpired).length,
              activeCls: "bg-rose-600 text-white border-rose-600",
              dotCls: "bg-rose-500",
            },
          ].map((stageTab) => {
            const isActive = listingFilter === stageTab.key;
            return (
              <button
                key={stageTab.key}
                type="button"
                onClick={() => setListingFilter(stageTab.key)}
                className={cn(
                  "p-3.5 rounded-2xl border text-left transition-all cursor-pointer shadow-sm",
                  isActive
                    ? stageTab.activeCls
                    : "bg-white border-slate-100 hover:border-slate-200 text-slate-800"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black tracking-tight">
                    <span className={cn("w-2 h-2 rounded-full", isActive ? "bg-white" : stageTab.dotCls)} />
                    {stageTab.label}
                  </span>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[11px] font-black",
                      isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"
                    )}
                  >
                    {stageTab.count}
                  </span>
                </div>
                <p className={cn("text-[10px] mt-1 font-medium", isActive ? "text-white/80" : "text-slate-400")}>
                  {stageTab.sub}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="flex-1 relative flex items-center">
            <input
              type="text"
              placeholder="Search by venue name, city, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-100 rounded-xl px-4 py-3 pl-12 text-sm font-semibold shadow-sm outline-none focus:border-[#b66dff] transition-all"
            />
            <Search size={18} className="absolute left-4 text-slate-400" />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-white border border-slate-100 rounded-xl px-3.5 py-3 text-xs font-medium text-slate-700 shadow-sm outline-none focus:border-[#b66dff]"
          >
            <option value="All">All Venue &amp; Event Categories</option>
            <optgroup label="Venue Categories">
              {venueCategoriesList.map((vc) => (
                <option key={vc} value={vc}>{vc}</option>
              ))}
            </optgroup>
            <optgroup label="Event Categories">
              {eventTypesList.map((ec) => (
                <option key={ec} value={ec}>{ec}</option>
              ))}
            </optgroup>
          </select>
          <div className="shrink-0 bg-white border border-slate-100 rounded-xl flex items-center justify-center gap-2 px-4 py-3 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-[#b66dff] animate-pulse" />
            <span className="text-xs font-semibold text-slate-800">{filteredVenues.length}</span>
            <span className="text-[10px] font-light text-slate-400">venues shown</span>
          </div>
        </div>
      </div>

      {/* Venue List */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-20 text-center flex flex-col items-center gap-3">
            <RefreshCw size={24} className="animate-spin text-[#b66dff]" />
            <p className="text-xs font-semibold text-slate-400 tracking-widest uppercase">
              Loading Venues...
            </p>
          </div>
        ) : error ? (
          <div className="py-20 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-400">
              <AlertCircle size={32} />
            </div>
            <p className="text-sm font-bold text-slate-500">{error}</p>
            <button
              onClick={fetchVenues}
              className="px-6 py-3 bg-[#b66dff] text-white rounded-xl text-sm font-bold hover:bg-purple-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : filteredVenues.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-300">
              <Building2 size={32} />
            </div>
            <p className="text-sm font-bold text-slate-400">
              {searchQuery
                ? "No venues match your search."
                : "No venues have completed onboarding yet."}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="text-[#b66dff] text-xs font-bold underline"
              >
                Clear Search
              </button>
            )}
          </div>
        ) : (
          <>
          {filteredVenues.slice(0, visibleCount).map((venue) => (
            <div
              key={venue.id}
              className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-50 shadow-sm hover:shadow-md transition-shadow group"
            >
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 sm:gap-6">
                {/* Avatar + Info */}
                <div className="flex items-center gap-3.5 sm:gap-5 min-w-0 w-full lg:w-auto">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl grad-brand text-white flex items-center justify-center font-black text-xl sm:text-2xl shadow-lg shadow-purple-500/10 shrink-0 overflow-hidden relative">
                    {venue.logo ? (
                      <img src={venue.logo} alt={venue.name} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                    ) : (
                      venue.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-slate-800 m-0">
                        {venue.name}
                      </h3>
                      {venue.isVerified ? (
                        <ShieldCheck
                          size={16}
                          className="text-[#b66dff]"
                        />
                      ) : (
                        <ShieldAlert
                          size={16}
                          className="text-amber-400"
                        />
                      )}
                      {venue.onboardingComplete ? (
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 text-[9px] font-black uppercase tracking-widest rounded">
                          Onboarded
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-600 border border-amber-100 text-[9px] font-black uppercase tracking-widest rounded flex items-center gap-1">
                          <Clock size={9} /> Pending
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 mt-2">
                      <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                        <MapPin size={12} className="text-[#b66dff]" />
                        {venue.city}
                        {venue.state && `, ${venue.state}`}
                        {venue.pincode && ` - ${venue.pincode}`}
                      </span>
                      <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                        <Phone size={12} />
                        {venue.contactNumber}
                      </span>
                      <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                        <Mail size={12} />
                        {venue.ownerEmail}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 mt-3">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border",
                          venue.stage === "paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : venue.stage === "own"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-indigo-50 text-indigo-700 border-indigo-200"
                        )}
                      >
                        {venue.stage === "paid"
                          ? "Paid Partner"
                          : venue.stage === "own"
                            ? "Listed by Own"
                            : "Listed by PartyDial"}
                      </span>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded text-[9px] font-black uppercase tracking-widest border",
                          venue.isExpired
                            ? "bg-rose-50 text-rose-600 border-rose-200"
                            : venue.subscriptionPlan === "free"
                               ? "bg-slate-50 text-slate-600 border-slate-200"
                               : venue.hasActivePlan
                                  ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                                  : "bg-slate-50 text-slate-400 border-slate-100"
                        )}
                      >
                        {venue.isExpired 
                          ? `Expired (${venue.subscriptionPlan && venue.subscriptionPlan !== "None" ? venue.subscriptionPlan : "Plan"})`
                          : venue.subscriptionPlan === "free" 
                              ? "Free Listing" 
                              : (venue.subscriptionPlan === "None" || !venue.subscriptionPlan ? "No Plan" : venue.subscriptionPlan)}
                      </span>
                      {venue.hasActivePlan && !venue.isExpired && (
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border",
                            isBelow100PlanString(venue.subscriptionPlan)
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-purple-50 text-purple-700 border-purple-200"
                          )}
                        >
                          {isBelow100PlanString(venue.subscriptionPlan) ? "<100 PAX • No Weddings" : ">100 PAX • Incl. Weddings"}
                        </span>
                      )}
                      <span className="px-2 py-0.5 bg-violet-50 text-violet-600 border border-violet-100 rounded text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                        <TrendingUp size={10} /> {venue.totalLeads} Leads
                      </span>
                      {venue.venueType && venue.venueType.split(",").map((cat: string) => cat.trim()).filter(Boolean).map((cat: string) => (
                        <span key={cat} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-medium">
                          {cat}
                        </span>
                      ))}
                      {venue.capacity > 0 && (
                        <span className="text-[10px] font-bold text-slate-400">
                          · {venue.capacity} PAX
                        </span>
                      )}
                      {(() => {
                        let evList: string[] = [];
                        try {
                          evList = Array.isArray(venue.raw?.eventTypes)
                            ? venue.raw.eventTypes
                            : JSON.parse(venue.raw?.eventTypes || "[]");
                        } catch {}
                        if (!Array.isArray(evList) || evList.length === 0) return null;
                        return (
                          <>
                            {evList.slice(0, 3).map((ev: string) => (
                              <span key={ev} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded text-[9px] font-medium">
                                {ev}
                              </span>
                            ))}
                            {evList.length > 3 && (
                              <span className="text-[10px] text-slate-400 font-medium">
                                +{evList.length - 3} more
                              </span>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPartnerAccessTarget({
                        id: venue.id,
                        name: venue.name,
                        city: venue.city,
                        capacity: venue.capacity,
                        ownerEmail: venue.ownerEmail,
                        ownerName: venue.raw?.ownerName,
                        stage: venue.stage,
                        currentPlanName: venue.hasActivePlan ? venue.subscriptionPlan : undefined,
                      });
                    }}
                    className={cn(
                      "px-3.5 py-2.5 rounded-xl text-[11px] font-medium inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer",
                      venue.stage === "partydial"
                        ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                        : "bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200"
                    )}
                    title={
                      venue.stage === "partydial"
                        ? "Create partner login credentials and auto-send email"
                        : "Change partner email ID, reset password, or resend login email"
                    }
                  >
                    <KeyRound size={14} />
                    <span>{venue.stage === "partydial" ? "Give Partner Access" : "Update Partner Login"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenGrantModal(venue);
                    }}
                    className={cn(
                      "px-3.5 py-2.5 rounded-xl text-[11px] font-medium inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer",
                      venue.stage === "paid"
                        ? "bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200"
                        : "bg-emerald-600 hover:bg-emerald-700 text-white"
                    )}
                    title={
                      venue.stage === "paid"
                        ? "Change subscription plan, extend days, or revoke access"
                        : "Grant access and promote to Paid Partner"
                    }
                  >
                    <Crown size={14} />
                    <span>{venue.stage === "paid" ? "Change Plan" : "Make Paid Partner"}</span>
                  </button>
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      const endpoint = venue.isVerified ? 'reject' : 'approve';
                      try {
                        const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
  const base = rawBase.replace(/\/+$/, "");
  const serverUrl = base.endsWith("/api") ? base : `${base}/api`;
                        const res = await fetch(`${serverUrl}/venues/${venue.id}/${endpoint}`, { method: 'PATCH' });
                        if (res.ok) fetchVenues();
                      } catch (err) { console.error("Toggle failed", err); }
                    }}
                    className={cn(
                      "p-3 rounded-xl transition-all shadow-sm",
                      venue.isVerified 
                        ? "bg-emerald-50 text-emerald-600 hover:bg-rose-50 hover:text-rose-600" 
                        : "bg-amber-50 text-amber-600 hover:bg-emerald-50 hover:text-emerald-600"
                    )}
                    title={venue.isVerified ? "Deactivate / Hide Profile" : "Approve / Show Profile"}
                  >
                    {venue.isVerified ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
                  </button>
                  <button
                    onClick={() => setSelectedVenue(venue)}
                    className="p-3 rounded-xl bg-slate-50 text-[#b66dff] hover:bg-[#b66dff] hover:text-white transition-all shadow-sm"
                    title="View Details"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => setVenueToDelete(venue)}
                    className="p-3 rounded-xl bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all shadow-sm cursor-pointer"
                    title="Delete Venue"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {filteredVenues.length > visibleCount && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 30)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium shadow-sm"
              >
                Show Next 30 ({filteredVenues.length - visibleCount} remaining)
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredVenues.length)}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium"
              >
                Show All ({filteredVenues.length})
              </button>
            </div>
          )}
          </>
        )}
      </div>

      {/* Venue Detail Drawer */}
      <AnimatePresence>
        {selectedVenue && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedVenue(null)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, x: "-50%", y: "-50%" }}
              animate={{ opacity: 1, scale: 1, x: "-50%", y: "-50%" }}
              exit={{ opacity: 0, scale: 0.95, x: "-50%", y: "-50%" }}
              className="fixed top-1/2 left-1/2 w-[90vw] max-w-3xl h-[85vh] bg-white rounded-3xl z-[101] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto flex flex-col">
              {/* Drawer Header */}
              <div className="p-8 border-b border-slate-50 flex items-center justify-between sticky top-0 bg-white z-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl grad-brand text-white flex items-center justify-center font-black text-xl">
                    {selectedVenue.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-base font-black text-slate-800">
                      {isEditing ? `Editing: ${selectedVenue.name}` : selectedVenue.name}
                    </h2>
                    <p className="text-xs text-slate-400 font-medium">
                      {selectedVenue.city}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="px-4 py-2 bg-purple-50 text-[#b66dff] rounded-lg text-xs font-black uppercase tracking-widest hover:bg-[#b66dff] hover:text-white transition-all"
                    >
                      Edit Profile
                    </button>
                  )}
                  <button
                    onClick={() => { setSelectedVenue(null); setIsEditing(false); }}
                    className="p-2 hover:bg-slate-50 rounded-full transition-colors"
                  >
                    <XCircle size={22} className="text-slate-300" />
                  </button>
                </div>
              </div>

              {/* Drawer Body */}
              <div className="p-8 space-y-6">
                {isEditing ? (
                  <form onSubmit={handleUpdate} className="space-y-6 pb-20">
                    <div className="grid grid-cols-1 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Venue Name</label>
                        <input 
                          type="text" 
                          value={editForm.venueName} 
                          onChange={e => setEditForm({...editForm, venueName: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none focus:border-[#b66dff]"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Description</label>
                        <textarea 
                          rows={4}
                          value={editForm.description} 
                          onChange={e => setEditForm({...editForm, description: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none focus:border-[#b66dff]"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                            Venue Categories (Select One or Multiple)
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {Array.from(
                              new Set([
                                ...venueCategoriesList,
                                ...String(editForm.venueType || "")
                                  .split(",")
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              ])
                            ).map((cat) => {
                              const currentCats = String(editForm.venueType || "")
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean);
                              const isSelected = currentCats.some((c) => c.toLowerCase() === cat.toLowerCase());
                              return (
                                <button
                                  key={cat}
                                  type="button"
                                  onClick={() => {
                                    const next = isSelected
                                      ? currentCats.filter((c) => c.toLowerCase() !== cat.toLowerCase())
                                      : [...currentCats, cat];
                                    setEditForm({ ...editForm, venueType: next.join(", ") || "Banquet Hall" });
                                  }}
                                  className={cn(
                                    "px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-all",
                                    isSelected
                                      ? "bg-slate-900 border-slate-900 text-white"
                                      : "bg-white border-slate-200 text-slate-600 hover:border-purple-300"
                                  )}
                                >
                                  {cat}
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex gap-2 pt-1">
                            <input
                              type="text"
                              value={customVenueCategory}
                              onChange={(e) => setCustomVenueCategory(e.target.value)}
                              placeholder="Add custom venue category..."
                              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#b66dff]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = customVenueCategory.trim();
                                if (!trimmed) return;
                                const currentCats = String(editForm.venueType || "")
                                  .split(",")
                                  .map((s) => s.trim())
                                  .filter(Boolean);
                                if (!currentCats.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
                                  setEditForm({ ...editForm, venueType: [...currentCats, trimmed].join(", ") });
                                }
                                setCustomVenueCategory("");
                              }}
                              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-medium"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">City</label>
                            <input
                              type="text"
                              value={editForm.city || ""}
                              onChange={e => setEditForm({ ...editForm, city: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-medium outline-none focus:border-[#b66dff]"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Contact Phone</label>
                            <input
                              type="text"
                              value={editForm.contactNumber || ""}
                              onChange={e => setEditForm({ ...editForm, contactNumber: e.target.value })}
                              placeholder="10-digit mobile number"
                              className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-medium outline-none focus:border-[#b66dff]"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Capacity (PAX)</label>
                            <input 
                              type="number" 
                              value={editForm.capacity} 
                              onChange={e => setEditForm({...editForm, capacity: e.target.value})}
                              className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-medium outline-none focus:border-[#b66dff]"
                            />
                          </div>
                        </div>
                      </div>


                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">City</label>
                          <input 
                            type="text" 
                            value={editForm.city} 
                            onChange={e => setEditForm({...editForm, city: e.target.value})}
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none focus:border-[#b66dff]"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">State</label>
                          <input 
                            type="text" 
                            value={editForm.state} 
                            onChange={e => setEditForm({...editForm, state: e.target.value})}
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none focus:border-[#b66dff]"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Pincode</label>
                          <input 
                            type="text" 
                            value={editForm.pincode} 
                            onChange={e => setEditForm({...editForm, pincode: e.target.value})}
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none focus:border-[#b66dff]"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Key Landmark</label>
                        <input 
                          type="text" 
                          value={editForm.landmark} 
                          onChange={e => setEditForm({...editForm, landmark: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none focus:border-[#b66dff]"
                          placeholder="e.g. Near City Center Mall"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Contact Number</label>
                          <input 
                            type="text" 
                            value={editForm.contactNumber} 
                            onChange={e => setEditForm({...editForm, contactNumber: e.target.value})}
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none focus:border-[#b66dff]"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Contact Email</label>
                          <input 
                            type="email" 
                            value={editForm.contactEmail} 
                            onChange={e => setEditForm({...editForm, contactEmail: e.target.value})}
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm font-bold outline-none focus:border-[#b66dff]"
                          />
                        </div>
                      </div>


                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Amenities & Services</label>
                        <div className="flex flex-wrap gap-2">
                          {amenitiesList.map(amenity => {
                            const isSelected = editForm.amenities.includes(amenity.id);
                            return (
                              <button
                                key={amenity.id}
                                type="button"
                                onClick={() => {
                                  const newAmenities = isSelected 
                                    ? editForm.amenities.filter((a: string) => a !== amenity.id)
                                    : [...editForm.amenities, amenity.id];
                                  setEditForm({ ...editForm, amenities: newAmenities });
                                }}
                                className={cn(
                                  "px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all flex items-center gap-1.5",
                                  isSelected 
                                    ? "bg-slate-900 border-slate-900 text-white shadow-md" 
                                    : "bg-white border-slate-100 text-slate-500 hover:border-purple-300"
                                )}
                              >
                                {amenity.icon && <amenity.icon size={12} />}
                                {amenity.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Event Types Hosted</label>
                        <div className="flex flex-wrap gap-2">
                          {eventTypesList.map(type => {
                            const isSelected = editForm.eventTypes.includes(type);
                            return (
                              <button
                                key={type}
                                type="button"
                                onClick={() => {
                                  const newTypes = isSelected 
                                    ? editForm.eventTypes.filter((t: string) => t !== type)
                                    : [...editForm.eventTypes, type];
                                  setEditForm({ ...editForm, eventTypes: newTypes });
                                }}
                                className={cn(
                                  "px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all flex items-center gap-1.5",
                                  isSelected 
                                    ? "bg-[#b66dff] border-[#b66dff] text-white shadow-md" 
                                    : "bg-white border-slate-100 text-slate-400 hover:border-purple-300"
                                )}
                              >
                                {getEventIcon(type)}
                                {type}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Image Gallery</label>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          {(editForm.photos || []).map((photoObj: any, idx: number) => {
                            const photoUrl = typeof photoObj === 'string' ? getAppwriteImageUrl(photoObj) : getAppwriteImageUrl(photoObj.id || photoObj.$id || photoObj);
                            return (
                            <div key={idx} className="relative group/img aspect-video rounded-xl overflow-hidden border border-slate-100 shadow-sm">
                              <img src={photoUrl || ''} alt={`Venue ${idx}`} className="w-full h-full object-cover" />
                              <button 
                                type="button"
                                onClick={() => {
                                  const newPhotos = editForm.photos.filter((_: any, i: number) => i !== idx);
                                  setEditForm({ ...editForm, photos: newPhotos });
                                }}
                                className="absolute top-2 right-2 p-1.5 bg-rose-500 text-white rounded-lg opacity-0 group-hover/img:opacity-100 transition-all shadow-lg"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          );
                          })}
                        </div>
                        <div className="flex gap-2">
                          <input 
                            type="file" 
                            accept="image/*"
                            multiple
                            disabled={updating}
                            onChange={async (e) => {
                              const files = e.target.files;
                              if (!files || files.length === 0) return;
                              setUpdating(true);
                              try {
                                const { storage, STORAGE_BUCKET_ID, ID } = await import('@/lib/appwrite');
                                const newPhotos = [...(editForm.photos || [])];
                                for (let i = 0; i < files.length; i++) {
                                  const uploaded = await storage.createFile(STORAGE_BUCKET_ID, ID.unique(), files[i]);
                                  newPhotos.push({ id: uploaded.$id, category: 'All Photos' });
                                }
                                setEditForm({ ...editForm, photos: newPhotos });
                              } catch (err) {
                                console.error('Upload failed', err);
                                alert('Failed to upload image(s)');
                              } finally {
                                setUpdating(false);
                                e.target.value = '';
                              }
                            }}
                            className="flex-1 bg-slate-50 border border-slate-100 rounded-xl p-2 text-sm font-bold outline-none focus:border-[#b66dff] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-purple-50 file:text-[#b66dff] hover:file:bg-purple-100 transition-all cursor-pointer disabled:opacity-50"
                          />
                        </div>
                      </div>

                      <div className="space-y-3 pt-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">YouTube Videos (Optional)</label>
                            <p className="text-[11px] text-slate-400 mt-0.5">Shown on the venue page only when at least one valid YouTube link is added.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setEditForm({ ...editForm, videos: [...(editForm.videos || []), ""] })}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                          >
                            <Plus size={13} /> Add Video
                          </button>
                        </div>
                        <div className="space-y-2.5">
                          {(editForm.videos || []).length === 0 ? (
                            <div className="text-xs text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-xl p-4 text-center">
                              No YouTube video links added yet.
                            </div>
                          ) : (
                            (editForm.videos || []).map((vid: string, vIdx: number) => (
                              <div key={vIdx} className="flex items-center gap-2">
                                <div className="relative flex-1">
                                  <Video className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                                  <input
                                    type="url"
                                    value={vid}
                                    onChange={(e) => {
                                      const nextVideos = [...(editForm.videos || [])];
                                      nextVideos[vIdx] = e.target.value;
                                      setEditForm({ ...editForm, videos: nextVideos });
                                    }}
                                    placeholder="https://www.youtube.com/watch?v=..."
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 text-xs font-medium outline-none focus:bg-white focus:border-[#b66dff]"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextVideos = (editForm.videos || []).filter((_: string, i: number) => i !== vIdx);
                                    setEditForm({ ...editForm, videos: nextVideos });
                                  }}
                                  className="p-2.5 bg-rose-50 text-rose-600 hover:bg-rose-500 hover:text-white rounded-xl transition-colors"
                                  title="Remove video"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="fixed bottom-0 right-0 w-full max-w-xl p-6 bg-white border-t border-slate-100 flex gap-3 z-20">
                      <button 
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-xl font-black text-xs uppercase tracking-widest"
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit" 
                        disabled={updating}
                        className="flex-[2] py-4 grad-brand text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2"
                      >
                        {updating ? "Processing..." : "Save Venue Profile"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    {/* Status badges */}
                <div className="flex flex-wrap gap-2">
                  <span
                    className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-black uppercase border",
                      selectedVenue.stage === "paid"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : selectedVenue.stage === "own"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-indigo-50 text-indigo-700 border-indigo-200"
                    )}
                  >
                    {selectedVenue.stage === "paid"
                      ? "Stage: Paid Partner"
                      : selectedVenue.stage === "own"
                        ? "Stage: Listed by Own"
                        : "Stage: Listed by PartyDial"}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPartnerAccessTarget({
                        id: selectedVenue.id,
                        name: selectedVenue.name,
                        city: selectedVenue.city,
                        capacity: selectedVenue.capacity,
                        ownerEmail: selectedVenue.ownerEmail,
                        ownerName: selectedVenue.raw?.ownerName,
                        stage: selectedVenue.stage,
                        currentPlanName: selectedVenue.hasActivePlan ? selectedVenue.subscriptionPlan : undefined,
                      })
                    }
                    className="px-3.5 py-1 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-medium uppercase inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <KeyRound size={11} />
                    {selectedVenue.stage === "partydial"
                      ? "Give Partner Login & Email"
                      : "Change Partner Login / Password"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenGrantModal(selectedVenue)}
                    className="px-3.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-medium uppercase inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Crown size={11} />
                    {selectedVenue.stage === "paid" ? "Change Paid Plan" : "Make Paid Partner"}
                  </button>
                  {selectedVenue.stage === "paid" && (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleRevokePaidAccess(selectedVenue)}
                      className="px-3 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[10px] font-medium uppercase cursor-pointer transition-colors"
                    >
                      Revoke Paid Access
                    </button>
                  )}
                  <span
                    className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-black uppercase border",
                      selectedVenue.isVerified
                        ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                        : "bg-amber-50 text-amber-600 border-amber-100"
                    )}
                  >
                    {selectedVenue.isVerified ? "✓ Verified" : "⚠ Unverified"}
                  </span>
                  <span
                    className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-black uppercase border",
                      selectedVenue.isExpired
                        ? "bg-rose-50 text-rose-600 border-rose-200"
                        : selectedVenue.hasActivePlan
                          ? "bg-purple-50 text-[#b66dff] border-purple-100"
                          : "bg-slate-50 text-slate-400 border-slate-100"
                    )}
                  >
                    {selectedVenue.isExpired
                      ? `Expired (${selectedVenue.subscriptionPlan || "Plan"})`
                      : selectedVenue.hasActivePlan
                        ? selectedVenue.subscriptionPlan
                        : "Free Plan"}
                  </span>
                  <span
                    className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-black uppercase border",
                      selectedVenue.onboardingComplete
                        ? "bg-blue-50 text-blue-600 border-blue-100"
                        : "bg-orange-50 text-orange-600 border-orange-100"
                    )}
                  >
                    {selectedVenue.onboardingComplete
                      ? "✓ Onboarded"
                      : "⏳ Onboarding Pending"}
                  </span>
                  <button
                    onClick={async () => {
                      const endpoint = selectedVenue.isVerified ? 'reject' : 'approve';
                      setUpdating(true);
                      try {
                        const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
  const base = rawBase.replace(/\/+$/, "");
  const serverUrl = base.endsWith("/api") ? base : `${base}/api`;
                        const res = await fetch(`${serverUrl}/venues/${selectedVenue.id}/${endpoint}`, { method: 'PATCH' });
                        if (res.ok) {
                          const result = await res.json();
                          setVenues(prev => prev.map(v => v.id === selectedVenue.id ? mapDoc(result.data) : v));
                          setSelectedVenue(mapDoc(result.data));
                        }
                      } catch (err) { console.error("Toggle failed", err); }
                      finally { setUpdating(false); }
                    }}
                    disabled={updating}
                    className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-black uppercase border transition-all active:scale-95",
                      selectedVenue.isVerified
                        ? "bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-600 hover:text-white"
                        : "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-500/20"
                    )}
                  >
                    {updating ? "Processing..." : selectedVenue.isVerified ? "Remove Permission" : "Grant Approval"}
                  </button>
                </div>

                {/* Key Details */}
                <div className="bg-slate-50 rounded-2xl p-6 space-y-4">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Venue Details
                  </h4>
                  <DetailRow label="City" value={selectedVenue.city} />
                  {selectedVenue.state && (
                    <DetailRow label="State" value={selectedVenue.state} />
                  )}
                  {selectedVenue.pincode && (
                    <DetailRow label="Pincode" value={selectedVenue.pincode} />
                  )}
                  <DetailRow
                    label="Venue Type"
                    value={selectedVenue.venueType}
                  />
                  {selectedVenue.capacity > 0 && (
                    <DetailRow
                      label="Capacity"
                      value={`${selectedVenue.capacity} PAX`}
                    />
                  )}
                  <DetailRow
                    label="Contact"
                    value={selectedVenue.contactNumber}
                  />
                  <DetailRow label="Email" value={selectedVenue.ownerEmail} />
                  <DetailRow
                    label="Leads"
                    value={`${selectedVenue.totalLeads} Total`}
                  />
                  {selectedVenue.subscriptionExpiry && (
                    <DetailRow
                      label="Subscription Expiry"
                      value={new Date(selectedVenue.subscriptionExpiry).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                      })}
                    />
                  )}
                  {selectedVenue.raw.landmark && (
                    <DetailRow label="Landmark" value={selectedVenue.raw.landmark} />
                  )}
                  {selectedVenue.raw.pricing && (
                    <DetailRow label="Pricing" value={selectedVenue.raw.pricing} />
                  )}
                </div>

                {/* Amenities & Event Types Preview */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Amenities & Services
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {parseField(selectedVenue.raw.amenities).length > 0 ? (
                      parseField(selectedVenue.raw.amenities).map((a: string) => {
                        const amenityObj = amenitiesList.find(al => al.id === a);
                        return (
                          <span key={a} className="px-2 py-1 bg-white border border-slate-100 rounded-lg text-[10px] font-bold text-slate-500 flex items-center gap-1.5">
                            {amenityObj?.icon && <amenityObj.icon size={12} />}
                            {amenityObj?.name || a}
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-xs  text-slate-300">None specified</span>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Events Hosted
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {parseField(selectedVenue.raw.eventTypes).length > 0 ? (
                      parseField(selectedVenue.raw.eventTypes).map((e: string) => (
                        <span key={e} className="px-2 py-1 bg-purple-50 text-[#b66dff] border border-purple-100 rounded-lg text-[10px] font-bold flex items-center gap-1.5">
                          {getEventIcon(e)}
                          {e}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs  text-slate-300">None specified</span>
                    )}
                  </div>
                </div>

                {/* Raw Data Accordion */}
                <details className="bg-slate-900 rounded-2xl p-6 text-white">
                  <summary className="text-[10px] font-black uppercase tracking-widest text-slate-400 cursor-pointer">
                    Raw Appwrite Document
                  </summary>
                  <pre className="text-[10px] text-emerald-400 mt-4 overflow-auto max-h-80 leading-relaxed">
                    {JSON.stringify(selectedVenue.raw, null, 2)}
                  </pre>
                </details>
              </>
            )}
            </div>
          </div>
        </motion.div>
      </>
    )}
  </AnimatePresence>

  {/* Delete Confirmation Modal */}
  <AnimatePresence>
    {venueToDelete && (
      <>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !deleting && setVenueToDelete(null)}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[150]"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, x: "-50%", y: "-50%" }}
          animate={{ opacity: 1, scale: 1, x: "-50%", y: "-50%" }}
          exit={{ opacity: 0, scale: 0.95, x: "-50%", y: "-50%" }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="fixed top-1/2 left-1/2 w-[92vw] max-w-md bg-white rounded-3xl p-6 sm:p-7 shadow-2xl z-[151] border border-slate-100"
        >
          <div className="flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mb-4 shadow-sm border border-rose-100/60">
              <Trash2 size={26} />
            </div>

            <h3 className="text-xl font-semibold text-slate-800 tracking-tight mb-2">
              Delete Venue?
            </h3>

            <p className="text-sm font-light text-slate-500 leading-relaxed mb-6">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-slate-700">{venueToDelete.name}</span>
              {venueToDelete.city && venueToDelete.city !== "—" ? ` (${venueToDelete.city})` : ""}? 
              This will remove all associated profiles and data. This action cannot be undone.
            </p>

            <div className="flex items-center gap-3 w-full">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setVenueToDelete(null)}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteVenue}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-rose-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {deleting ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    <span>Confirm Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </>
    )}
  </AnimatePresence>

  {/* Grant Access / Convert to Paid Partner Modal */}
  <AnimatePresence>
    {accessVenue && (
      <div className="fixed inset-0 z-[160] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !grantingAccess && setAccessVenue(null)}
          className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          className="relative w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-5"
        >
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Crown size={22} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 m-0">
                  {accessVenue.stage === "paid" ? "Change Paid Partner Plan" : "Make Paid Partner"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {accessVenue.name} • {accessVenue.city} ({accessVenue.capacity || 0} PAX)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAccessVenue(null)}
              className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleGrantPaidPartner} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Select Subscription Plan Preset
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PARTYDIAL_PLANS.map((plan) => {
                  const active = grantForm.planName === plan.name;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() =>
                        setGrantForm((prev) => ({
                          ...prev,
                          planName: plan.name,
                          days: String(plan.durationDays),
                        }))
                      }
                      className={cn(
                        "p-2.5 rounded-xl border text-left transition-all cursor-pointer",
                        active
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800"
                      )}
                    >
                      <div className="text-xs font-bold">{plan.shortLabel}</div>
                      <div className={cn("text-[10px] mt-0.5", active ? "text-slate-300" : "text-slate-500")}>
                        ₹{plan.totalPrice.toLocaleString("en-IN")} (₹{plan.monthlyRate.toLocaleString("en-IN")}/mo) •{" "}
                        {plan.excludesWeddingLeads ? "No Weddings" : "Incl. Weddings"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Validity Days
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={grantForm.days}
                  onChange={(e) => setGrantForm((prev) => ({ ...prev, days: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Start Date
                </label>
                <div className="relative">
                  <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    required
                    value={grantForm.startDate}
                    onChange={(e) => setGrantForm((prev) => ({ ...prev, startDate: e.target.value }))}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Assigned Plan Label
              </label>
              <input
                type="text"
                required
                value={grantForm.planName}
                onChange={(e) => setGrantForm((prev) => ({ ...prev, planName: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={grantingAccess}
                onClick={() => setAccessVenue(null)}
                className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={grantingAccess}
                className="flex-[2] py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {grantingAccess ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Activating...</span>
                  </>
                ) : (
                  <>
                    <Crown size={14} />
                    <span>{accessVenue.stage === "paid" ? "Update Paid Partner Plan" : "Confirm Paid Partner Access"}</span>
                  </>
                )}
              </button>
            </div>
            {accessVenue.stage === "paid" && (
              <button
                type="button"
                disabled={grantingAccess}
                onClick={async () => {
                  const target = accessVenue;
                  setAccessVenue(null);
                  await handleRevokePaidAccess(target);
                }}
                className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-medium transition-colors"
              >
                Revoke Paid Access (Move back to Listed by Own / Inactive)
              </button>
            )}
          </form>
        </motion.div>
      </div>
    )}
  </AnimatePresence>

  <GrantPartnerAccessModal
    venue={partnerAccessTarget}
    onClose={() => setPartnerAccessTarget(null)}
    onSuccess={async (updatedDoc, msg) => {
      showToast(`✓ ${msg}`, "success");
      await fetchVenues();
      if (selectedVenue && updatedDoc && selectedVenue.id === updatedDoc.$id) {
        setSelectedVenue(mapDoc(updatedDoc));
      }
    }}
  />
</div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
        {label}
      </span>
      <span className="text-sm font-bold text-slate-700 text-right max-w-[60%] truncate">
        {value || "—"}
      </span>
    </div>
  );
}

function parseField(val: any) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch (e) {
    if (typeof val === 'string') {
        return val.split(",").map((s: string) => s.trim()).filter((s: string) => s !== "");
    }
    return [];
  }
}

export default function VenueManagement() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Synchronizing Environment...</p>
        </div>
      }
    >
      <VenueManagementContent />
    </Suspense>
  );
}
