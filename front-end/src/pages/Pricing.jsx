import { Link } from "react-router-dom";
import {
  FiCheck, FiX, FiUsers, FiZap, FiAward, FiArrowRight, FiClock, FiRefreshCw, FiShield, FiHeadphones,
} from "react-icons/fi";
import { PLANS, COMPARE, formatPrice, perMonth } from "../data/plans";
import "./pricing.css";

const ICONS = { basic: FiUsers, plus: FiZap, premium: FiAward };

const HOW = [
  ["1", "Choose a plan", "Pick Basic, Plus or Premium."],
  ["2", "Register your company", "Add your company, admin and manager."],
  ["3", "Start managing leave", "Sign in and invite your team."],
];

const PERKS = [
  [FiClock, "14-day free trial", "On Plus and Premium"],
  [FiRefreshCw, "Change anytime", "Upgrade or downgrade"],
  [FiShield, "Secure by design", "Role-based access"],
  [FiHeadphones, "Friendly support", "From Sri Lanka"],
];

const FAQ = [
  ["Is the Basic plan really free?", "Yes. Basic is free forever for teams of up to 10 employees. You can upgrade whenever your company grows."],
  ["How does billing work?", "Plans are billed once per year. Plus and Premium start with a 14-day free trial, so you can try everything first."],
  ["Can I change my plan later?", "Yes. An admin can upgrade or downgrade from the Billing page at any time."],
  ["Which payment methods are supported?", "Card, bank transfer and mobile wallet. In this project the payment screen is a demonstration only and no real money is charged."],
];

const cell = (v) =>
  v === true ? <FiCheck className="yes" aria-label="Included" /> :
  v === false ? <FiX className="no" aria-label="Not included" /> : v;

const lim = (n) => (n === Infinity ? "∞" : n);

export default function Pricing() {
  return (
    <div className="pr-page">
      <div className="pr-glow g1" aria-hidden="true" />
      <div className="pr-glow g2" aria-hidden="true" />

      <div className="pr-wrap">
        <section className="pr-hero">
          <span className="pr-pill">Simple yearly pricing</span>
          <h1>Pick the plan that <span>fits your team</span></h1>
          <p>Start free and upgrade when you grow. One yearly price, no hidden fees, and a 14-day free trial on paid plans.</p>
          <ol className="pr-how">
            {HOW.map(([n, t, d]) => (
              <li key={n}><b>{n}</b><span><strong>{t}</strong><small>{d}</small></span></li>
            ))}
          </ol>
        </section>

        <section className="pr-grid" aria-label="Plans">
          {PLANS.map((p, i) => {
            const Icon = ICONS[p.id];
            return (
              <article key={p.id} className={`pr-card ${p.badge === "Most popular" ? "pop" : ""}`} style={{ animationDelay: `${i * 90}ms` }}>
                {p.badge && <span className="pr-badge">{p.badge}</span>}
                <div className="pr-icon"><Icon /></div>
                <h3>{p.name}</h3>
                <p className="pr-tag">{p.tagline}</p>

                <div className="pr-price">
                  <span className="pr-amt">{p.price === 0 ? "Free" : formatPrice(p.price)}</span>
                  {p.price > 0 && <span className="pr-per">/ year</span>}
                </div>
                <p className="pr-sub">{p.price === 0 ? "Free forever" : `${perMonth(p.price)}`}</p>

                <div className="pr-stats">
                  <div><b>{lim(p.limits.employees)}</b><small>Employees</small></div>
                  <div><b>{lim(p.limits.leaveTypes)}</b><small>Leave types</small></div>
                  <div><b>{lim(p.limits.departments)}</b><small>Departments</small></div>
                </div>

                <ul className="pr-list">
                  {p.features.map((f) => (
                    <li key={f}><span className="pr-tick"><FiCheck /></span><span>{f}</span></li>
                  ))}
                </ul>

                <Link to={`/register-company?plan=${p.id}`} className="pr-btn">
                  {p.price === 0 ? "Start for free" : `Start ${p.trialDays}-day trial`} <FiArrowRight />
                </Link>
              </article>
            );
          })}
        </section>

        <section className="pr-perks">
          {PERKS.map(([Icon, t, d]) => (
            <div key={t}><Icon /><span><b>{t}</b><small>{d}</small></span></div>
          ))}
        </section>

        <section className="pr-section">
          <h2>Compare plans</h2>
          <p className="pr-lead">Everything side by side, so you can choose with confidence.</p>
          <div className="pr-table-wrap">
            <table className="pr-table">
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  {PLANS.map((p) => <th scope="col" key={p.id} className={p.id === "plus" ? "hl" : ""}>{p.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((row) => (
                  <tr key={row[0]}>
                    <td>{row[0]}</td>
                    <td>{cell(row[1])}</td><td className="hl">{cell(row[2])}</td><td>{cell(row[3])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="pr-section">
          <h2>Frequently asked questions</h2>
          <p className="pr-lead">Quick answers before you get started.</p>
          <div className="pr-faq">
            {FAQ.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>

        <section className="pr-cta">
          <h2>Ready to simplify leave management?</h2>
          <p>Register your company in about two minutes. Start on Basic and upgrade whenever you like.</p>
          <div className="pr-cta-btns">
            <Link to="/register-company?plan=basic" className="pr-btn white">Start for free <FiArrowRight /></Link>
            <Link to="/register-company?plan=plus" className="pr-btn ghost">Try Plus free for 14 days</Link>
          </div>
          <small className="pr-cta-note">No credit card needed to start · Upgrade or downgrade anytime</small>
        </section>

        <footer className="pr-footer">
          <nav className="pr-footer-links">
            <Link to="/login">Sign in</Link>
            <Link to="/register-company">Register company</Link>
            <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Back to top</a>
          </nav>
          <p>Demo project: payments are for demonstration only. © 2026 Leave Nest.</p>
        </footer>
      </div>
    </div>
  );
}