import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ChevronRight,
  HeartPulse,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const NAV_ITEMS = [
  { label: "Home", to: "/", isHome: true },
  { label: "Services", to: "/#services" },
  { label: "How it works", to: "/#how-it-works" },
  { label: "About us", to: "/#about" },
];

const MOBILE_NAV_BREAKPOINT = 900;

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

  // Lock background scroll, close on Escape, and reset when widening to desktop.
  useEffect(() => {
    if (!menuOpen) return undefined;

    const scrollY = window.scrollY;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    const prevBodyStyle = {
      position: document.body.style.position,
      top: document.body.style.top,
      left: document.body.style.left,
      right: document.body.style.right,
      width: document.body.style.width,
      overflow: document.body.style.overflow,
      paddingRight: document.body.style.paddingRight,
    };
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevScrollBehavior = document.documentElement.style.scrollBehavior;

    document.documentElement.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    const handleResize = () => {
      if (window.innerWidth > MOBILE_NAV_BREAKPOINT) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.position = prevBodyStyle.position;
      document.body.style.top = prevBodyStyle.top;
      document.body.style.left = prevBodyStyle.left;
      document.body.style.right = prevBodyStyle.right;
      document.body.style.width = prevBodyStyle.width;
      document.body.style.overflow = prevBodyStyle.overflow;
      document.body.style.paddingRight = prevBodyStyle.paddingRight;

      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo(0, scrollY);
      document.documentElement.style.scrollBehavior = prevScrollBehavior;

      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [menuOpen]);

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
            <HeartPulse size={22} />
          </span>
          <span>
            Medi<span className="brand-accent">Queue</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          {NAV_ITEMS.map(({ label, to, isHome }) => (
            <motion.div
              key={label}
              className="nav-link-item"
              whileHover={{ y: -2 }}
              transition={{ duration: 0.18 }}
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
          aria-controls="mobile-nav-panel"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="mobile-nav-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={handleClose}
          >
            <motion.nav
              id="mobile-nav-panel"
              className="mobile-nav-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mobile-nav-header">
                <Link
                  to="/"
                  className="brand mobile-nav-brand"
                  onClick={handleClose}
                >
                  <span className="brand-icon">
                    <HeartPulse size={19} />
                  </span>
                  <span>
                    Medi<span className="brand-accent">Queue</span>
                  </span>
                </Link>
                <button
                  type="button"
                  className="mobile-nav-close"
                  aria-label="Close navigation menu"
                  onClick={handleClose}
                >
                  <X size={19} />
                </button>
              </div>

              <div className="mobile-nav-links">
                {NAV_ITEMS.map(({ label, to, isHome }) =>
                  isHome ? (
                    <NavLink
                      key={label}
                      to={to}
                      end
                      className="mobile-nav-link"
                      onClick={handleClose}
                    >
                      <span>{label}</span>
                      <ChevronRight size={15} aria-hidden="true" />
                    </NavLink>
                  ) : (
                    <Link
                      key={label}
                      to={to}
                      className="mobile-nav-link"
                      onClick={handleClose}
                    >
                      <span>{label}</span>
                      <ChevronRight size={15} aria-hidden="true" />
                    </Link>
                  )
                )}
              </div>

              <div className="mobile-nav-actions">
                {isAuthenticated ? (
                  <>
                    <Link
                      to={getDashboardPath(user.role)}
                      className="btn btn-primary mobile-nav-cta"
                      onClick={handleClose}
                    >
                      Dashboard <ArrowRight size={16} />
                    </Link>
                    <button
                      type="button"
                      className="mobile-nav-secondary-btn"
                      onClick={handleLogout}
                    >
                      <LogOut size={15} />
                      Log out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="mobile-nav-secondary-btn"
                      onClick={handleClose}
                    >
                      Log in
                    </Link>
                    <Link
                      to="/register"
                      className="btn btn-primary mobile-nav-cta"
                      onClick={handleClose}
                    >
                      Get started <ArrowRight size={16} />
                    </Link>
                  </>
                )}
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navbar;
