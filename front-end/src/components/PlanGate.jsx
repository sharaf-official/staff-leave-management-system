import { Link } from "react-router-dom";
import { FiLock, FiArrowRight } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { planAllows, getPlan, FEATURE_PLAN, FEATURE_LABEL } from "../data/plans";
import "../pages/pricing.css";

// Wrap a page: <PlanGate feature="reports"><Reports /></PlanGate>
// Shows an upgrade message instead of the page when the company's plan does not include it.
// Uses the app's own .card / .btn classes so it follows light and dark theme.
export default function PlanGate({ feature, children }) {
  const { user } = useAuth();
  const plan = user?.plan || "basic";
  if (planAllows(plan, feature)) return children;

  const label = FEATURE_LABEL[feature] || "This feature";
  const need = getPlan(FEATURE_PLAN[feature]);
  return (
    <div className="pg-wrap">
      <div className="card pg-card">
        <span className="pg-lock"><FiLock /></span>
        <h2>{label} is not on your plan</h2>
        <p>
          Your company is on the <b>{getPlan(plan).name}</b> plan. {label} is available on <b>{need.name}</b> and above.
        </p>
        <div className="pg-actions">
          {user?.role === "admin" ? (
            <Link to={`/billing?plan=${need.id}`} className="btn">Upgrade to {need.name} <FiArrowRight /></Link>
          ) : (
            <Link to="/pricing" className="btn">Compare plans <FiArrowRight /></Link>
          )}
          <Link to="/dashboard" className="btn btn-outline">Back to dashboard</Link>
        </div>
        <small>{user?.role === "admin" ? "You will only see the payment step. No need to register again." : "Ask your company admin to upgrade the plan."}</small>
      </div>
    </div>
  );
}