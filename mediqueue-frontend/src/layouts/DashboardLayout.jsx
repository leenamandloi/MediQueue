import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { HeartPulse, Home, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { ROLE_LABELS } from "../context/demoAuth";
import "./DashboardLayout.css";

const PROFESSIONAL_ROLE_NAMES = {
  ADMIN: "Hospital Administrator",
  DOCTOR: "Doctor",
  RECEPTIONIST: "Receptionist",
  PATIENT: "Patient",
};

function formatDisplayName(rawName, role) {
  const cleaned = String(rawName || "").trim();
  if (!cleaned || /^demo\s+(admin|patient|doctor|receptionist)$/i.test(cleaned)) {
    return PROFESSIONAL_ROLE_NAMES[role] || "User";
  }
  return cleaned;
}

function getInitials(name = "MQ") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function DashboardLayout({
  title,
  subtitle,
  navItems,
  activeSection,
  onSelectSection,
  userNameOverride,
  badgeLabel = "",
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const roleLabel = user ? ROLE_LABELS[user.role] || user.role : "User";
  const displayName = formatDisplayName(
    userNameOverride || user?.fullName || user?.name,
    user?.role
  );

  const handleLogout = () => {
    setSidebarOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  const handleNavClick = (id) => {
    onSelectSection(id);
    setSidebarOpen(false);
  };

  return (
    <div className="dash-shell">
      {sidebarOpen && (
        <div
          className="dash-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`dash-sidebar${sidebarOpen ? " open" : ""}`}
        aria-label="Dashboard navigation"
      >
        <div className="dash-sidebar-top">
          <Link to="/" className="dash-brand">
            <span className="dash-brand-icon">
              <HeartPulse size={20} />
            </span>
            <span>
              Medi<span className="dash-brand-accent">Queue</span>
            </span>
          </Link>

          <button
            type="button"
            className="dash-sidebar-close"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="dash-role-pill">
          <span>{roleLabel} Workspace</span>
          <span className="dash-role-dot" aria-hidden="true"></span>
        </div>

        <nav className="dash-nav">
          {navItems.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              type="button"
              className={`dash-nav-btn${activeSection === id ? " active" : ""}`}
              onClick={() => handleNavClick(id)}
            >
              <Icon size={18} />
              <span className="dash-nav-label">{label}</span>
              {badge > 0 && <span className="dash-nav-badge">{badge}</span>}
            </button>
          ))}
        </nav>

        <div className="dash-sidebar-footer">
          <Link to="/" className="dash-home-link">
            <Home size={18} />
            <span>Back to Home</span>
          </Link>
          <button
            type="button"
            className="dash-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="dash-main">
        <header className="dash-header">
          <div className="dash-header-left">
            <button
              type="button"
              className="dash-menu-btn"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>

            <div className="dash-header-titles">
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>
          </div>

          <div className="dash-header-right">
            {badgeLabel && <span className="dash-demo-chip">{badgeLabel}</span>}

            <div className="dash-user-chip">
              <span className="dash-avatar" aria-hidden="true">
                {getInitials(displayName)}
              </span>
              <div className="dash-user-meta">
                <strong>{displayName}</strong>
                <span>{roleLabel}</span>
              </div>
            </div>

            <button
              type="button"
              className="dash-header-logout"
              onClick={handleLogout}
              aria-label="Log out"
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <motion.main
          className="dash-content"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          {children}
        </motion.main>

        <footer className="dash-footer">
          <span className="dash-footer-credit">
            Designed &amp; Developed with care by <strong>Leena Mandloi</strong> ❤️
          </span>
          <span className="dash-footer-copy">
            © 2026 MediQueue. All rights reserved.
          </span>
        </footer>
      </div>
    </div>
  );
}

export default DashboardLayout;
