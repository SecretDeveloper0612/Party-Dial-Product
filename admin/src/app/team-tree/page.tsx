"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  GitGraph,
  Mail,
  ChevronRight,
  ChevronDown,
  Target,
  Maximize2,
  Minimize2,
  RefreshCw,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LiveUser {
  $id: string;
  name: string;
  email: string;
  status: boolean;
  prefs?: {
    role?: string;
    region?: string;
    state?: string;
    city?: string;
    reportingTo?: string;
    moduleAccess?: string;
  };
}

interface TreeNodeData extends LiveUser {
  children: TreeNodeData[];
}

function safeJsonArray(raw?: string): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export default function TeamStructureView() {
  const [users, setUsers] = useState<LiveUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  const serverUrl = useMemo(() => {
    const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
    const base = rawBase.replace(/\/+$/, "");
    return base.endsWith("/api") ? base : `${base}/api`;
  }, []);

  const fetchTeam = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${serverUrl}/users`, { cache: "no-store" });
      const result = await res.json();
      if (result.status === "success" && Array.isArray(result.data)) {
        const teamOnly = result.data.filter(
          (u: LiveUser) => Boolean(u.prefs?.role || u.prefs?.reportingTo)
        );
        setUsers(teamOnly);
      }
    } catch (err) {
      console.error("Team structure fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [serverUrl]);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  const roots = useMemo((): TreeNodeData[] => {
    const ids = new Set(users.map((u) => u.$id));
    const build = (parentId: string | null): TreeNodeData[] => {
      return users
        .filter((u) => {
          const managerId = u.prefs?.reportingTo || "";
          if (parentId === null) {
            return !managerId || !ids.has(managerId);
          }
          return managerId === parentId;
        })
        .map((u) => ({ ...u, children: build(u.$id) }));
    };
    return build(null);
  }, [users]);

  const TreeNode = ({ node, level = 0 }: { node: TreeNodeData; level?: number }) => {
    const [isExpanded, setIsExpanded] = useState(true);
    const hasChildren = node.children.length > 0;
    const role = node.prefs?.role || "Team Member";
    const scope = node.prefs?.city || node.prefs?.state || node.prefs?.region || "All Areas";
    const modules =
      role === "Super Admin" ? ["All Modules"] : safeJsonArray(node.prefs?.moduleAccess);
    const initials = (node.name || "U")
      .split(/\s+/)
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    return (
      <div className="flex flex-col items-center relative">
        {level > 0 && <div className="absolute top-[-30px] w-[2px] h-[30px] bg-slate-200" />}

        <motion.div
          layout
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "relative p-5 rounded-2xl border transition-all cursor-pointer group hover:shadow-lg min-w-[270px] bg-white text-left",
            selectedNode === node.$id
              ? "border-[#9d50bb] shadow-md"
              : "border-slate-200 shadow-xs"
          )}
          onClick={() => setSelectedNode(selectedNode === node.$id ? null : node.$id)}
        >
          <div
            className={cn(
              "inline-block mb-3 px-2.5 py-0.5 rounded-md text-[11px] font-medium",
              role === "Super Admin" || role === "Sales Manager" || role === "Sales Head"
                ? "grad-brand text-white"
                : "bg-slate-800 text-white"
            )}
          >
            {role}
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full grad-brand text-white flex items-center justify-center font-semibold text-sm shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-semibold text-slate-900 truncate m-0">{node.name}</h4>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div
                  className={cn(
                    "w-2 h-2 rounded-full",
                    node.status !== false ? "bg-emerald-500" : "bg-rose-400"
                  )}
                />
                <span className="text-xs text-slate-500 truncate">{scope}</span>
              </div>
            </div>
          </div>

          <AnimatePresence>
            {selectedNode === node.$id && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden bg-slate-50 p-3 mt-4 rounded-xl space-y-2 border border-slate-100"
              >
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Mail size={13} className="text-[#9d50bb] shrink-0" />
                  <span className="truncate">{node.email}</span>
                </div>
                <div className="flex items-start gap-2 text-xs text-slate-600">
                  <Target size={13} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>{modules.length > 0 ? modules.join(", ") : "Dashboard only"}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {hasChildren && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded(!isExpanded);
              }}
              className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-[#9d50bb] hover:border-[#9d50bb] transition-all shadow-sm z-10 cursor-pointer"
            >
              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          )}
        </motion.div>

        {isExpanded && hasChildren && (
          <>
            <div className="w-[2px] h-[36px] bg-slate-200" />
            <div className="flex gap-10 relative px-8">
              {node.children.length > 1 && (
                <div
                  className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] bg-slate-200"
                  style={{ width: "calc(100% - 270px)" }}
                />
              )}
              {node.children.map((child) => (
                <TreeNode key={child.$id} node={child} level={level + 1} />
              ))}
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto min-h-[calc(100dvh-140px)] flex flex-col space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl grad-brand text-white flex items-center justify-center shadow-sm">
            <GitGraph size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 m-0 tracking-tight">
              Team Structure
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Live reporting hierarchy synced from User &amp; Role Management
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
            <button
              type="button"
              onClick={() => setZoom(Math.max(0.5, zoom - 0.1))}
              className="p-2 text-slate-500 hover:text-slate-800 cursor-pointer"
              title="Zoom out"
            >
              <Minimize2 size={16} />
            </button>
            <span className="px-3 text-xs font-medium text-slate-700">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom(Math.min(1.5, zoom + 0.1))}
              className="p-2 text-slate-500 hover:text-slate-800 cursor-pointer"
              title="Zoom in"
            >
              <Maximize2 size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={fetchTeam}
            className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-[#9d50bb] cursor-pointer"
            title="Refresh team structure"
          >
            <RefreshCw size={16} />
          </button>

          <Link
            href="/users"
            className="px-4 py-2.5 grad-brand text-white rounded-xl text-xs font-medium shadow-sm hover:opacity-95 no-underline"
          >
            Manage Team
          </Link>
        </div>
      </div>

      <div className="flex-1 bg-slate-50/70 rounded-2xl border border-slate-200/80 overflow-auto relative min-h-[460px]">
        {loading ? (
          <div className="h-[460px] flex items-center justify-center text-xs text-slate-500">
            Loading live team hierarchy...
          </div>
        ) : roots.length === 0 ? (
          <div className="h-[460px] flex flex-col items-center justify-center text-center p-6">
            <Users size={28} className="text-slate-300 mb-3" />
            <p className="text-sm font-medium text-slate-700">No team members found yet</p>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Add team members in User &amp; Role Management and set their reporting manager.
            </p>
            <Link
              href="/users"
              className="px-4 py-2 grad-brand text-white rounded-xl text-xs font-medium no-underline"
            >
              Go to User &amp; Role Management
            </Link>
          </div>
        ) : (
          <div
            className="p-12 flex flex-col items-center min-w-max transition-transform duration-200 origin-top"
            style={{ transform: `scale(${zoom})` }}
          >
            <div className="flex gap-12 items-start">
              {roots.map((root) => (
                <TreeNode key={root.$id} node={root} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
