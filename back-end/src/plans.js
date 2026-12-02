import { pool } from "./db.js";

// Plan rules enforced on the server. Keep in sync with front-end/src/data/plans.js
export const PLAN_RANK = { basic: 0, plus: 1, premium: 2 };

export const PLAN_PRICE = { basic: 0, plus: 7900, premium: 14900 };
export const PLAN_DAYS = 365;
export const PAY_METHODS = ["card", "bank", "wallet"];

export const PLAN_LIMITS = {
  basic: { employees: 10, leaveTypes: 3, departments: 3 },
  plus: { employees: 50, leaveTypes: 10, departments: 10 },
  premium: { employees: Infinity, leaveTypes: Infinity, departments: Infinity },
};

// minimum plan needed for each locked feature
export const FEATURE_PLAN = {
  announcements: "plus",
  outbox: "plus",
  reports: "plus",
  pdfExport: "premium",
};

// A paid plan that has run past plan_ends_at counts as basic.
export async function getCompanyPlan(companyId) {
  const [[c]] = await pool.query("SELECT plan, plan_ends_at FROM companies WHERE id = ?", [companyId]);
  if (!c) return "basic";
  const plan = PLAN_RANK[c.plan] !== undefined ? c.plan : "basic";
  if (plan !== "basic" && c.plan_ends_at && new Date(c.plan_ends_at) < new Date()) return "basic";
  return plan;
}

// router.get("/", requirePlan("reports"), handler)
export function requirePlan(feature) {
  const needed = FEATURE_PLAN[feature] || "basic";
  return async (req, res, next) => {
    try {
      const plan = await getCompanyPlan(req.auth.companyId);
      if (PLAN_RANK[plan] >= PLAN_RANK[needed]) return next();
      return res.status(403).json({
        code: "PLAN_REQUIRED",
        plan,
        needed,
        message: `This feature needs the ${needed[0].toUpperCase() + needed.slice(1)} plan. Upgrade to continue.`,
      });
    } catch (err) {
      return next(err);
    }
  };
}

const COUNT_SQL = {
  employees: "SELECT COUNT(*) AS n FROM users WHERE company_id = ? AND status <> 'disabled'",
  leaveTypes: "SELECT COUNT(*) AS n FROM leave_types WHERE company_id = ?",
  departments: "SELECT COUNT(*) AS n FROM departments WHERE company_id = ?",
};
const LABEL = { employees: "employees", leaveTypes: "leave types", departments: "departments" };

// Returns an error message string when adding one more would pass the limit, else null.
export async function limitError(companyId, kind) {
  const plan = await getCompanyPlan(companyId);
  const max = PLAN_LIMITS[plan][kind];
  if (max === Infinity) return null;
  const [[row]] = await pool.query(COUNT_SQL[kind], [companyId]);
  if (row.n >= max) {
    return `Your ${plan[0].toUpperCase() + plan.slice(1)} plan allows up to ${max} ${LABEL[kind]}. Upgrade your plan to add more.`;
  }
  return null;
}

export async function usageOf(companyId) {
  const out = {};
  for (const k of Object.keys(COUNT_SQL)) {
    const [[row]] = await pool.query(COUNT_SQL[k], [companyId]);
    out[k] = row.n;
  }
  return out;
}