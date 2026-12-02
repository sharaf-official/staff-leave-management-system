import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FiCheck, FiAlertCircle, FiCreditCard, FiRefreshCw, FiArrowRight, FiFileText } from "react-icons/fi";
import { api } from "../api";
import PlanPicker from "../components/PlanPicker";
import PaymentStep from "../components/PaymentStep";
import { emptyPay, validatePay, payPayload, fmtDate } from "../data/payment";
import { getPlan, rank, formatPrice } from "../data/plans";
import "./billing.css";

const USAGE = [
  ["employees", "Employees"],
  ["leaveTypes", "Leave types"],
  ["departments", "Departments"],
];

const METHOD_LABEL = { card: "Card", bank: "Bank transfer", wallet: "Mobile wallet" };

export default function Billing() {
  const [params] = useSearchParams();
  const wanted = params.get("plan");
  const [data, setData] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [target, setTarget] = useState("");
  const [pay, setPay] = useState(emptyPay);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    let alive = true;
    api("/billing")
      .then((res) => {
        if (!alive) return;
        setData(res);
        setTarget(["basic", "plus", "premium"].includes(wanted) ? wanted : res.plan);
      })
      .catch((e) => {
        if (alive) setLoadErr((e && e.message) || "Could not load billing details.");
      });
    return () => { alive = false; };
  }, [wanted]);

  if (loadErr) return <div className="card bl-pad"><p className="bl-error"><FiAlertCircle /> {loadErr}</p></div>;
  if (!data) return <div className="card bl-pad"><p>Loading billing details...</p></div>;

  const cur = getPlan(data.plan);
  const tgt = getPlan(target || data.plan);
  const same = tgt.id === data.plan;
  const paid = tgt.price > 0;
  const direction = rank(tgt.id) > rank(data.plan) ? "Upgrade" : "Change";
  const canRenew = same && paid;
  const actionable = !same || canRenew;

  const submit = async () => {
    setFormError("");
    if (paid) {
      const pe = validatePay(pay);
      if (Object.keys(pe).length) return setErrors(pe);
    }
    setSaving(true);
    try {
      const res = await api("/billing/change", {
        method: "POST",
        body: { plan: tgt.id, ...(paid ? { payment: payPayload(pay) } : {}) },
      });
      setDone(res);
    } catch (e) {
      setFormError((e && e.message) || "Could not change the plan.");
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    const p = getPlan(done.plan);
    return (
      <div className="bl-wrap">
        <div className="card bl-done">
          <span className="bl-done-ico"><FiCheck /></span>
          <h2>{done.payment ? "Payment successful" : "Plan updated"}</h2>
          <p>Your company is now on the <b>{p.name}</b> plan.</p>
          {done.payment && (
            <div className="bl-receipt">
              <div><span>Invoice</span><b>{done.payment.invoiceNo}</b></div>
              <div><span>Payment method</span><b>{done.payment.methodLabel}</b></div>
              <div><span>Valid until</span><b>{fmtDate(done.payment.validUntil)}</b></div>
              <div className="tot"><span>Paid today</span><b>{formatPrice(done.payment.amount)}</b></div>
            </div>
          )}
          <small>Demo payment: no real money was charged.</small>
          <button type="button" className="btn" onClick={() => window.location.reload()}>Done <FiArrowRight /></button>
        </div>
      </div>
    );
  }

  return (
    <div className="bl-wrap">
      <div className="bl-head">
        <h1>Billing &amp; Plan</h1>
        <p>See your current plan, usage and invoices, or change your plan.</p>
      </div>

      {data.expired && (
        <div className="bl-alert"><FiAlertCircle /> Your {getPlan(data.storedPlan).name} plan has expired, so the company is on Basic. Renew below to get your features back.</div>
      )}

      <section className="card bl-current">
        <div className="bl-cur-top">
          <div>
            <small>Current plan</small>
            <h2>{cur.name}<span className="bl-pill">{data.plan === "basic" ? "Free" : "Active"}</span></h2>
            <p>{cur.tagline}</p>
          </div>
          <div className="bl-cur-price">
            <b>{cur.price === 0 ? "Free" : formatPrice(cur.price)}</b>
            <span>{cur.price === 0 ? "forever" : "per year"}</span>
            {data.planEndsAt && data.plan !== "basic" && <small>Valid until {fmtDate(data.planEndsAt)}</small>}
          </div>
        </div>

        <div className="bl-usage">
          {USAGE.map(([k, label]) => {
            const max = data.limits[k];
            const used = data.usage[k];
            const pct = max ? Math.min(100, Math.round((used / max) * 100)) : 8;
            return (
              <div key={k} className="bl-use">
                <div className="bl-use-top"><span>{label}</span><b>{used} / {max === null ? "Unlimited" : max}</b></div>
                <div className="bl-bar"><i className={pct >= 90 && max ? "hot" : ""} style={{ width: `${pct}%` }} /></div>
              </div>
            );
          })}
        </div>
        <Link to="/pricing" className="bl-link">Compare all plans <FiArrowRight /></Link>
      </section>

      <section className="card bl-change">
        <h2><FiRefreshCw /> Change plan</h2>
        <p className="bl-sub">Choose a plan. Paid plans are billed once per year.</p>

        <div className="bl-dark">
          <PlanPicker value={target || data.plan} onChange={(id) => { setTarget(id); setErrors({}); setFormError(""); }} />

          {formError && <div className="bl-error"><FiAlertCircle /> {formError}</div>}

          {actionable && paid && (
            <div className="bl-pay">
              <PaymentStep plan={tgt.id} pay={pay} setPay={setPay} errors={errors} setErrors={setErrors} companyName="" />
            </div>
          )}

          {!same && tgt.price === 0 && (
            <p className="bl-note">Switching to Basic is free. Paid features are locked right away, and your data is kept. You may need to remove some employees, departments or leave types first if you are over the Basic limits.</p>
          )}
        </div>

        <div className="bl-actions">
          <button type="button" className="btn" onClick={submit} disabled={!actionable || saving}>
            {saving ? "Please wait..." : same
              ? (paid ? <>Renew {tgt.name} for {formatPrice(tgt.price)} <FiCreditCard /></> : "You are on this plan")
              : paid ? <>{direction} to {tgt.name} · Pay {formatPrice(tgt.price)} <FiCreditCard /></> : <>Switch to {tgt.name}</>}
          </button>
        </div>
      </section>

      <section className="card bl-history">
        <h2><FiFileText /> Payment history</h2>
        {data.payments.length === 0 ? (
          <p className="bl-sub">No payments yet. Basic is free.</p>
        ) : (
          <div className="bl-table">
            <table>
              <thead><tr><th>Invoice</th><th>Date</th><th>Plan</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {data.payments.map((p) => (
                  <tr key={p.id}>
                    <td data-label="Invoice">{p.invoiceNo || "-"}</td>
                    <td data-label="Date">{fmtDate(p.createdAt)}</td>
                    <td data-label="Plan">{getPlan(p.plan).name}</td>
                    <td data-label="Method">{METHOD_LABEL[p.method] || p.method}{p.detail ? ` · ${p.detail}` : ""}</td>
                    <td data-label="Amount">{formatPrice(p.amount)}</td>
                    <td data-label="Status"><span className="bl-ok">{p.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}