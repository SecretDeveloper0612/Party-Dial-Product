"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

const ROUTE_MODULE_MAP: Record<string, string> = {
  "": "Dashboard",
  "users": "Users",
  "team-tree": "Users",
  "venues": "Venues",
  "listing-venues": "Venues",
  "parties": "Venues",
  "paid-venues-intake": "Venues",
  "approvals": "Approvals",
  "crm": "Leads",
  "auto-lead-distribution": "Leads",
  "venue-leads": "Leads",
  "billing": "Billing",
  "checkout": "Billing",
  "plans": "Settings",
  "support-tickets": "Settings",
  "seo": "Settings",
  "blogs": "Settings",
};

function parseModuleAccess(raw?: string): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const evaluateAccess = (sessionUser: any) => {
      if (!sessionUser) return false;
      const pathParts = pathname.split("/").filter(Boolean);
      const rootSegment = pathParts[0] || "";
      const requiredModule =
        ROUTE_MODULE_MAP[rootSegment] ||
        (rootSegment ? rootSegment.charAt(0).toUpperCase() + rootSegment.slice(1) : "Dashboard");

      const moduleAccess = parseModuleAccess(sessionUser.prefs?.moduleAccess);
      return (
        sessionUser.prefs?.role === "Super Admin" ||
        moduleAccess.includes(requiredModule) ||
        pathname === "/" ||
        pathname === "/checkout"
      );
    };

    const sessionStr =
      typeof window !== "undefined" ? localStorage.getItem("party_admin_session") : null;

    if (!sessionStr) {
      if (pathname !== "/login" && pathname !== "/checkout") {
        setAuthorized(false);
        router.push("/login");
      } else {
        setAuthorized(true);
      }
      return;
    }

    try {
      const session = JSON.parse(sessionStr);
      const user = session.user;

      if (!user && pathname !== "/login") {
        setAuthorized(false);
        router.push("/login");
        return;
      }

      if (pathname === "/login" || pathname === "/checkout") {
        setAuthorized(true);
        return;
      }

      if (user?.status === false || user?.prefs?.status === "Inactive") {
        localStorage.removeItem("party_admin_session");
        setAuthorized(false);
        router.push("/login");
        return;
      }

      if (!evaluateAccess(user)) {
        setAuthorized(false);
        router.push("/");
      } else {
        setAuthorized(true);
      }

      // Sync latest role, permissions, and active status in background for non-master users
      if (user?.$id && user.$id !== "master_admin") {
        const rawBase = process.env.NEXT_PUBLIC_SERVER_URL || "https://api.partydial.com/api";
        const base = rawBase.replace(/\/+$/, "");
        const serverUrl = base.endsWith("/api") ? base : `${base}/api`;

        fetch(`${serverUrl}/users/${user.$id}`, { cache: "no-store" })
          .then((res) => (res.ok ? res.json() : null))
          .then((resJson) => {
            if (resJson?.status !== "success" || !resJson.data) return;
            const freshUser = resJson.data;
            if (freshUser.status === false || freshUser.prefs?.status === "Inactive" || !freshUser.prefs?.role) {
              localStorage.removeItem("party_admin_session");
              window.dispatchEvent(new Event("party_admin_session_updated"));
              router.push("/login");
              return;
            }
            const nextSession = { ...session, user: freshUser };
            localStorage.setItem("party_admin_session", JSON.stringify(nextSession));
            window.dispatchEvent(new Event("party_admin_session_updated"));
            if (!evaluateAccess(freshUser) && pathname !== "/") {
              router.push("/");
            }
          })
          .catch(() => {
            // Keep existing local session on transient network failure
          });
      }
    } catch (e) {
      console.error("Auth Guard Error:", e);
      localStorage.removeItem("party_admin_session");
      setAuthorized(false);
      router.push("/login");
    }
  }, [pathname, router]);

  if (!authorized && pathname !== "/login") {
    return null;
  }

  return <>{children}</>;
}
