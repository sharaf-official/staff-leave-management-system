import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiCheck, FiX, FiArrowRight, FiChevronDown } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { PLANS, COMPARE, formatPrice, perMonth } from "../data/plans";
import "./pricing.css";

const FAQ = [
  ["Is the Basic plan really free?", "Yes. Basic is free forever for teams of up to 10 employees."],
  ["How does billing work?", "Plus and Premium are paid once per year. No monthly charges, no hidden fees."],
  ["Can I change my plan later?", "Yes. An admin can upgrade or downgrade at any time."],
  ["Which payment methods work?", "Card, bank transfer and mobile wallet. In this project payment is a demonstration only, so no real money is charged."],
];

const lim = (n) => (n === Infinity ? "Unlimited" : n);
const mark = (v) =>
  v === true ? <i className="pn-on"><FiCheck /></i> :
  v === false ? <i className="pn-off"><FiX /></i> : <em>{v}</em>;

// Where a plan button goes: new visitors register, a signed-in company changes plan on the Billing page.
function PlanButton({ user, planId, className, children }) {
  if (!user) return <Link to={`/register-company?plan=${planId}`} className={className}>{children}</Link>;
  if (user.role === "admin") return <Link to={`/billing?plan=${planId}`} className={className}>{children}</Link>;
  return <span className={`${className} pn-disabled`}>Ask your admin to change the plan</span>;
}

export default function Pricing() {
  const { user } = useAuth();
  const [openPlan, setOpenPlan] = useState(null);
  const [openFaq, setOpenFaq] = useState(null);
  const rootRef = useRef(null);

  useEffect(() => {
    const els = rootRef.current ? rootRef.current.querySelectorAll(".pn-rv") : [];
    if (typeof IntersectionObserver === "undefined") {
      els.forEach((el) => el.setAttribute("data-in", "1"));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.setAttribute("data-in", "1"); io.unobserve(e.target); }
      }),
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="pn" ref={rootRef}>
      <section className="pn-top">
        <div className="pn-top-in">
          <p className="pn-kicker">Leave Nest pricing</p>
          <h1>Pay once a year.<br />Manage leave all year.</h1>
          <p className="pn-lead">Three plans, one yearly price in LKR. Start on Basic for free and move up when your team grows.</p>
        </div>
      </section>

      <main className="pn-body">
        <div className="pn-list">
          {PLANS.map((p, i) => (
            <article key={p.id} className={`pn-row pn-rv ${p.badge === "Most popular" ? "hot" : ""} ${openPlan === p.id ? "open" : ""}`} style={{ "--d": `${i * 120}ms` }}>
              <div className="pn-num">0{i + 1}</div>

              <div className="pn-info">
                <div className="pn-title">
                  <h2>{p.name}</h2>
                  {p.badge && <span className="pn-tagpill">{p.badge}</span>}
                </div>
                <p>{p.tagline}</p>
                <ul className="pn-chips">
                  <li><b>{lim(p.limits.employees)}</b> employees</li>
                  <li><b>{lim(p.limits.leaveTypes)}</b> leave types</li>
                  <li><b>{lim(p.limits.departments)}</b> departments</li>
                </ul>
                <button
                  type="button"
                  className="pn-toggle"
                  aria-expanded={openPlan === p.id}
                  onClick={() => setOpenPlan(openPlan === p.id ? null : p.id)}
                >
                  What is included <FiChevronDown />
                </button>
                <div className="pn-panel" aria-hidden={openPlan !== p.id}>
                  <div>
                    <ul>
                      {p.features.map((f, k) => (
                        <li key={f} style={{ "--k": k }}><FiCheck />{f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="pn-buy">
                <div className="pn-price">
                  <strong>{p.price === 0 ? "Free" : formatPrice(p.price)}</strong>
                  <span>{p.price === 0 ? "forever" : `per year · ${perMonth(p.price)}`}</span>
                </div>
                <PlanButton user={user} planId={p.id} className="pn-go">
                  {user
                    ? (p.id === user.plan ? "Your current plan" : `Switch to ${p.name}`)
                    : (p.price === 0 ? "Start free" : `Get ${p.name}`)} <FiArrowRight />
                </PlanButton>
              </div>
            </article>
          ))}
        </div>

        <section className="pn-sec pn-rv">
          <h2>Feature by feature</h2>
          <div className="pn-cmp">
            <div className="pn-cmp-h"><span /><b>Basic</b><b>Plus</b><b>Premium</b></div>
            {COMPARE.map((r, i) => (
              <div className="pn-cmp-r" key={r[0]} style={{ "--k": i }}>
                <span>{r[0]}</span>
                <div>{mark(r[1])}</div><div>{mark(r[2])}</div><div>{mark(r[3])}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="pn-sec pn-rv">
          <h2>Common questions</h2>
          <div className="pn-faq">
            {FAQ.map(([q, a], i) => (
              <div key={q} className={`pn-q ${openFaq === i ? "open" : ""}`}>
                <button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  {q}<FiChevronDown />
                </button>
                <div className="pn-panel" aria-hidden={openFaq !== i}><div><p>{a}</p></div></div>
              </div>
            ))}
          </div>
        </section>

        <footer className="pn-foot pn-rv">
          {user ? (
            <nav><Link to={user.role === "admin" ? "/billing" : "/dashboard"}>{user.role === "admin" ? "Go to Billing & Plan" : "Back to dashboard"}</Link></nav>
          ) : (
            <>
              <Link to="/register-company?plan=basic" className="pn-go big">Start free <FiArrowRight /></Link>
              <nav><Link to="/login">Sign in</Link></nav>
            </>
          )}
          <p>Demo project: payments are for demonstration only. © 2026 Leave Nest.</p>
        </footer>
      </main>
    </div>
  );
}