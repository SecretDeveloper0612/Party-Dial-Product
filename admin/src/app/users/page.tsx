'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Search,
  Plus,
  Edit2,
  Shield,
  UserCheck,
  UserX,
  MapPin,
  Save,
  Check,
  GitBranch,
  LayoutList,
  ChevronRight,
  ChevronDown,
  X,
  Trash2,
  RefreshCw,
  AlertCircle,
  Mail,
  Lock,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type PrimaryRole =
  | 'Super Admin'
  | 'Sales Manager'
  | 'Sales Executive'
  | 'Telecaller'
  | 'SEO & Content'
  | 'Accounts';

type LegacyRole =
  | 'Sales Head'
  | 'Zonal Sales Head'
  | 'State Sales Manager'
  | 'Regional Sales Manager'
  | 'BDM'
  | 'BDE';

type SystemRole = PrimaryRole | LegacyRole | string;

interface LiveUser {
  $id: string;
  name: string;
  email: string;
  status: boolean;
  labels?: string[];
  prefs: {
    role?: string;
    region?: string;
    state?: string;
    city?: string;
    pincode?: string;
    reportingTo?: string;
    moduleAccess?: string;
    assignedVenues?: string;
    status?: string;
  };
  registration: string;
}

interface FormData {
  name: string;
  email: string;
  password: string;
  role: SystemRole;
  state: string;
  city: string;
  reportingTo: string;
  moduleAccess: string[];
  assignedVenues: string[];
  status?: string;
}

const ROLE_CONFIGS: Array<{
  role: PrimaryRole;
  description: string;
  defaultModules: string[];
}> = [
  {
    role: 'Super Admin',
    description: 'Full access to every page, billing, SEO, settings & team controls.',
    defaultModules: ['Dashboard', 'Venues', 'Approvals', 'Leads', 'Billing', 'Users', 'Settings'],
  },
  {
    role: 'Sales Manager',
    description: 'Manages sales team, venues, approvals, CRM pipeline & billing.',
    defaultModules: ['Dashboard', 'Venues', 'Approvals', 'Leads', 'Billing', 'Users'],
  },
  {
    role: 'Sales Executive',
    description: 'Handles Sales CRM leads, customer follow-ups & venue onboarding.',
    defaultModules: ['Dashboard', 'Venues', 'Leads'],
  },
  {
    role: 'Telecaller',
    description: 'Handles Sales CRM inquiries, calls & scheduled follow-ups.',
    defaultModules: ['Dashboard', 'Leads'],
  },
  {
    role: 'SEO & Content',
    description: 'Manages SEO Manager, SEO Blogs & venue pages.',
    defaultModules: ['Dashboard', 'Venues', 'Settings'],
  },
  {
    role: 'Accounts',
    description: 'Manages Quotations & Payment Logs.',
    defaultModules: ['Dashboard', 'Billing'],
  },
];

const ROLE_DEFAULT_MODULES: Record<string, string[]> = {
  'Super Admin': ['Dashboard', 'Venues', 'Approvals', 'Leads', 'Billing', 'Users', 'Settings'],
  'Sales Manager': ['Dashboard', 'Venues', 'Approvals', 'Leads', 'Billing', 'Users'],
  'Sales Executive': ['Dashboard', 'Venues', 'Leads'],
  Telecaller: ['Dashboard', 'Leads'],
  'SEO & Content': ['Dashboard', 'Venues', 'Settings'],
  Accounts: ['Dashboard', 'Billing'],
  // Legacy compatibility presets
  'Sales Head': ['Dashboard', 'Venues', 'Approvals', 'Leads', 'Billing', 'Users'],
  'Zonal Sales Head': ['Dashboard', 'Venues', 'Approvals', 'Leads', 'Users'],
  'State Sales Manager': ['Dashboard', 'Venues', 'Approvals', 'Leads'],
  'Regional Sales Manager': ['Dashboard', 'Venues', 'Leads'],
  BDM: ['Dashboard', 'Venues', 'Leads'],
  BDE: ['Dashboard', 'Venues', 'Leads'],
};

const MODULES = [
  {
    id: 'Dashboard',
    label: 'Dashboard Overview',
    hint: 'Main overview & summary stats',
  },
  {
    id: 'Leads',
    label: 'Sales CRM & Leads',
    hint: 'Sales CRM, Venue Leads & Auto Sets',
  },
  {
    id: 'Venues',
    label: 'Venues & Parties',
    hint: 'Venue Management, Paid Intake & Parties',
  },
  {
    id: 'Approvals',
    label: 'Approve Listings',
    hint: 'Review & approve submitted venues',
  },
  {
    id: 'Billing',
    label: 'Finance & Billing',
    hint: 'Quotations & Payment Logs',
  },
  {
    id: 'Settings',
    label: 'SEO, Blogs, Plans & Support',
    hint: 'SEO Manager, SEO Blogs, Plans & Tickets',
  },
  {
    id: 'Users',
    label: 'Team & Roles',
    hint: 'User Management & Team Structure',
  },
];

const ALL_MODULE_IDS = MODULES.map((m) => m.id);

const INDIAN_STATES = [
  'Uttarakhand',
  'Delhi',
  'Uttar Pradesh',
  'Haryana',
  'Himachal Pradesh',
  'Punjab',
  'Rajasthan',
  'Maharashtra',
  'Karnataka',
  'Gujarat',
  'West Bengal',
  'Tamil Nadu',
  'Telangana',
  'Madhya Pradesh',
  'Bihar',
  'Other',
];

const ROLE_BADGE_STYLES: Record<string, string> = {
  'Super Admin': 'bg-rose-50 text-rose-700 border-rose-200',
  'Sales Manager': 'bg-slate-900 text-white border-slate-900',
  'Sales Head': 'bg-slate-900 text-white border-slate-900',
  'Sales Executive': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  BDM: 'bg-amber-50 text-amber-700 border-amber-200',
  BDE: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Telecaller: 'bg-sky-50 text-sky-700 border-sky-200',
  'SEO & Content': 'bg-purple-50 text-purple-700 border-purple-200',
  Accounts: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

function safeJsonArray(raw?: string, fallback: string[] = []): string[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : fallback;
  } catch {
    return fallback;
  }
}

function getInitials(name: string): string {
  const parts = String(name || 'U').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function sameModules(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

interface HierarchyNodeData extends LiveUser {
  children: HierarchyNodeData[];
}

function HierarchyNode({
  node,
  onEdit,
}: {
  node: HierarchyNodeData;
  onEdit: (u: LiveUser) => void;
}) {
  const [open, setOpen] = useState(true);
  const initials = getInitials(node.name);
  const role = node.prefs?.role || 'Team Member';
  const area = [node.prefs?.city, node.prefs?.state].filter(Boolean).join(', ');

  return (
    <div className="ml-6 border-l border-slate-200 pl-6 relative">
      <div className="absolute left-0 top-7 w-6 h-px bg-slate-200" />
      <div className="py-2.5">
        <div className="bg-white border border-slate-200/80 p-3.5 rounded-xl shadow-xs hover:border-purple-200 hover:shadow-sm transition-all inline-flex items-center gap-3.5 min-w-[290px]">
          <div className="w-9 h-9 rounded-full grad-brand text-white flex items-center justify-center font-medium text-xs shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-slate-900 truncate m-0">{node.name}</p>
              {node.status === false && (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-rose-50 text-rose-600 border border-rose-200">
                  Blocked
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span
                className={cn(
                  'text-[11px] font-medium px-2 py-0.5 rounded-md border',
                  ROLE_BADGE_STYLES[role] || 'bg-slate-100 text-slate-600 border-slate-200'
                )}
              >
                {role}
              </span>
              {area && <span className="text-xs text-slate-500">{area}</span>}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onEdit(node)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#9d50bb] hover:bg-purple-50 transition-colors cursor-pointer"
            title="Edit user"
          >
            <Edit2 size={14} />
          </button>
          {node.children.length > 0 && (
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer"
              aria-label={open ? 'Collapse team' : 'Expand team'}
            >
              {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          )}
        </div>
      </div>
      {open && node.children.length > 0 && (
        <div>
          {node.children.map((child) => (
            <HierarchyNode key={child.$id} node={child} onEdit={onEdit} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function UserRoleManagement() {
  const [users, setUsers] = useState<LiveUser[]>([]);
  const [allVenues, setAllVenues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'blocked'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'hierarchy'>('table');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'create' | 'edit'>('create');
  const [selectedUser, setSelectedUser] = useState<LiveUser | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showVenuePicker, setShowVenuePicker] = useState(false);
  const [venueSearch, setVenueSearch] = useState('');
  const [unlockCreateAutofill, setUnlockCreateAutofill] = useState(false);
  const [saving, setSaving] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<LiveUser | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState<FormData>({
    name: '',
    email: '',
    password: '',
    role: 'Sales Executive',
    state: 'Uttarakhand',
    city: '',
    reportingTo: '',
    moduleAccess: ROLE_DEFAULT_MODULES['Sales Executive'],
    assignedVenues: [],
    status: 'Active',
  });

  const serverUrl = useMemo(() => {
    const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || 'https://api.partydial.com/api';
    const base = rawBase.replace(/\/+$/, '');
    return base.endsWith('/api') ? base : `${base}/api`;
  }, []);

  const showToast = useCallback((msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${serverUrl}/users`, { cache: 'no-store' });
      const result = await res.json();
      if (result.status === 'success') {
        setUsers(result.data || []);
      } else {
        setError(result.message || 'Failed to fetch users');
      }
    } catch {
      setError('Cannot connect to server. Please make sure the backend server is running.');
    } finally {
      setLoading(false);
    }
  }, [serverUrl]);

  const fetchVenues = useCallback(async () => {
    try {
      const res = await fetch(`${serverUrl}/venues`, { cache: 'no-store' });
      const result = await res.json();
      if (result.status === 'success') setAllVenues(result.data || []);
    } catch {
      // non-fatal
    }
  }, [serverUrl]);

  useEffect(() => {
    fetchUsers();
    fetchVenues();
  }, [fetchUsers, fetchVenues]);

  // Show all admin/team accounts (exclude client/vendor-only accounts that have no admin role)
  const teamUsers = useMemo(() => {
    return users.filter((u) => Boolean(u.prefs?.role || u.prefs?.reportingTo));
  }, [users]);

  const distinctRoleOptions = useMemo(() => {
    const primaryNames = ROLE_CONFIGS.map((r) => r.role) as string[];
    const extraRoles = teamUsers
      .map((u) => u.prefs?.role || '')
      .filter((r) => r && !primaryNames.includes(r));
    return Array.from(new Set([...primaryNames, ...extraRoles]));
  }, [teamUsers]);

  const openModal = (type: 'create' | 'edit', user?: LiveUser) => {
    setModalType(type);
    setSelectedUser(user || null);
    setShowPassword(false);
    setVenueSearch('');
    setUnlockCreateAutofill(false);

    if (type === 'edit' && user) {
      const mods = safeJsonArray(user.prefs?.moduleAccess, ['Dashboard']);
      const assigned = safeJsonArray(user.prefs?.assignedVenues, []);
      setShowVenuePicker(assigned.length > 0);
      setForm({
        name: user.name || '',
        email: user.email || '',
        password: '',
        role: user.prefs?.role || 'Sales Executive',
        state: user.prefs?.state || '',
        city: user.prefs?.city || '',
        reportingTo: user.prefs?.reportingTo || '',
        moduleAccess: mods,
        assignedVenues: assigned,
        status: user.prefs?.status || 'Active',
      });
    } else {
      setShowVenuePicker(false);
      setForm({
        name: '',
        email: '',
        password: '',
        role: 'Sales Executive',
        state: 'Uttarakhand',
        city: '',
        reportingTo: '',
        moduleAccess: [...ROLE_DEFAULT_MODULES['Sales Executive']],
        assignedVenues: [],
        status: 'Active',
      });
    }
    setIsModalOpen(true);
  };

  const handleRoleChange = (nextRole: string) => {
    const preset = ROLE_DEFAULT_MODULES[nextRole] || ['Dashboard'];
    setForm((prev) => ({
      ...prev,
      role: nextRole,
      moduleAccess: [...preset],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Please enter full name.', 'error');
      return;
    }
    if (modalType === 'create' && !form.email.trim()) {
      showToast('Please enter email address.', 'error');
      return;
    }
    if (modalType === 'create' && form.password.trim().length < 8) {
      showToast('Password must be at least 8 characters.', 'error');
      return;
    }
    if (modalType === 'edit' && form.password.trim() && form.password.trim().length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }

    setSaving(true);
    try {
      const url =
        modalType === 'create'
          ? `${serverUrl}/users`
          : `${serverUrl}/users/${selectedUser?.$id}`;

      const finalModules =
        form.role === 'Super Admin' ? [...ALL_MODULE_IDS] : form.moduleAccess;

      const body: Record<string, unknown> = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        state: form.state,
        city: form.city.trim(),
        reportingTo: form.reportingTo,
        moduleAccess: finalModules.length > 0 ? finalModules : ['Dashboard'],
        assignedVenues: form.assignedVenues,
        status: form.status || 'Active',
      };

      if (form.password.trim()) {
        body.password = form.password.trim();
      }

      const res = await fetch(url, {
        method: modalType === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await res.json();

      if (result.status === 'success') {
        if (result.data && result.data.$id) {
          setUsers((prev) => {
            const exists = prev.some((u) => u.$id === result.data.$id);
            if (exists) {
              return prev.map((u) => (u.$id === result.data.$id ? result.data : u));
            }
            return [result.data, ...prev];
          });
        }
        setIsModalOpen(false);
        showToast(
          modalType === 'create'
            ? `${form.name.trim()} created — they can now log in with ${form.email.trim()}.`
            : `${form.name.trim()} updated.`,
          'success'
        );
        await fetchUsers();
      } else {
        showToast(result.message || 'Operation failed.', 'error');
      }
    } catch {
      showToast('Server error. Try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (user: LiveUser) => {
    setProcessingId(user.$id);
    try {
      const res = await fetch(`${serverUrl}/users/${user.$id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blocked: user.status }),
      });
      const result = await res.json();
      if (result.status === 'success') {
        setUsers((prev) =>
          prev.map((u) => (u.$id === user.$id ? { ...u, status: !u.status } : u))
        );
        showToast(user.status ? 'User blocked.' : 'User activated.', 'success');
      } else {
        showToast(result.message || 'Status update failed.', 'error');
      }
    } catch {
      showToast('Server error.', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (user: LiveUser) => {
    setDeleteConfirm(null);
    setProcessingId(user.$id);
    try {
      const res = await fetch(`${serverUrl}/users/${user.$id}`, { method: 'DELETE' });
      const result = await res.json();
      if (result.status === 'success') {
        setUsers((prev) => prev.filter((u) => u.$id !== user.$id));
        showToast('User removed from team.', 'success');
      } else {
        showToast(result.message || 'Delete failed.', 'error');
      }
    } catch {
      showToast('Server error.', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const hierarchyRoots = useMemo((): HierarchyNodeData[] => {
    const teamIds = new Set(teamUsers.map((u) => u.$id));
    const buildChildren = (parentId: string | null): HierarchyNodeData[] => {
      return teamUsers
        .filter((u) => {
          const rTo = u.prefs?.reportingTo || '';
          if (parentId === null) {
            return !rTo || !teamIds.has(rTo);
          }
          return rTo === parentId;
        })
        .map((u) => ({ ...u, children: buildChildren(u.$id) }));
    };
    return buildChildren(null);
  }, [teamUsers]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teamUsers.filter((u) => {
      const role = u.prefs?.role || '';
      if (roleFilter !== 'all' && role !== roleFilter) return false;
      if (statusFilter === 'active' && u.status !== true) return false;
      if (statusFilter === 'blocked' && u.status !== false) return false;
      if (q) {
        const hay = `${u.name} ${u.email} ${role} ${u.prefs?.city || ''} ${u.prefs?.state || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [teamUsers, roleFilter, statusFilter, searchQuery]);

  const filteredModalVenues = useMemo(() => {
    const q = venueSearch.trim().toLowerCase();
    if (!q) return allVenues;
    return allVenues.filter((v) =>
      `${v.venueName || v.businessName || ''} ${v.city || ''} ${v.$id || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [allVenues, venueSearch]);

  const stats = useMemo(() => {
    const activeCount = teamUsers.filter((u) => u.status === true).length;
    const blockedCount = teamUsers.length - activeCount;
    const distinctRoles = new Set(teamUsers.map((u) => u.prefs?.role).filter(Boolean)).size;
    return { total: teamUsers.length, active: activeCount, blocked: blockedCount, roles: distinctRoles };
  }, [teamUsers]);

  const reportingUser = (id: string) => users.find((u) => u.$id === id);

  const selectedRoleMeta = ROLE_CONFIGS.find((r) => r.role === form.role);
  const currentPreset = ROLE_DEFAULT_MODULES[form.role] || ['Dashboard'];
  const matchesPreset =
    form.role === 'Super Admin' || sameModules(form.moduleAccess, currentPreset);
  const isSuperAdminRole = form.role === 'Super Admin';

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 pb-14">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className={cn(
              'fixed bottom-6 right-6 z-[200] px-4 py-3 rounded-xl text-white text-xs font-medium shadow-lg flex items-center gap-2',
              toast.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
            )}
          >
            {toast.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
            <span>{toast.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl grad-brand flex items-center justify-center text-white shadow-sm shrink-0">
            <Shield size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight m-0">
              User &amp; Role Management
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Create admin logins, assign roles &amp; page permissions, and organize reporting hierarchy.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="bg-slate-100 p-1 rounded-xl flex">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={cn(
                'px-3.5 py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer',
                viewMode === 'table'
                  ? 'bg-white text-[#9d50bb] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              )}
            >
              <LayoutList size={14} /> Directory
            </button>
            <button
              type="button"
              onClick={() => setViewMode('hierarchy')}
              className={cn(
                'px-3.5 py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer',
                viewMode === 'hierarchy'
                  ? 'bg-white text-[#9d50bb] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              )}
            >
              <GitBranch size={14} /> Hierarchy
            </button>
          </div>

          <button
            type="button"
            onClick={fetchUsers}
            className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-[#9d50bb] hover:border-purple-200 transition-colors shadow-xs cursor-pointer"
            title="Refresh users"
          >
            <RefreshCw size={16} />
          </button>

          <button
            type="button"
            onClick={() => openModal('create')}
            className="px-4 py-2.5 grad-brand text-white rounded-xl font-medium text-xs shadow-sm hover:opacity-95 transition-opacity flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={16} /> Add Team Member
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Team Members', value: stats.total, color: 'text-slate-900' },
          { label: 'Active Logins', value: stats.active, color: 'text-emerald-600' },
          { label: 'Blocked Accounts', value: stats.blocked, color: 'text-rose-600' },
          { label: 'Roles in Use', value: stats.roles, color: 'text-[#9d50bb]' },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs"
          >
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className={cn('text-2xl font-semibold mt-1', card.color)}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search by name, email, role, or city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-9 text-xs sm:text-sm text-slate-800 outline-none focus:border-[#9d50bb] focus:bg-white transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 outline-none focus:border-[#9d50bb]"
        >
          <option value="all">All Roles</option>
          {distinctRoleOptions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'blocked')}
          className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 outline-none focus:border-[#9d50bb]"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="blocked">Blocked Only</option>
        </select>
      </div>

      {/* Main Content */}
      {viewMode === 'table' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {!loading && !error && filtered.length > 0 && (
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((user) => {
                const role = user.prefs?.role || 'Unassigned';
                const area =
                  [user.prefs?.city, user.prefs?.state].filter(Boolean).join(', ') || 'All Areas';
                const modList =
                  role === 'Super Admin' ? ALL_MODULE_IDS : safeJsonArray(user.prefs?.moduleAccess);
                const manager = user.prefs?.reportingTo ? reportingUser(user.prefs.reportingTo) : null;
                const isActive = user.status === true;
                const initials = getInitials(user.name);

                return (
                  <div key={user.$id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full grad-brand text-white flex items-center justify-center font-medium text-xs shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate m-0">{user.name}</p>
                          <p className="text-xs text-slate-500 truncate">{user.email}</p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border shrink-0',
                          isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-600 border-rose-200'
                        )}
                      >
                        {isActive ? 'Active' : 'Blocked'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={cn(
                          'inline-block px-2 py-0.5 rounded-md text-[11px] font-medium border',
                          ROLE_BADGE_STYLES[role] || 'bg-slate-100 text-slate-600 border-slate-200'
                        )}
                      >
                        {role}
                      </span>
                      <span className="text-slate-500">{area}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500">
                        {role === 'Super Admin' ? 'All 7 modules' : `${modList.length} modules`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-400">
                        Reports to: {manager ? manager.name : 'Top Level'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openModal('edit', user)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#9d50bb] bg-purple-50 border border-purple-100 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(user)}
                          disabled={processingId === user.$id}
                          className={cn(
                            'p-1.5 rounded-lg border cursor-pointer disabled:opacity-50',
                            isActive
                              ? 'text-rose-600 bg-rose-50 border-rose-100'
                              : 'text-emerald-600 bg-emerald-50 border-emerald-100'
                          )}
                          title={isActive ? 'Block' : 'Activate'}
                        >
                          {isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(user)}
                          className="p-1.5 rounded-lg text-slate-500 bg-slate-50 border border-slate-200 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className={cn('overflow-x-auto', !loading && !error && filtered.length > 0 && 'hidden md:block')}>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/70">
                  <th className="px-5 py-3.5 text-left text-xs font-medium text-slate-500">
                    Team Member
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-medium text-slate-500">
                    Role
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-medium text-slate-500">
                    Reports To
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-medium text-slate-500">
                    Work Area &amp; Access
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-medium text-slate-500">
                    Status
                  </th>
                  <th className="px-5 py-3.5 text-right text-xs font-medium text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-xs text-slate-500">
                      Loading team directory...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center">
                      <div className="w-12 h-12 rounded-xl bg-rose-50 mx-auto flex items-center justify-center text-rose-500 mb-3">
                        <AlertCircle size={22} />
                      </div>
                      <p className="text-sm font-medium text-slate-700 mb-3">{error}</p>
                      <button
                        type="button"
                        onClick={fetchUsers}
                        className="px-4 py-2 bg-[#9d50bb] text-white rounded-xl text-xs font-medium cursor-pointer"
                      >
                        Try Again
                      </button>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center">
                      <div className="w-12 h-12 bg-slate-100 rounded-xl mx-auto flex items-center justify-center text-slate-400 mb-3">
                        <Users size={22} />
                      </div>
                      <p className="text-sm text-slate-500">
                        {searchQuery || roleFilter !== 'all' || statusFilter !== 'all'
                          ? 'No team members match your filters.'
                          : 'No team members added yet.'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((user) => {
                    const role = user.prefs?.role || 'Unassigned';
                    const area =
                      [user.prefs?.city, user.prefs?.state].filter(Boolean).join(', ') || 'All Areas';
                    const modList =
                      role === 'Super Admin' ? ALL_MODULE_IDS : safeJsonArray(user.prefs?.moduleAccess);
                    const venueCount = safeJsonArray(user.prefs?.assignedVenues).length;
                    const manager = user.prefs?.reportingTo
                      ? reportingUser(user.prefs.reportingTo)
                      : null;
                    const isActive = user.status === true;
                    const initials = getInitials(user.name);

                    return (
                      <tr key={user.$id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3.5">
                            <div className="w-9 h-9 rounded-full grad-brand text-white flex items-center justify-center font-medium text-xs shrink-0">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate m-0">
                                {user.name}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                                <Mail size={11} className="shrink-0" />
                                <span>{user.email}</span>
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={cn(
                              'inline-block px-2.5 py-1 rounded-lg text-xs font-medium border whitespace-nowrap',
                              ROLE_BADGE_STYLES[role] ||
                                'bg-slate-100 text-slate-600 border-slate-200'
                            )}
                          >
                            {role}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          {manager ? (
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-slate-100 text-[11px] font-medium flex items-center justify-center text-slate-600 shrink-0">
                                {manager.name.charAt(0).toUpperCase()}
                              </div>
                              <span className="text-xs text-slate-700">{manager.name}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Top Level</span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="space-y-0.5">
                            <p className="text-xs text-slate-700 flex items-center gap-1.5">
                              <MapPin size={12} className="text-slate-400 shrink-0" />
                              <span>{area}</span>
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {role === 'Super Admin' ? 'All 7 modules' : `${modList.length} modules`}
                              {venueCount > 0 ? ` · ${venueCount} venues` : ''}
                            </p>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={cn(
                              'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
                              isActive
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-600 border-rose-200'
                            )}
                          >
                            {isActive ? 'Active' : 'Blocked'}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openModal('edit', user)}
                              title="Edit user & permissions"
                              className="p-2 rounded-lg text-[#9d50bb] bg-purple-50 hover:bg-[#9d50bb] hover:text-white border border-purple-100 transition-colors cursor-pointer"
                            >
                              <Edit2 size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleStatus(user)}
                              disabled={processingId === user.$id}
                              title={isActive ? 'Block login access' : 'Activate login access'}
                              className={cn(
                                'p-2 rounded-lg transition-colors border cursor-pointer disabled:opacity-50',
                                isActive
                                  ? 'text-rose-600 bg-rose-50 border-rose-100 hover:bg-rose-600 hover:text-white'
                                  : 'text-emerald-600 bg-emerald-50 border-emerald-100 hover:bg-emerald-600 hover:text-white'
                              )}
                            >
                              {processingId === user.$id ? (
                                <span className="text-[10px]">...</span>
                              ) : isActive ? (
                                <UserX size={14} />
                              ) : (
                                <UserCheck size={14} />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteConfirm(user)}
                              title="Delete user"
                              className="p-2 rounded-lg text-slate-500 bg-slate-50 border border-slate-200 hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-colors cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading && !error && filtered.length > 0 && (
            <div className="px-5 py-3.5 border-t border-slate-100 text-xs text-slate-500">
              Showing {filtered.length} of {teamUsers.length} team members
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 min-h-[380px] overflow-x-auto shadow-xs">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-xs text-slate-500">
              Building organizational tree...
            </div>
          ) : hierarchyRoots.length === 0 ? (
            <div className="text-center py-14">
              <div className="w-12 h-12 bg-slate-100 rounded-xl mx-auto flex items-center justify-center text-slate-400 mb-3">
                <GitBranch size={22} />
              </div>
              <p className="text-sm text-slate-500">No hierarchy to display yet.</p>
            </div>
          ) : (
            <div className="inline-block min-w-full">
              {hierarchyRoots.map((root) => (
                <HierarchyNode key={root.$id} node={root} onEdit={(u) => openModal('edit', u)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Drawer */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[100]"
            />
            <motion.div
              initial={{ opacity: 0, x: 200 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 200 }}
              className="fixed right-0 top-0 h-[100dvh] w-full max-w-xl bg-white z-[101] shadow-2xl flex flex-col"
            >
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl grad-brand text-white flex items-center justify-center">
                    {modalType === 'create' ? <Plus size={18} /> : <Edit2 size={18} />}
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 m-0">
                      {modalType === 'create' ? 'Add Team Member' : `Edit ${selectedUser?.name}`}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {modalType === 'create'
                        ? 'Set up admin login details, role, and page permissions'
                        : selectedUser?.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSave} autoComplete="off" className="flex-1 overflow-y-auto p-6 space-y-5">
                {/* 1. Login Credentials */}
                <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/70 space-y-3.5">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">1. Login Credentials</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Used by this teammate to sign into the Admin panel at /login.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Full Name *
                    </label>
                    <input
                      required
                      type="text"
                      name="team_member_name"
                      autoComplete="off"
                      placeholder="e.g. Amit Rawat"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#9d50bb]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Login Email *
                      </label>
                      <input
                        required
                        type="email"
                        name="team_member_email"
                        autoComplete="off"
                        readOnly={modalType === 'create' && !unlockCreateAutofill}
                        onFocus={() => setUnlockCreateAutofill(true)}
                        placeholder="amit@partydial.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        disabled={modalType === 'edit'}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#9d50bb] disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-medium text-slate-600 mb-1 flex items-center gap-1">
                        <Lock size={11} />
                        <span>{modalType === 'create' ? 'Password *' : 'New Password (optional)'}</span>
                      </label>
                      <div className="relative">
                        <input
                          required={modalType === 'create'}
                          type={showPassword ? 'text' : 'password'}
                          name="team_member_secret"
                          autoComplete="new-password"
                          readOnly={modalType === 'create' && !unlockCreateAutofill}
                          onFocus={() => setUnlockCreateAutofill(true)}
                          placeholder={modalType === 'create' ? 'Min. 8 chars' : 'Leave blank to keep'}
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 pr-10 text-sm text-slate-800 outline-none focus:border-[#9d50bb]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Role & Reporting */}
                <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/70 space-y-3.5">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">2. Role &amp; Reporting</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Choosing a role automatically fills recommended module access below.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Role *</label>
                    <select
                      value={form.role}
                      onChange={(e) => handleRoleChange(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#9d50bb]"
                    >
                      {ROLE_CONFIGS.map((rc) => (
                        <option key={rc.role} value={rc.role}>
                          {rc.role}
                        </option>
                      ))}
                      {!ROLE_CONFIGS.some((r) => r.role === form.role) && form.role && (
                        <option value={form.role}>{form.role}</option>
                      )}
                    </select>
                    {selectedRoleMeta && (
                      <p className="mt-1.5 text-[11px] text-slate-500 flex items-center gap-1.5">
                        <Info size={12} className="text-[#9d50bb] shrink-0" />
                        <span>{selectedRoleMeta.description}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Reports To (Manager)
                    </label>
                    <select
                      value={form.reportingTo}
                      onChange={(e) => setForm({ ...form, reportingTo: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#9d50bb]"
                    >
                      <option value="">Top Level (No Manager)</option>
                      {teamUsers
                        .filter((u) => u.$id !== selectedUser?.$id)
                        .map((u) => (
                          <option key={u.$id} value={u.$id}>
                            {u.name} — {u.prefs?.role || 'Team'}
                          </option>
                        ))}
                    </select>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Optional. Used to build the org hierarchy in Team Structure.
                    </p>
                  </div>
                </div>

                {/* 3. Page & Module Access */}
                <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/70 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-800">
                        3. Admin Sections Allowed
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Controls which menu sections and pages this member can open.
                      </p>
                    </div>
                    {!isSuperAdminRole && (
                      <div className="flex items-center gap-2 text-[11px]">
                        {!matchesPreset && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                moduleAccess: [...currentPreset],
                              }))
                            }
                            className="font-medium text-[#9d50bb] hover:underline cursor-pointer"
                          >
                            Reset to {form.role} preset
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              moduleAccess:
                                prev.moduleAccess.length === ALL_MODULE_IDS.length
                                  ? ['Dashboard']
                                  : [...ALL_MODULE_IDS],
                            }))
                          }
                          className="font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          {form.moduleAccess.length === ALL_MODULE_IDS.length
                            ? 'Keep Dashboard Only'
                            : 'Select All'}
                        </button>
                      </div>
                    )}
                  </div>

                  {isSuperAdminRole ? (
                    <div className="rounded-xl border border-purple-200 bg-purple-50/70 p-3.5 text-xs text-purple-900 flex items-center gap-2.5">
                      <Shield size={16} className="text-[#9d50bb] shrink-0" />
                      <span>
                        <strong>Super Admin</strong> automatically has full access to all 7 admin sections. Switch role if you want restricted permissions.
                      </span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {MODULES.map((mod) => {
                        const active = form.moduleAccess.includes(mod.id);
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                moduleAccess: active
                                  ? form.moduleAccess.filter((m) => m !== mod.id)
                                  : [...form.moduleAccess, mod.id],
                              })
                            }
                            className={cn(
                              'px-3.5 py-2.5 rounded-xl border flex items-start justify-between gap-2.5 transition-colors text-left cursor-pointer',
                              active
                                ? 'border-[#9d50bb]/50 bg-purple-50 text-purple-950'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-purple-200'
                            )}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium">{mod.label}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                {mod.hint}
                              </div>
                            </div>
                            <div
                              className={cn(
                                'mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0',
                                active
                                  ? 'bg-[#9d50bb] border-transparent'
                                  : 'bg-white border-slate-300'
                              )}
                            >
                              {active && <Check size={11} className="text-white" strokeWidth={3} />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 4. Optional Work Area & Venue Tags */}
                <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/70 space-y-3.5">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      4. Work Area (Optional)
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      For team directory reference (city/state covered by this person).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">State</label>
                      <select
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#9d50bb]"
                      >
                        <option value="">All States</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        City / Territory
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Dehradun, Haldwani"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#9d50bb]"
                      />
                    </div>
                  </div>

                  <div className="border-t border-slate-200/80 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowVenuePicker((v) => !v)}
                      className="w-full flex items-center justify-between text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <Building2 size={13} className="text-[#9d50bb]" />
                        <span>
                          Tag Specific Venues ({form.assignedVenues.length} selected)
                        </span>
                      </span>
                      <ChevronDown
                        size={15}
                        className={cn('transition-transform', showVenuePicker && 'rotate-180')}
                      />
                    </button>

                    {showVenuePicker && (
                      <div className="mt-3 space-y-2.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={venueSearch}
                            onChange={(e) => setVenueSearch(e.target.value)}
                            placeholder="Search venues by name or city..."
                            className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#9d50bb]"
                          />
                          {form.assignedVenues.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setForm({ ...form, assignedVenues: [] })}
                              className="px-2.5 py-2 text-[11px] font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>

                        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                          {filteredModalVenues.length === 0 ? (
                            <p className="text-xs text-slate-400 py-2">No matching venues found.</p>
                          ) : (
                            filteredModalVenues.map((venue) => {
                              const isAssigned = form.assignedVenues.includes(venue.$id);
                              return (
                                <button
                                  key={venue.$id}
                                  type="button"
                                  onClick={() => {
                                    const newList = isAssigned
                                      ? form.assignedVenues.filter((id) => id !== venue.$id)
                                      : [...form.assignedVenues, venue.$id];
                                    setForm({ ...form, assignedVenues: newList });
                                  }}
                                  className={cn(
                                    'w-full p-2.5 rounded-xl border flex items-center gap-3 transition-colors text-left cursor-pointer',
                                    isAssigned
                                      ? 'border-[#9d50bb]/50 bg-purple-50'
                                      : 'border-slate-200 bg-white hover:border-purple-200'
                                  )}
                                >
                                  <div
                                    className={cn(
                                      'w-4 h-4 rounded flex items-center justify-center border shrink-0',
                                      isAssigned
                                        ? 'bg-[#9d50bb] border-transparent'
                                        : 'bg-white border-slate-300'
                                    )}
                                  >
                                    {isAssigned && (
                                      <Check size={11} className="text-white" strokeWidth={3} />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-medium text-slate-800 truncate">
                                      {venue.venueName || venue.businessName || 'Unnamed Venue'}
                                    </p>
                                    <p className="text-[11px] text-slate-400 truncate">
                                      {venue.city || 'Uttarakhand'}
                                    </p>
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 grad-brand text-white rounded-xl font-medium text-sm shadow-sm hover:opacity-95 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? (
                    <span>Saving...</span>
                  ) : (
                    <>
                      <Save size={15} />
                      <span>
                        {modalType === 'create' ? 'Create Team Member' : 'Save Changes'}
                      </span>
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Delete Confirm Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteConfirm(null)}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[110]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="fixed inset-0 z-[111] flex items-center justify-center p-6"
            >
              <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl border border-slate-100">
                <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 mx-auto mb-4">
                  <Trash2 size={22} />
                </div>
                <h3 className="text-base font-semibold text-slate-900 text-center mb-1.5">
                  Delete Team Member?
                </h3>
                <p className="text-xs text-slate-500 text-center mb-6 leading-relaxed">
                  <strong>{deleteConfirm.name}</strong> will lose admin access and be permanently removed.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(null)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(deleteConfirm)}
                    className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-medium text-xs hover:bg-rose-700 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
