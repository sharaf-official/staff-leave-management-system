import { Link } from "react-router-dom";
import { PLANS, formatPrice, perMonth } from "../data/plans";
import "../pages/pricing.css";

// Radio-style plan chooser used inside the Register Company wizard.
export default function PlanPicker({ value, onChange }) {
  return (
    <div>
      <div className="pr-pick" role="radiogroup" aria-label="Choose a plan">
        {PLANS.map((p) => (
          <button
            type="button"
            key={p.id}
            role="radio"
            aria-checked={value === p.id}
            className={`pr-opt ${value === p.id ? "on" : ""}`}
            onClick={() => onChange(p.id)}
          >
            <span className="pr-radio" />
            <span className="pr-opt-body">
              <span className="pr-opt-head">
                <b>
                  {p.name}
                  {p.badge && <span className="pr-chip">{p.badge}</span>}
                </b>
                <span>{p.price === 0 ? "Free" : `${formatPrice(p.price)} / year`}</span>
              </span>
              <small>
                {p.tagline}. {p.limits.employees === Infinity ? "Unlimited" : `Up to ${p.limits.employees}`} employees.
                {p.price > 0 && ` ${p.trialDays}-day free trial, ${perMonth(p.price)}.`}
              </small>
            </span>
          </button>
        ))}
      </div>
      <Link to="/pricing" className="pr-see" target="_blank">Compare all plan features</Link>
    </div>
  );
}