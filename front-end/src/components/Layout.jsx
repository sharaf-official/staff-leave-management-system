import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  FiGrid, FiPlusCircle, FiClock, FiCheckSquare, FiUsers, FiBriefcase, FiTag, FiBarChart2,
  FiLogOut, FiMenu, FiUser, FiMoon, FiSun, FiMail, FiSettings, FiVolume2, FiCalendar, FiCreditCard, FiLock,

} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";
import { applyTheme, getTheme } from "../utils/theme";
import { getAvatar } from "../utils/avatar";
import { planAllows } from "../data/plans";

const profileLink = { to: "/profile", label: "My Profile", icon: <FiUser /> };
const outboxLink = { to: "/outbox", label: "Email Outbox", icon: <FiMail /> };
const announceLink = { to: "/announcements", label: "Announcements", icon: <FiVolume2 /> };
const holidayLink = { to: "/holidays", label: "Holidays", icon: <FiCalendar /> };

// pages that need a paid plan: show a small lock when the company's plan does not include them
const LOCK_FEATURE = { "/announcements": "announcements", "/outbox": "outbox", "/reports": "reports" };

const menus = {
  employee: [
    { to: "/dashboard", label: "Dashboard", icon: <FiGrid /> },
    { to: "/apply", label: "Apply Leave", icon: <FiPlusCircle /> },
    { to: "/history", label: "My History", icon: <FiClock /> },
    announceLink,
    holidayLink,
    outboxLink,
    profileLink,
  ],
  manager: [
    { to: "/dashboard", label: "Dashboard", icon: <FiGrid /> },
    { to: "/apply", label: "Apply Leave", icon: <FiPlusCircle /> },
    { to: "/history", label: "My History", icon: <FiClock /> },
    { to: "/approvals", label: "Team Requests", icon: <FiCheckSquare /> },
    announceLink,
    holidayLink,
    outboxLink,
    profileLink,
  ],
  admin: [
    { to: "/dashboard", label: "Dashboard", icon: <FiGrid /> },
    { to: "/approvals", label: "Approvals", icon: <FiCheckSquare /> },
    { to: "/users", label: "Employees", icon: <FiUsers /> },
    { to: "/departments", label: "Departments", icon: <FiBriefcase /> },
    { to: "/leave-types", label: "Leave Types", icon: <FiTag /> },
    { to: "/reports", label: "Reports", icon: <FiBarChart2 /> },
    { to: "/company", label: "Company", icon: <FiSettings /> },
    { to: "/billing", label: "Billing & Plan", icon: <FiCreditCard /> },
    announceLink,
    holidayLink,
    outboxLink,
    profileLink,
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [theme, setTheme] = useState(getTheme);
  const [photo, setPhoto] = useState(() => getAvatar(user.email));
  const gPressed = useRef(false);

  // theme
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // profile photo changes
  useEffect(() => {
    const refresh = () => setPhoto(getAvatar(user.email));
    window.addEventListener("avatar-changed", refresh);
    return () => window.removeEventListener("avatar-changed", refresh);
  }, [user.email]);

  // keyboard shortcuts
  useEffect(() => {
    let timer;
    const allowed = (path) => menus[user.role].some((m) => m.to === path);

    const onKey = (e) => {
      if (e.key === "Escape") {
        setShowLogout(false);
        setOpen(false);
        document.querySelector(".rv-overlay")?.click(); // close page popups
        return;
      }
      const tag = e.target.tagName;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag) || e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (gPressed.current) {
        gPressed.current = false;
        clearTimeout(timer);
        const map = {
          d: "/dashboard",
          a: "/apply",
          h: "/history",
          p: "/profile",
          r: user.role === "manager" ? "/approvals" : "/reports",
          u: "/users",
        };
        const path = map[key];
        if (path && allowed(path)) navigate(path);
        return;
      }
      if (key === "g") {
        gPressed.current = true;
        timer = setTimeout(() => (gPressed.current = false), 1000);
      } else if (key === "t") {
        setTheme((t) => (t === "dark" ? "light" : "dark"));
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(timer);
    };
  }, [user.role, navigate]);

  const confirmLogout = () => {
    setShowLogout(false);
    logout();
    navigate("/login");
  };

  return (
    <div className="app">
      <a href="#main-content" className="skip-link">Skip to main content</a>

      <div className={`overlay ${open ? "show" : ""}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? "open" : ""}`} aria-label="Sidebar">
        <div className="brand">
          <img className="brand-img" src="/logo-full.png" alt="Leave Nest" />
        </div>
        <nav aria-label="Main navigation">
          {menus[user.role].map((m) => {
            const feature = LOCK_FEATURE[m.to];
            const locked = feature && !planAllows(user.plan || "basic", feature);
            return (
              <NavLink key={m.to} to={m.to} onClick={() => setOpen(false)}>
                {m.icon} {m.label}
                {locked && <FiLock className="nav-lock" aria-label="Not on your plan" />}
              </NavLink>
            );
          })}
        </nav>

        <div className="side-foot">
          <div className="side-user">
            <span className="side-avatar">{photo ? <img src={photo} alt="" /> : user.name.charAt(0)}</span>
            <span className="side-user-text">
              <b>{user.name}</b>
              <small>{user.role}</small>
            </span>
          </div>
          <button type="button" className="side-logout" onClick={() => { setOpen(false); setShowLogout(true); }}>
            <FiLogOut /> Log out
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button
            className="menu-btn"
            onClick={() => setOpen(!open)}
            aria-label="Open navigation menu"
            aria-expanded={open}
          >
            <FiMenu />
          </button>
          <div className="topbar-spacer" />

          <button
            className="round-btn"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title="Toggle theme (T)"
          >
            {theme === "dark" ? <FiSun /> : <FiMoon />}
          </button>

          <NotificationBell role={user.role} />

          <button className="user-chip clickable" onClick={() => navigate("/profile")} aria-label="Open my profile">
            <div className="avatar">
              {photo ? <img src={photo} alt="" /> : user.name.charAt(0)}
            </div>
            <div className="info">
              <div className="name">{user.name}</div>
              <div className="role">{user.role}</div>
            </div>
          </button>

          <button className="lo-btn" onClick={() => setShowLogout(true)} aria-label="Log out">
            <FiLogOut /> <span>Logout</span>
          </button>
        </header>

        <main className="content" id="main-content" tabIndex={-1}>
          <div key={location.pathname} className="page-fade">
            <Outlet />
          </div>
        </main>
      </div>

      {showLogout && (
        <div className="lo-overlay" onMouseDown={(e) => e.target === e.currentTarget && setShowLogout(false)}>
          <div className="lo-dialog" role="alertdialog" aria-modal="true" aria-labelledby="lo-title" aria-describedby="lo-desc">
            <span className="lo-icon"><FiLogOut /></span>
            <h2 id="lo-title">Log out of Leave Nest?</h2>
            <p id="lo-desc">Hi {user.name.split(" ")[0]}, you will need to sign in again to continue.</p>
            <div className="lo-actions">
              <button type="button" className="lo-cancel" autoFocus onClick={() => setShowLogout(false)}>
                Stay signed in
              </button>
              <button type="button" className="lo-confirm" onClick={confirmLogout}>
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}