import { Routes, Route, Navigate } from "react-router-dom";

import Layout from "./components/Layout";
import ProtectedRoute from "./routes/ProtectedRoute";
import PlanGate from "./components/PlanGate";

import Login from "./pages/Login";
import FirstLogin from "./pages/FirstLogin";
import RegisterCompany from "./pages/RegisterCompany";
import Pricing from "./pages/Pricing";
import Dashboard from "./pages/Dashboard";
import ApplyLeave from "./pages/ApplyLeave";
import History from "./pages/History";
import Approvals from "./pages/Approvals";
import Users from "./pages/Users";
import Departments from "./pages/Departments";
import LeaveTypes from "./pages/LeaveTypes";
import Billing from "./pages/Billing";
import Reports from "./pages/Reports";
import Company from "./pages/Company";
import Outbox from "./pages/Outbox";
import Profile from "./pages/Profile";
import Announcements from "./pages/Announcements";
import Holidays from "./pages/Holidays";
import LoadingBar from "./components/LoadingBar";
import LandingPage from "./pages/samplepage";
import "./mobile-fix.css";


const STAFF = ["employee", "manager"];
const MANAGER = ["manager", "admin"];
const ADMIN = ["admin"];

export default function App() {
  return (
    <>
    <LoadingBar />
    <Routes>
      {/* public pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/first-login" element={<FirstLogin />} />
      <Route path="/register-company" element={<RegisterCompany />} />
      <Route path="/pricing" element={<Pricing />} />

      {/* signed-in pages (inside the app layout) */}
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/holidays" element={<Holidays />} />

        {/* locked on the Basic plan (see data/plans.js FEATURE_PLAN) */}
        <Route path="/outbox" element={<PlanGate feature="outbox"><Outbox /></PlanGate>} />
        <Route path="/announcements" element={<PlanGate feature="announcements"><Announcements /></PlanGate>} />

        <Route path="/apply" element={<ProtectedRoute roles={STAFF}><ApplyLeave /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute roles={STAFF}><History /></ProtectedRoute>} />
        <Route path="/approvals" element={<ProtectedRoute roles={MANAGER}><Approvals /></ProtectedRoute>} />

        <Route path="/users" element={<ProtectedRoute roles={ADMIN}><Users /></ProtectedRoute>} />
        <Route path="/departments" element={<ProtectedRoute roles={ADMIN}><Departments /></ProtectedRoute>} />
        <Route path="/leave-types" element={<ProtectedRoute roles={ADMIN}><LeaveTypes /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute roles={ADMIN}><PlanGate feature="reports"><Reports /></PlanGate></ProtectedRoute>} />
        <Route path="/company" element={<ProtectedRoute roles={ADMIN}><Company /></ProtectedRoute>} />
        <Route path="/billing" element={<ProtectedRoute roles={ADMIN}><Billing /></ProtectedRoute>} />
        <Route path="/landing" element={<LandingPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
    </>
  );
}