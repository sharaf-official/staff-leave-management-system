import { Router } from "express";
import { pool } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { PLAN_PRICE, PLAN_DAYS, PAY_METHODS, PLAN_LIMITS, getCompanyPlan, usageOf } from "../plans.js";

const router = Router();
router.use(requireAuth, requireRole("admin"));

const cap = (t) => t[0].toUpperCase() + t.slice(1);
const clean = (v) => String(v || "").trim();
const lim = (n) => (n === Infinity ? null : n);

const mapPayment = (p) => ({
  id: p.id, invoiceNo: p.invoice_no, plan: p.plan, amount: Number(p.amount),
  method: p.method, detail: p.detail, status: p.status, createdAt: p.created_at,
});

async function overview(companyId) {
  const [[c]] = await pool.query("SELECT plan, plan_ends_at FROM companies WHERE id = ?", [companyId]);
  const plan = await getCompanyPlan(companyId);
  const [rows] = await pool.query("SELECT * FROM payments WHERE company_id = ? ORDER BY id DESC LIMIT 50", [companyId]);
  const l = PLAN_LIMITS[plan];
  return {
    plan,
    storedPlan: c?.plan || "basic",
    expired: (c?.plan || "basic") !== plan,
    planEndsAt: c?.plan_ends_at || null,
    usage: await usageOf(companyId),
    limits: { employees: lim(l.employees), leaveTypes: lim(l.leaveTypes), departments: lim(l.departments) },
    payments: rows.map(mapPayment),
  };
}

// current plan, usage and invoice history
router.get("/", async (req, res) => {
  res.json(await overview(req.auth.companyId));
});

// change plan (demo payment: card number / CVC never reach the server)
router.post("/change", async (req, res) => {
  const companyId = req.auth.companyId;
  const target = clean(req.body.plan).toLowerCase();
  if (!(target in PLAN_PRICE)) return res.status(400).json({ message: "Choose a valid plan." });

  const current = await getCompanyPlan(companyId);
  const [[row]] = await pool.query("SELECT plan, plan_ends_at FROM companies WHERE id = ?", [companyId]);
  const stillActive = row?.plan === current && current !== "basic";
  if (target === "basic" && (row?.plan || "basic") === "basic") {
    return res.status(400).json({ message: "You are already on the Basic plan." });
  }

  // downgrade check: current usage must fit the new plan
  const usage = await usageOf(companyId);
  const lims = PLAN_LIMITS[target];
  const labels = { employees: "employees", leaveTypes: "leave types", departments: "departments" };
  for (const k of Object.keys(labels)) {
    if (usage[k] > lims[k]) {
      return res.status(400).json({
        message: `The ${cap(target)} plan allows up to ${lims[k]} ${labels[k]}, but you have ${usage[k]}. Remove some first, then switch.`,
      });
    }
  }

  const payment = req.body.payment || {};
  if (target !== "basic" && !PAY_METHODS.includes(payment.method)) {
    return res.status(400).json({ message: "Choose a payment method." });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let receipt = null;
    let endsAt = null;

    if (target === "basic") {
      await conn.query("UPDATE companies SET plan = 'basic', plan_ends_at = NULL WHERE id = ?", [companyId]);
    } else {
      // renewing the same plan early adds a year to the current end date, otherwise a year from today
      const base = stillActive && target === current && row.plan_ends_at && new Date(row.plan_ends_at) > new Date()
        ? new Date(row.plan_ends_at) : new Date();
      base.setDate(base.getDate() + PLAN_DAYS);
      endsAt = base;
      await conn.query("UPDATE companies SET plan = ?, plan_ends_at = ? WHERE id = ?", [target, endsAt, companyId]);

      const last4 = /^\d{4}$/.test(String(payment.last4 || "")) ? payment.last4 : "";
      const detail = payment.method === "card" ? (last4 ? `**** ${last4}` : null) : clean(payment.detail).slice(0, 60) || null;
      const [pm] = await conn.query(
        "INSERT INTO payments (company_id, plan, amount, method, detail, status) VALUES (?,?,?,?,?,'paid')",
        [companyId, target, PLAN_PRICE[target], payment.method, detail]
      );
      const invoiceNo = `LN-${new Date().getFullYear()}-${String(pm.insertId).padStart(5, "0")}`;
      await conn.query("UPDATE payments SET invoice_no = ? WHERE id = ?", [invoiceNo, pm.insertId]);
      const methodLabel =
        payment.method === "card" ? `Card ending ${last4 || "----"}` :
        payment.method === "bank" ? `Bank transfer (${detail || "bank"})` : `${detail || "Mobile"} wallet`;
      receipt = { invoiceNo, plan: target, amount: PLAN_PRICE[target], method: payment.method, methodLabel, status: "paid", validUntil: endsAt };
    }
    await conn.commit();
    res.json({ ok: true, plan: target, planEndsAt: endsAt, payment: receipt });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export default router;