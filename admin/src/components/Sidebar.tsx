"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Building2, 
  Settings, 
  LayoutDashboard,
  Users,
  ChevronDown,
  Layout,
  Table,
  Map,
  PieChart,
  FileText,
  AlertCircle,
  Bell,
  CheckCircle,
  FolderOpen,
  Zap,
  GitGraph,
  CheckSquare,
  LogOut,
  ShieldCheck,
  CreditCard,
  X,
  TrendingUp,
  LifeBuoy,
  Ticket,
  ClipboardList,
  BookOpen
} from "lucide-react";
import { cn } from "@/lib/utils";

const menuGroups = [
  {
    category: "Main",
    items: [
      { icon: LayoutDashboard, label: "Dashboard", path: "/" },
    ]
  },
  {
    category: "Venue & Listings",
    items: [
      { icon: Building2, label: "Venue Management", path: "/venues" },
      { icon: CheckSquare, label: "Approve Listings", path: "/approvals" },
      { icon: Ticket, label: "Host Your Party", path: "/parties" },
      { icon: ClipboardList, label: "Paid Venue Intake", path: "/paid-venues-intake" },
    ]
  },
  {
    category: "Lead Management",
    items: [
      { icon: GitGraph, label: "Auto Sets of 3 & Policy", path: "/auto-lead-distribution" },
      { icon: Table, label: "Lead Matrix", path: "/crm/leads" },
      { icon: CheckCircle, label: "Venue Leads & Sets", path: "/venue-leads" },
    ]
  },
  {
    category: "Finance & Billing",
    items: [
      { icon: FileText, label: "Quotations", path: "/billing/quotations" },
      { icon: CreditCard, label: "Payment Logs", path: "/billing/payments" },
    ]
  },
  {
    category: "System Administration",
    items: [
      { icon: FolderOpen, label: "Plan Management", path: "/plans" },
      { icon: Users, label: "User & Role Management", path: "/users" },
      { icon: GitGraph, label: "Team Structure", path: "/team-tree" },
      { icon: LifeBuoy, label: "Support Tickets", path: "/support-tickets" },
      { icon: Building2, label: "Listing Venues", path: "/listing-venues" },
      { icon: TrendingUp, label: "SEO Manager", path: "/seo" },
      { icon: BookOpen, label: "SEO Blogs", path: "/blogs" },
    ]
  }
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);

  const syncSessionUser = () => {
    const sessionStr = localStorage.getItem("party_admin_session");
    if (sessionStr) {
      try {
        const session = JSON.parse(sessionStr);
        setUser(session.user || null);
      } catch (e) {
        console.error("Sidebar user parse error", e);
      }
    } else {
      setUser(null);
    }
  };

  useEffect(() => {
    syncSessionUser();
    window.addEventListener("party_admin_session_updated", syncSessionUser);
    window.addEventListener("storage", syncSessionUser);
    return () => {
      window.removeEventListener("party_admin_session_updated", syncSessionUser);
      window.removeEventListener("storage", syncSessionUser);
    };
  }, []);

  // Close sidebar on route change (mobile)
  useEffect(() => {
    onClose();
  }, [pathname]);

  if (pathname === "/login") return null;

  // Module Access Filtering
  let moduleAccess: string[] = [];
  try {
    moduleAccess = JSON.parse(user?.prefs?.moduleAccess || "[]");
  } catch {}

  const filteredMenuGroups = menuGroups.map(group => {
    const filteredItems = group.items.filter(item => {
      const role = user?.prefs?.role;
      if (role === "Super Admin") return true;
      if (item.label === "Dashboard") return true;

      const moduleMap: Record<string, string> = {
         "Quotations": "Billing",
         "Payment Logs": "Billing",
         "Venue Management": "Venues",
         "Approve Listings": "Approvals",
         "Host Your Party": "Venues",
         "Paid Venue Intake": "Venues",
         "Auto Sets of 3 & Policy": "Leads",
         "Lead Matrix": "Leads",
         "Venue Leads & Sets": "Leads",
         "Plan Management": "Settings",
         "User & Role Management": "Users",
         "Team Structure": "Users",
         "Support Tickets": "Settings",
         "Listing Venues": "Venues",
         "SEO Manager": "Settings",
         "SEO Blogs": "Settings"
      };
      
      const requiredModule = moduleMap[item.label];
      return Boolean(requiredModule && moduleAccess.includes(requiredModule));
    });
    
    return { ...group, items: filteredItems };
  }).filter(group => group.items.length > 0);

  const initials = user?.name 
    ? user.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase() 
    : "PD";

  return (
    <>
      {/* Mobile Overlay Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-[59] lg:hidden backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed left-0 top-0 h-[100dvh] w-[min(82vw,var(--sidebar-w))] lg:w-[var(--sidebar-w)] bg-white flex flex-col z-[60] border-r border-slate-100 shadow-sm overflow-hidden transition-transform duration-300 font-sans",
        // Mobile: off-screen by default, slide in when open
        "translate-x-[-100%] lg:translate-x-0",
        isOpen && "translate-x-0"
      )}>
        {/* Brand */}
        <div className="h-[var(--header-h)] flex items-center justify-between px-6 shrink-0 border-b border-slate-50">
          <Link href="/" className="flex items-center gap-3 no-underline" onClick={onClose}>
             <img 
               src="/logo.jpg" 
               alt="PartyDial Logo" 
               className="h-9 w-auto rounded-lg object-contain shadow-sm"
             />
             <span className="font-semibold text-slate-800 text-lg tracking-tight">Admin</span>
          </Link>
          {/* Close button — mobile only */}
          <button
            onClick={onClose}
            className="lg:hidden p-2 rounded-xl hover:bg-slate-100 text-slate-400 transition-all"
          >
            <X size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin py-4">
          {/* Profile Card */}
          <div className="px-6 mb-6">
             <div className="flex items-center gap-3 group/profile">
                <div className="relative shrink-0">
                   <div className="w-11 h-11 rounded-full grad-brand text-white flex items-center justify-center font-bold text-sm shadow-md">
                      {initials}
                   </div>
                   <div className="absolute -right-0.5 bottom-0 w-3 h-3 bg-emerald-400 border-2 border-white rounded-full" />
                </div>
                <div className="flex-1 min-w-0">
                   <h4 className="text-sm font-semibold text-slate-700 m-0 truncate">{user?.name || "Loading..."}</h4>
                   <p className="text-[11px] text-slate-400 font-light m-0 truncate mt-0.5">{user?.prefs?.role || "System User"}</p>
                </div>
                <div className="text-emerald-400 shrink-0">
                  <CheckCircle size={14} />
                </div>
             </div>
          </div>

          {/* Nav Items */}
          <nav className="space-y-6">
            {filteredMenuGroups.map((group, groupIdx) => (
              <div key={groupIdx}>
                {group.category !== "Main" && (
                  <h3 className="px-6 text-[10px] font-medium uppercase tracking-widest text-slate-400 mb-2">
                    {group.category}
                  </h3>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item, idx) => {
                    const isActive = item.path === "/" 
                      ? pathname === "/" 
                      : pathname === item.path || pathname.startsWith(item.path + "/");
                    return (
                      <div key={idx}>
                        <Link
                          href={item.path}
                           className={cn(
                            "sidebar-nav-link",
                            isActive && "active bg-slate-50 border-l-4 border-[#b66dff] pl-[20px]"
                          )}
                        >
                          <span className={cn(
                            "flex-1 flex items-center gap-3.5",
                            isActive ? "text-[#9d50bb]" : "text-slate-600"
                          )}>
                            <item.icon size={17} strokeWidth={isActive ? 2 : 1.75} />
                            <span className={cn("text-[13.5px]", isActive ? "font-semibold" : "font-normal")}>{item.label}</span>
                          </span>
                          
                          {isActive && <div className="w-1.5 h-1.5 rounded-full bg-[#b66dff]" />}
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>
        
        {/* Footer */}
        <div className="p-5 space-y-3">
          <div className="p-4 rounded-xl shadow-lg bg-slate-900 text-white relative overflow-hidden group/upgrade cursor-pointer border border-slate-700">
             <div className="relative z-10">
                <p className="text-[10px] font-light uppercase tracking-widest opacity-60 mb-1">Ecosystem Status</p>
                <h5 className="text-xs font-semibold leading-tight">Aegis Core Active</h5>
             </div>
             <div className="absolute -right-2 -bottom-2 opacity-20 scale-150 rotate-12 group-hover/upgrade:rotate-0 transition-transform duration-500">
                <ShieldCheck size={40} />
             </div>
          </div>

          <button 
            onClick={() => {
              localStorage.removeItem("party_admin_session");
              window.location.href = "/login";
            }}
            className="w-full flex items-center gap-3 p-3 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all border border-transparent hover:border-rose-100 group/logout cursor-pointer"
          >
             <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center group-hover/logout:bg-rose-100 transition-colors shrink-0">
                <LogOut size={16} />
             </div>
             <span className="text-xs font-medium tracking-wide">Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
