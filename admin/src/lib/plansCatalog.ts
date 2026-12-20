export type PaxSegment = "above100" | "below100";
export type PlanBillingCycle = "quarterly" | "halfYearly" | "annually";

export interface PartyDialPlanSpec {
  id: string;
  name: string;
  shortLabel: string;
  paxCategory: PaxSegment;
  paxLabel: string;
  billingDuration: PlanBillingCycle;
  periodLabel: string;
  months: number;
  durationDays: number;
  monthlyRate: number;
  totalPrice: number;
  excludesWeddingLeads: boolean;
  features: string[];
}

export const PARTYDIAL_PLANS: PartyDialPlanSpec[] = [
  {
    id: "plan_above100_quarterly",
    name: "Partner Pro Above 100 PAX (Quarterly Plan)",
    shortLabel: "Above 100 PAX • 3 Mo",
    paxCategory: "above100",
    paxLabel: "Above 100 PAX (Resorts, Hotels & Banquets)",
    billingDuration: "quarterly",
    periodLabel: "3 Months",
    months: 3,
    durationDays: 90,
    monthlyRate: 7999,
    totalPrice: 23997,
    excludesWeddingLeads: false,
    features: [
      "For Resorts, Hotels & Venues Above 100 PAX",
      "All Event Categories Incl. Wedding Leads",
      "Billed ₹23,997 for 3 Months (₹7,999/mo, Incl. GST)",
      "Unlimited Verified Customer Inquiries",
      "Direct WhatsApp, Phone & Email Alerts",
    ],
  },
  {
    id: "plan_above100_halfyearly",
    name: "Partner Pro Above 100 PAX (Half-Yearly Plan)",
    shortLabel: "Above 100 PAX • 6 Mo",
    paxCategory: "above100",
    paxLabel: "Above 100 PAX (Resorts, Hotels & Banquets)",
    billingDuration: "halfYearly",
    periodLabel: "6 Months",
    months: 6,
    durationDays: 180,
    monthlyRate: 7999,
    totalPrice: 47994,
    excludesWeddingLeads: false,
    features: [
      "For Resorts, Hotels & Venues Above 100 PAX",
      "All Event Categories Incl. Wedding Leads",
      "Billed ₹47,994 for 6 Months (₹7,999/mo, Incl. GST)",
      "Priority Lead Dispatch & Verified Partner Badge",
      "High Category & City Search Placement",
    ],
  },
  {
    id: "plan_above100_yearly",
    name: "Partner Pro Above 100 PAX (Yearly Plan)",
    shortLabel: "Above 100 PAX • 12 Mo",
    paxCategory: "above100",
    paxLabel: "Above 100 PAX (Resorts, Hotels & Banquets)",
    billingDuration: "annually",
    periodLabel: "12 Months",
    months: 12,
    durationDays: 365,
    monthlyRate: 7999,
    totalPrice: 95988,
    excludesWeddingLeads: false,
    features: [
      "For Resorts, Hotels & Venues Above 100 PAX",
      "All Event Categories Incl. Wedding Leads",
      "Billed ₹95,988 for 12 Months (₹7,999/mo, Incl. GST)",
      "Highest City Ranking & Featured Spotlight",
      "Dedicated Partner Growth Manager",
    ],
  },
  {
    id: "plan_below100_quarterly",
    name: "Cafe & Restaurant Below 100 PAX (Quarterly Plan)",
    shortLabel: "Below 100 PAX • 3 Mo",
    paxCategory: "below100",
    paxLabel: "Below 100 PAX (Cafes & Restaurants)",
    billingDuration: "quarterly",
    periodLabel: "3 Months",
    months: 3,
    durationDays: 90,
    monthlyRate: 4999,
    totalPrice: 14997,
    excludesWeddingLeads: true,
    features: [
      "For Cafes & Restaurants Below 100 PAX",
      "Excludes Wedding Category Leads",
      "Billed ₹14,997 for 3 Months (₹4,999/mo, Incl. GST)",
      "Birthdays, Corporate, Kitty & Social Parties",
      "Direct WhatsApp, Phone & Email Alerts",
    ],
  },
  {
    id: "plan_below100_halfyearly",
    name: "Cafe & Restaurant Below 100 PAX (Half-Yearly Plan)",
    shortLabel: "Below 100 PAX • 6 Mo",
    paxCategory: "below100",
    paxLabel: "Below 100 PAX (Cafes & Restaurants)",
    billingDuration: "halfYearly",
    periodLabel: "6 Months",
    months: 6,
    durationDays: 180,
    monthlyRate: 4999,
    totalPrice: 29994,
    excludesWeddingLeads: true,
    features: [
      "For Cafes & Restaurants Below 100 PAX",
      "Excludes Wedding Category Leads",
      "Billed ₹29,994 for 6 Months (₹4,999/mo, Incl. GST)",
      "Priority Lead Dispatch for <100 PAX Inquiries",
      "Official Verified Partner Badge",
    ],
  },
  {
    id: "plan_below100_yearly",
    name: "Cafe & Restaurant Below 100 PAX (Yearly Plan)",
    shortLabel: "Below 100 PAX • 12 Mo",
    paxCategory: "below100",
    paxLabel: "Below 100 PAX (Cafes & Restaurants)",
    billingDuration: "annually",
    periodLabel: "12 Months",
    months: 12,
    durationDays: 365,
    monthlyRate: 4999,
    totalPrice: 59988,
    excludesWeddingLeads: true,
    features: [
      "For Cafes & Restaurants Below 100 PAX",
      "Excludes Wedding Category Leads",
      "Billed ₹59,988 for 12 Months (₹4,999/mo, Incl. GST)",
      "Top-Tier Search Ranking for <100 PAX",
      "Dedicated Partner Growth Manager",
    ],
  },
];

export const PLAN_REVENUE_MAP: Record<string, number> = {
  plan_above100_quarterly: 23997,
  plan_above100_halfyearly: 47994,
  plan_above100_yearly: 95988,
  plan_below100_quarterly: 14997,
  plan_below100_halfyearly: 29994,
  plan_below100_yearly: 59988,
  trial_30: 11,
};

export function isBelow100PlanString(plan?: string | null): boolean {
  const s = String(plan || "").toLowerCase();
  return /below[\s_-]*100|cafe|4999|14997|29994|59988|<\s*100/.test(s);
}

export function normalizeDashboardPlanKey(plan?: string | null): string {
  if (!plan) return "free";
  const p = plan.toLowerCase().trim();
  if (p === "free" || p === "none" || p === "") return "free";
  if (p.includes("trial") || p === "trial_30") return "trial_30";

  const below100 = isBelow100PlanString(p);
  const isQuarterly = p.includes("quarter") || p.includes("3 month") || p.includes("90") || p.includes("23997") || p.includes("14997");
  const isHalfYearly = p.includes("half") || p.includes("6 month") || p.includes("180") || p.includes("47994") || p.includes("29994");

  if (below100) {
    if (isQuarterly) return "plan_below100_quarterly";
    if (isHalfYearly) return "plan_below100_halfyearly";
    return "plan_below100_yearly";
  }

  if (isQuarterly) return "plan_above100_quarterly";
  if (isHalfYearly) return "plan_above100_halfyearly";
  return "plan_above100_yearly";
}
