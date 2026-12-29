import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, HeartPulse, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const NAV_ITEMS = [
  { label: "Home", to: "/", isHome: true },
  { label: "Services", to: "/#services" },
  { label: "How it works", to: "/#how-it-works" },
  { label: "About us", to: "/#about" },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, user, logout, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  const handleClose = () => setMenuOpen(false);

  return (
    <>
      <motion.header
        className="navbar"
        initial={{ opacity: 0, y: -25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        <Link to="/" className="brand" onClick={handleClose}>
          <span className="brand-icon">
            <HeartPulse size={23} />
          </span>
          <span>
            Medi<span className="brand-accent">Queue</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          {NAV_ITEMS.map(({ label, to, isHome }) => (
            <motion.div
              key={label}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
            >
              {isHome ? (
                <NavLink to={to} end>
                  {label}
                </NavLink>
              ) : (
                <Link to={to}>{label}</Link>
              )}
            </motion.div>
          ))}
        </nav>

        <div className="nav-actions">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                className="login-link nav-logout-btn"
                onClick={handleLogout}
              >
                <LogOut size={15} />
                Log out
              </button>
              <Link
                to={getDashboardPath(user.role)}
                className="btn btn-primary nav-btn"
              >
                Dashboard <ArrowRight size={16} />
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="login-link">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary nav-btn">
                Get started <ArrowRight size={16} />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            className="mobile-nav"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            {NAV_ITEMS.map(({ label, to }) => (
              <Link key={label} to={to} onClick={handleClose}>
                {label}
              </Link>
            ))}

            {isAuthenticated ? (
              <>
                <Link
                  to={getDashboardPath(user.role)}
                  className="btn btn-primary"
                  onClick={handleClose}
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  className="mobile-logout-btn"
                  onClick={handleLogout}
                >
                  <LogOut size={16} />
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={handleClose}>
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary"
                  onClick={handleClose}
                >
                  Get started
                </Link>
              </>
            )}
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navbar;
