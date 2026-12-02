import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  FiArrowLeft, FiArrowRight, FiCheck, FiCheckCircle, FiAlertCircle, FiMail, FiBriefcase, FiUser, FiUsers,
  FiClipboard, FiCopy, FiMessageCircle, FiCreditCard, FiLock,
} from "react-icons/fi";
import Logo from "../components/Logo";
import { api } from "../api";
import PlanPicker from "../components/PlanPicker";
import PaymentStep from "../components/PaymentStep";
import { emptyPay, validatePay, payPayload, fmtDate } from "../data/payment";
import { PLANS, getPlan, formatPrice, perMonth } from "../data/plans";
import "./register.css";

const STEP_DEFS = {
  company: { label: "Company", icon: FiBriefcase },
  admin: { label: "Admin", icon: FiUser },
  manager: { label: "Manager", icon: FiUsers },
  plan: { label: "Plan", icon: FiCreditCard },
  review: { label: "Review", icon: FiClipboard },
  payment: { label: "Payment", icon: FiLock },
};
const industries = ["Technology", "Retail", "Manufacturing", "Education", "Healthcare", "Finance", "Hospitality", "Construction", "Other"];
const sizes = ["1-10", "11-50", "51-200", "201-500", "500+"];
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

const maskEmail = (email) => {
  const [local, domain] = email.split("@");
  return `${local[0]}***@${domain}`;
};

const waNumber = (phone) => {
  const d = String(phone || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("94")) return d;
  if (d.startsWith("0")) return `94${d.slice(1)}`;
  return d;
};

const shareText = (c, companyName) =>
`Hi ${c.name.split(" ")[0]},

${companyName} has been registered on Leave Nest and you are the ${c.role.toLowerCase()}.

Sign in: ${window.location.origin}/#/login
Email: ${c.email}
Temporary password: ${c.tempPassword}

You must change this password the first time you sign in. It is valid for 7 days.`;

export default function RegisterCompany() {
  const [params] = useSearchParams();
  // coming from the pricing page (?plan=plus) means the plan is already chosen, so the Plan step is skipped
  const planFromLink = PLANS.some((p) => p.id === params.get("plan"));
  const [plan, setPlan] = useState(planFromLink ? params.get("plan") : "basic");
  // Plan -> Register -> Review -> Payment (paid plans only) -> Success
  const paid = getPlan(plan).price > 0;
  const keys = [
    "company", "admin", "manager",
    ...(planFromLink ? [] : ["plan"]),
    "review",
    ...(paid ? ["payment"] : []),
  ];
  const steps = keys.map((k) => STEP_DEFS[k]);
  const last = keys.length - 1;
  const [step, setStep] = useState(0);
  const key = keys[step];
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [sendEmails, setSendEmails] = useState(true);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState("");
  const [company, setCompany] = useState({
    name: "", registrationNo: "", industry: "Technology", size: "1-10", phone: "", email: "", address: "", city: "", country: "Sri Lanka",
  });
  const [admin, setAdmin] = useState({ name: "", email: "", phone: "" });
  const [manager, setManager] = useState({ name: "", email: "", department: "" });
  const [pay, setPay] = useState(emptyPay);

  // field -> error key (admin/manager fields share names with company, so they use prefixed error keys)
  const bind = (state, setState, prefix = "") => (e) => {
    const { name, value } = e.target;
    setState({ ...state, [name]: value });
    setErrors({ ...errors, [prefix + name]: "" });
    setFormError("");
  };

  const validate = (s) => {
    const e = {};
    if (s === 0) {
      if (!company.name.trim()) e.name = "Enter the company name.";
      if (!company.phone.trim()) e.phone = "Enter a contact phone number.";
      if (!emailOk(company.email)) e.email = "Enter a valid company email.";
      if (!company.city.trim()) e.city = "Enter the city.";
    }
    if (s === 1) {
      if (!admin.name.trim()) e.aname = "Enter the admin's full name.";
      if (!emailOk(admin.email)) e.aemail = "Enter the admin's real email address.";
    }
    if (s === 2) {
      if (!manager.name.trim()) e.mname = "Enter the manager's full name.";
      if (!emailOk(manager.email)) e.memail = "Enter the manager's real email address.";
      else if (manager.email.trim().toLowerCase() === admin.email.trim().toLowerCase())
        e.memail = "Manager email must be different from the admin email.";
      if (!manager.department.trim()) e.mdepartment = "Enter the manager's department.";
    }
    return e;
  };

  const next = () => {
    const e = validate(step);
    if (Object.keys(e).length) return setErrors(e);
    if (key === "review" && !confirm) return setFormError("Please confirm that the details are correct.");
    setErrors({});
    setFormError("");
    setStep(step + 1);
  };

  // which step should the user go back to for a server error?
  const stepForError = (message) => {
    const m = message.toLowerCase();
    if (m.startsWith("admin and manager")) return 2;
    if (m.includes(admin.email.trim().toLowerCase())) return 1;
    if (m.includes(manager.email.trim().toLowerCase())) return 2;
    if (m.includes("admin")) return 1;
    if (m.includes("manager")) return 2;
    return 0;
  };

  const submit = async () => {
    if (saving) return;
    if (!confirm) return setFormError("Please confirm that the details are correct.");
    if (paid) {
      const pe = validatePay(pay);
      if (Object.keys(pe).length) return setErrors(pe);
    }
    setSaving(true);
    try {
      const body = { company, admin, manager, plan, sendEmails, ...(paid ? { payment: payPayload(pay) } : {}) };
      const res = await api("/auth/register-company", { method: "POST", body });
      setResult(res);
    } catch (err) {
      setFormError(err.message);
      setStep(stepForError(err.message));
      setErrors({});
    } finally {
      setSaving(false);
    }
  };

  const copy = async (c) => {
    try {
      await navigator.clipboard.writeText(shareText(c, company.name));
      setCopied(c.email);
      setTimeout(() => setCopied(""), 2500);
    } catch {
      /* clipboard blocked */
    }
  };

  const err = (key) => errors[key] && <p className="rc-err">{errors[key]}</p>;

  const shapes = (
    <div className="lg-bg" aria-hidden="true">
      <span className="lg-shape lg-pill p1" /><span className="lg-shape lg-pill p2" />
      <span className="lg-shape lg-ring r1" /><span className="lg-shape lg-ring r2" />
      <span className="lg-shape lg-circle" /><span className="lg-shape lg-orb o1" /><span className="lg-shape lg-orb o2" />
    </div>
  );

  /* ---------- success ---------- */
  if (result) {
    const credentials = result.credentials || [];
    const recipients = result.recipients || [];
    const allEmailed = credentials.length === 0;
    return (
      <div className="lg-page rc-page">
        {shapes}
        <main className="lg-center solo">
          <div className="lg-card rc-card" role="status">
            <div className="fl-done">
              <span className="fl-done-icon"><FiCheckCircle /></span>
              <h1>{company.name} is registered!</h1>
              <p className="lg-hint">
                {allEmailed
                  ? "Invitation emails with a temporary password were sent to:"
                  : "The company, admin and manager accounts were created for:"}
              </p>
            </div>
            {result.payment && (
              <div className="rc-receipt">
                <h3>Receipt · {result.payment.invoiceNo}</h3>
                <div><span>Plan</span><span>{getPlan(result.payment.plan).name} (yearly)</span></div>
                <div><span>Payment method</span><span>{result.payment.methodLabel}</span></div>
                <div><span>Valid until</span><span>{fmtDate(result.payment.validUntil)}</span></div>
                <div className="tot"><span>Paid today</span><span>{formatPrice(result.payment.amount)}</span></div>
              </div>
            )}
            {!result.payment && result.plan && (
              <p className="lg-hint">Plan: <b>{getPlan(result.plan).name}</b> (free).</p>
            )}

            <ul className="rc-sent">
              {recipients.map((r) => (
                <li key={r.email}>
                  <FiMail />
                  <span>
                    <b>{r.role}</b> {r.name}
                    <small>{maskEmail(r.email)} · {r.emailed ? "Email sent" : "Email not sent"}</small>
                  </span>
                </li>
              ))}
            </ul>

            {!allEmailed && (
              <>
                <p className="lg-hint">
                  Real email is not connected, so share these login details yourself (for example on WhatsApp). The
                  temporary passwords are shown only now and expire in 7 days.
                </p>
                <details className="rc-preview" open>
                  <summary>Login details to share</summary>
                  {credentials.map((c) => (
                    <div className="rc-mail" key={c.email}>
                      <b>{c.role}: {c.name}</b>
                      <small>{c.email}</small>
                      <pre>{shareText(c, company.name)}</pre>
                      <div className="rc-nav">
                        <button type="button" className="rc-back" onClick={() => copy(c)}>
                          <FiCopy /> {copied === c.email ? "Copied" : "Copy"}
                        </button>
                        <a
                          className="rc-back"
                          target="_blank"
                          rel="noreferrer"
                          href={`https://wa.me/${c.role === "Admin" ? waNumber(admin.phone) : ""}?text=${encodeURIComponent(shareText(c, company.name))}`}
                        >
                          <FiMessageCircle /> WhatsApp
                        </a>
                      </div>
                    </div>
                  ))}
                </details>
              </>
            )}

            <p className="lg-hint">
              Sign in with the temporary password and choose your own password on the first login.
            </p>
            <Link to="/login" className="lg-submit rc-go">Go to sign in <FiArrowRight className="lg-arrow" /></Link>
          </div>
        </main>
      </div>
    );
  }

  /* ---------- wizard ---------- */
  return (
    <div className="lg-page rc-page rg-page">
      <div className="rg-shell">
        <aside className="rg-side">
          <Link to="/login" className="rg-brand">
            <span className="rg-logo"><Logo size={22} /></span>
            <span><b>Leave Nest</b><small>Staff Leave Management</small></span>
          </Link>

          <div className="rg-intro">
            <h1>Set up your company<br /><em>in a few minutes</em></h1>
            <p>Create your workspace, add an admin and a manager, and your team can start requesting leave today.</p>
          </div>

          <ol className="rg-steps" aria-label="Registration progress">
            {steps.map((s, i) => (
              <li key={s.label} className={i === step ? "on" : i < step ? "done" : ""} aria-current={i === step ? "step" : undefined}>
                <span className="rg-dot">{i < step ? <FiCheck /> : <s.icon />}</span>
                <span className="rg-lab"><b>{s.label}</b><small>Step {i + 1} of {steps.length}</small></span>
              </li>
            ))}
          </ol>

          <div className="rg-plan">
            <small>Your plan</small>
            <div>
              <b>{getPlan(plan).name}</b>
              <span>{getPlan(plan).price === 0 ? "Free" : `${formatPrice(getPlan(plan).price)} / year`}</span>
            </div>
            {planFromLink && <Link to="/pricing">Change plan</Link>}
          </div>
        </aside>

        <section className="lg-card rc-card rg-card">
          <div className="rg-bar" aria-hidden="true"><i style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
          <div className="rg-head">
            <span className="rg-eyebrow">Step {step + 1} of {steps.length}</span>
            <h2>{steps[step].label === "Review" ? "Review and confirm" : steps[step].label === "Payment" ? "Secure your plan" : `${steps[step].label} details`}</h2>
          </div>

          {formError && <div className="lg-error" role="alert"><FiAlertCircle /> {formError}</div>}

          <div className="rg-pane" key={step}>
          {step === 0 && (
            <div className="rc-grid">
              <div className="rc-field rc-wide"><label htmlFor="c-name">Company name</label>
                <input id="c-name" name="name" value={company.name} onChange={bind(company, setCompany)} />{err("name")}</div>
              <div className="rc-field"><label htmlFor="c-reg">Registration no. (optional)</label>
                <input id="c-reg" name="registrationNo" value={company.registrationNo} onChange={bind(company, setCompany)} /></div>
              <div className="rc-field"><label htmlFor="c-ind">Industry</label>
                <select id="c-ind" name="industry" value={company.industry} onChange={bind(company, setCompany)}>
                  {industries.map((x) => <option key={x}>{x}</option>)}</select></div>
              <div className="rc-field"><label htmlFor="c-size">Company size</label>
                <select id="c-size" name="size" value={company.size} onChange={bind(company, setCompany)}>
                  {sizes.map((x) => <option key={x}>{x}</option>)}</select></div>
              <div className="rc-field"><label htmlFor="c-phone">Phone</label>
                <input id="c-phone" name="phone" value={company.phone} onChange={bind(company, setCompany)} placeholder="+94 11 234 5678" />{err("phone")}</div>
              <div className="rc-field rc-wide"><label htmlFor="c-email">Company email</label>
                <input id="c-email" name="email" type="email" value={company.email} onChange={bind(company, setCompany)} />{err("email")}</div>
              <div className="rc-field rc-wide"><label htmlFor="c-addr">Address</label>
                <input id="c-addr" name="address" value={company.address} onChange={bind(company, setCompany)} /></div>
              <div className="rc-field"><label htmlFor="c-city">City</label>
                <input id="c-city" name="city" value={company.city} onChange={bind(company, setCompany)} />{err("city")}</div>
              <div className="rc-field"><label htmlFor="c-country">Country</label>
                <input id="c-country" name="country" value={company.country} onChange={bind(company, setCompany)} /></div>
            </div>
          )}

          {step === 1 && (
            <div className="rc-grid">
              <p className="lg-hint rc-wide">The admin manages employees, departments and leave types. Use a real email: the invitation is sent there.</p>
              <div className="rc-field rc-wide"><label htmlFor="a-name">Admin full name</label>
                <input id="a-name" name="name" value={admin.name} onChange={bind(admin, setAdmin, "a")} />{err("aname")}</div>
              <div className="rc-field"><label htmlFor="a-email">Admin email</label>
                <input id="a-email" name="email" type="email" value={admin.email} onChange={bind(admin, setAdmin, "a")} />{err("aemail")}</div>
              <div className="rc-field"><label htmlFor="a-phone">Phone / WhatsApp (optional)</label>
                <input id="a-phone" name="phone" value={admin.phone} onChange={bind(admin, setAdmin, "a")} placeholder="077 123 4567" /></div>
            </div>
          )}

          {step === 2 && (
            <div className="rc-grid">
              <p className="lg-hint rc-wide">The manager approves leave requests. You can add more managers later from the Employees page.</p>
              <div className="rc-field rc-wide"><label htmlFor="m-name">Manager full name</label>
                <input id="m-name" name="name" value={manager.name} onChange={bind(manager, setManager, "m")} />{err("mname")}</div>
              <div className="rc-field"><label htmlFor="m-email">Manager email</label>
                <input id="m-email" name="email" type="email" value={manager.email} onChange={bind(manager, setManager, "m")} />{err("memail")}</div>
              <div className="rc-field"><label htmlFor="m-dep">Department</label>
                <input id="m-dep" name="department" value={manager.department} onChange={bind(manager, setManager, "m")} />{err("mdepartment")}</div>
            </div>
          )}

          {key === "plan" && (
            <div className="rc-grid">
              <p className="lg-hint rc-wide">Choose a plan for {company.name || "your company"}. Plans are billed yearly and you can change later.</p>
              <div className="rc-wide"><PlanPicker value={plan} onChange={setPlan} /></div>
            </div>
          )}

          {key === "review" && (
            <div className="rc-review">
              <section><h3>Company</h3>
                <p><b>{company.name}</b></p>
                <p>{company.industry} · {company.size} staff</p>
                <p>{[company.address, company.city, company.country].filter(Boolean).join(", ")}</p>
                <p>{company.phone} · {company.email}</p></section>
              <section><h3>Admin</h3><p><b>{admin.name}</b></p><p>{admin.email}</p></section>
              <section><h3>Manager</h3><p><b>{manager.name}</b> · {manager.department}</p><p>{manager.email}</p></section>
              <section><h3>Plan</h3>
                <p><b>{getPlan(plan).name}</b> · {getPlan(plan).price === 0 ? "Free" : `${formatPrice(getPlan(plan).price)} / year`}</p>
                {getPlan(plan).price > 0 && <p>Billed once for the year · {perMonth(getPlan(plan).price)}</p>}</section>

              <label className="lg-check">
                <input type="checkbox" checked={sendEmails} onChange={(e) => setSendEmails(e.target.checked)} />
                <span>Send invitation emails to the admin and manager. If email is not available, you will get the login details to share yourself.</span>
              </label>
              <label className="lg-check">
                <input type="checkbox" checked={confirm} onChange={(e) => { setConfirm(e.target.checked); setFormError(""); }} />
                <span>I confirm these details are correct and I am allowed to register this company.</span>
              </label>
            </div>
          )}

          {key === "payment" && (
            <PaymentStep plan={plan} pay={pay} setPay={setPay} errors={errors} setErrors={setErrors} companyName={company.name} />
          )}

          </div>

          <div className="rc-nav">
            {step > 0 ? (
              <button type="button" className="rc-back" onClick={() => { setStep(step - 1); setFormError(""); }}><FiArrowLeft /> Back</button>
            ) : (
              <Link to={planFromLink ? "/pricing" : "/login"} className="rc-back"><FiArrowLeft /> {planFromLink ? "Back to plans" : "Back to sign in"}</Link>
            )}
            {step < last ? (
              <button type="button" className="lg-submit rc-next" onClick={next}>{key === "review" ? "Continue to payment" : "Continue"} <FiArrowRight className="lg-arrow" /></button>
            ) : (
              <button type="button" className="lg-submit rc-next" onClick={submit} disabled={saving}>
                {saving ? "Registering..." : key === "payment" ? <>Pay {formatPrice(getPlan(plan).price)} <FiCheck /></> : <>Register company <FiCheck /></>}
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}