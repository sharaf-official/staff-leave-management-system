// Single source of truth for the three Leave Nest plans.
// Prices are per YEAR in LKR. Change a price or feature here and every page updates.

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
      "3 leave types (Annual, Sick, Casual)",
      "Up to 3 departments",
      "Company holidays calendar",
      "In-app notifications",
      "Basic summary report",
      "Community support",
    ],
  },
  {
    id: "plus",
    name: "Plus",
    tagline: "For growing companies",
    price: 7900,
    trialDays: 14,
    badge: "Most popular",
    limits: { employees: 50, leaveTypes: 10, departments: 10 },
    features: [
      "Up to 50 employees",
      "Everything in Basic",
      "Up to 10 custom leave types",
      "Up to 10 departments",
      "Company announcements",
      "Email invitations and email outbox",
      "Department-wise reports",
      "Email support",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    tagline: "For large organisations",
    price: 14900,
    trialDays: 14,
    badge: "Best value",
    limits: { employees: Infinity, leaveTypes: Infinity, departments: Infinity },
    features: [
      "Unlimited employees",
      "Everything in Plus",
      "Unlimited leave types and departments",
      "Advanced reports with PDF / CSV export",
      "Priority support",
      "Early access to new features",
    ],
  },
];

// rows for the comparison table: [label, basic, plus, premium]  (true / false / text)
export const COMPARE = [
  ["Employees", "Up to 10", "Up to 50", "Unlimited"],
  ["Roles (Admin, Manager, Employee)", true, true, true],
  ["Apply, approve and reject leave", true, true, true],
  ["Leave types", "3", "Up to 10 custom", "Unlimited"],
  ["Departments", "3", "10", "Unlimited"],
  ["Holidays calendar", true, true, true],
  ["Announcements", false, true, true],
  ["Notifications", "In-app", "In-app + email", "In-app + email"],
  ["Email invitations and outbox", false, true, true],
  ["Reports", "Basic summary", "Department reports", "Advanced + PDF / CSV"],
  ["Support", "Community", "Email", "Priority"],
  ["Free trial", "-", "14 days", "14 days"],
];

export const getPlan = (id) => PLANS.find((p) => p.id === id) || PLANS[0];

export const formatPrice = (n) => (n === 0 ? "Free" : `LKR ${n.toLocaleString("en-US")}`);

export const perMonth = (n) => (n === 0 ? "" : `about LKR ${Math.round(n / 12).toLocaleString("en-US")} / month`);