import { FiCreditCard, FiHome, FiSmartphone, FiLock, FiInfo } from "react-icons/fi";
import { getPlan, formatPrice } from "../data/plans";
import { BANKS, WALLETS, addDays, fmtDate } from "../data/payment";
import "../pages/pricing.css";

const METHODS = [
  { id: "card", label: "Card", icon: FiCreditCard },
  { id: "bank", label: "Bank transfer", icon: FiHome },
  { id: "wallet", label: "Mobile wallet", icon: FiSmartphone },
];
export default function PaymentStep({ plan, pay, setPay, errors, setErrors, companyName }) {
  const p = getPlan(plan);
  const renews = addDays(365);
  const set = (name, value) => {
    setPay({ ...pay, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: "" });
  };
  const err = (k) => errors[k] && <p className="rc-err">{errors[k]}</p>;

  const cardNo = (v) => v.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
  const exp = (v) => {
    const d = v.replace(/\D/g, "").slice(0, 4);
    return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  };

  return (
    <div className="pay">
      <div className="pay-demo"><FiInfo /> <span>Demo payment. No real money is charged, so please do not enter your real card details. Test card: <b>4242 4242 4242 4242</b>, any future date, any CVC.</span></div>

      <div className="pay-summary">
        <div><span>{p.name} plan · billed yearly</span><b>{formatPrice(p.price)}</b></div>
        <div className="due"><span>Total due today</span><b>{formatPrice(p.price)}</b></div>
        <small>Covers one year, until {fmtDate(renews)}.{companyName ? ` Company: ${companyName}.` : ""}</small>
      </div>

      <div className="pay-tabs" role="tablist" aria-label="Payment method">
        {METHODS.map((m) => (
          <button type="button" role="tab" key={m.id} aria-selected={pay.method === m.id}
            className={pay.method === m.id ? "on" : ""} onClick={() => { setPay({ ...pay, method: m.id }); setErrors({}); }}>
            <m.icon /> {m.label}
          </button>
        ))}
      </div>

      {pay.method === "card" && (
        <div className="rc-grid">
          <div className="rc-field rc-wide"><label htmlFor="p-name">Name on card</label>
            <input id="p-name" autoComplete="off" value={pay.cardName} onChange={(e) => set("cardName", e.target.value)} />{err("cardName")}</div>
          <div className="rc-field rc-wide"><label htmlFor="p-num">Card number</label>
            <input id="p-num" inputMode="numeric" autoComplete="off" placeholder="4242 4242 4242 4242" value={pay.cardNumber} onChange={(e) => set("cardNumber", cardNo(e.target.value))} />{err("cardNumber")}</div>
          <div className="rc-field"><label htmlFor="p-exp">Expiry</label>
            <input id="p-exp" inputMode="numeric" autoComplete="off" placeholder="MM/YY" value={pay.expiry} onChange={(e) => set("expiry", exp(e.target.value))} />{err("expiry")}</div>
          <div className="rc-field"><label htmlFor="p-cvc">CVC</label>
            <input id="p-cvc" inputMode="numeric" autoComplete="off" placeholder="123" maxLength={4} value={pay.cvc} onChange={(e) => set("cvc", e.target.value.replace(/\D/g, ""))} />{err("cvc")}</div>
        </div>
      )}

      {pay.method === "bank" && (
        <div className="rc-grid">
          <div className="rc-field rc-wide"><label htmlFor="p-bank">Your bank</label>
            <select id="p-bank" value={pay.bank} onChange={(e) => set("bank", e.target.value)}>{BANKS.map((b) => <option key={b}>{b}</option>)}</select></div>
          <p className="lg-hint rc-wide">After you register, transfer the amount to <b>Leave Nest (Demo) · A/C 0000 0000 00</b> using your company name as the reference.</p>
        </div>
      )}

      {pay.method === "wallet" && (
        <div className="rc-grid">
          <div className="rc-field"><label htmlFor="p-wallet">Wallet</label>
            <select id="p-wallet" value={pay.wallet} onChange={(e) => set("wallet", e.target.value)}>{WALLETS.map((w) => <option key={w}>{w}</option>)}</select></div>
          <div className="rc-field"><label htmlFor="p-mobile">Wallet mobile number</label>
            <input id="p-mobile" inputMode="tel" placeholder="077 123 4567" value={pay.mobile} onChange={(e) => set("mobile", e.target.value)} />{err("mobile")}</div>
        </div>
      )}

      <p className="pay-secure"><FiLock /> Card numbers and CVC are never sent to our server in this demo.</p>
    </div>
  );
}