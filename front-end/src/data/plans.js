// Single source of truth for the three Leave Nest plans.
// Prices are per YEAR in LKR. Change a price or feature here and every page updates.

export const PLAN_ORDER = ["basic", "plus", "premium"];

export const PLANS = [
  {
    id: "basic",
    name: "Basic",
    tagline: "For small teams getting started",
    price: 0,
    trialDays: 0,
    badge: "",
    limits: { employees: 10, leaveTypes: 3, departments: 3 },
    features: [
      "Up to 10 employees",
      "Admin, Manager and Employee roles",
      "Apply, approve and reject leave",
      "Leave history and dashboard summary",
      "Employees, departments and leave types",
      "Company holidays calendar",
      "In-app notifications",
      "Community support",
    ],
  },
  {
    id: "plus",
    name: "Plus",
    tagline: "For growing companies",
    price: 7900,
    trialDays: 0,
    badge: "Most popular",
    limits: { employees: 50, leaveTypes: 10, departments: 10 },
    features: [
      "Up to 50 employees",
      "Everything in Basic",
      "Company announcements",
      "Email invitations and email outbox",
      "Leave reports",
      "Up to 10 leave types and departments",
      "Email support",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    tagline: "For large organisations",
    price: 14900,
    trialDays: 0,
    badge: "Best value",
    limits: { employees: Infinity, leaveTypes: Infinity, departments: Infinity },
    features: [
      "Unlimited employees",
      "Everything in Plus",
      "Reports with PDF export",
      "Unlimited leave types and departments",
      "Priority support",
      "Early access to new features",
    ],
  },
];

// Pages that are locked on lower plans. Value = the lowest plan that unlocks it.
export const FEATURE_PLAN = {
  announcements: "plus",
  outbox: "plus",
  reports: "plus",
};

export const FEATURE_LABEL = {
  announcements: "Announcements",
  outbox: "Email Outbox",
  reports: "Reports",
};

// rows for the comparison table: [label, basic, plus, premium]  (true / false / text)
export const COMPARE = [
  ["Employees", "Up to 10", "Up to 50", "Unlimited"],
  ["Roles (Admin, Manager, Employee)", true, true, true],
  ["Apply, approve and reject leave", true, true, true],
  ["Leave history and dashboard", true, true, true],
  ["Departments and leave types", "3 each", "10 each", "Unlimited"],
  ["Holidays calendar", true, true, true],
  ["In-app notifications", true, true, true],
  ["Announcements", false, true, true],
  ["Email invitations and outbox", false, true, true],
  ["Leave reports", false, true, true],
  ["Reports PDF export", false, false, true],
  ["Support", "Community", "Email", "Priority"],
  ["Billing", "Free", "Yearly", "Yearly"],
];

export const getPlan = (id) => PLANS.find((p) => p.id === id) || PLANS[0];

export const rank = (id) => Math.max(0, PLAN_ORDER.indexOf(id));

// can a company on `planId` open this feature?
export const planAllows = (planId, feature) => {
  const need = FEATURE_PLAN[feature];
  return !need || rank(planId) >= rank(need);
};

export const formatPrice = (n) => (n === 0 ? "Free" : `LKR ${n.toLocaleString("en-US")}`);

export const perMonth = (n) => (n === 0 ? "" : `about LKR ${Math.round(n / 12).toLocaleString("en-US")} / month`);