import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  Eye,
  EyeOff,
  HeartPulse,
  Info,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import AuthHealthcareIllustration from "../components/AuthHealthcareIllustration";
import "./AuthPages.css";

function Login() {
  const { isAuthenticated, isLoading, user, login, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSlowSubmit, setIsSlowSubmit] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [forgotMessage, setForgotMessage] = useState(false);

  useEffect(() => {
    if (!isSubmitting) return undefined;
    const timer = window.setTimeout(() => setIsSlowSubmit(true), 3500);
    return () => window.clearTimeout(timer);
  }, [isSubmitting]);

  if (!isLoading && isAuthenticated && user) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  const validate = () => {
    const errors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password) {
      errors.password = "Password is required.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setForgotMessage(false);

    if (!validate()) return;

    setIsSubmitting(true);
    setIsSlowSubmit(false);
    const result = await login(email, password);
    setIsSubmitting(false);
    setIsSlowSubmit(false);

    if (!result.ok) {
      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
      }
      setError(result.error);
      return;
    }

    setEmail("");
    setPassword("");
    navigate(result.redirectTo, { replace: true });
  };

  return (
    <div className="auth-page">
      <motion.div
        className="auth-shell"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
      >
        {/* Decorative Healthcare Panel */}
        <aside className="auth-visual-panel" aria-label="MediQueue overview">
          <div className="auth-orb auth-orb-one" aria-hidden="true"></div>
          <div className="auth-orb auth-orb-two" aria-hidden="true"></div>

          <div className="auth-panel-top">
            <Link to="/" className="auth-brand">
              <span className="auth-brand-icon">
                <HeartPulse size={22} />
              </span>
              <span>
                Medi<span className="auth-brand-accent">Queue</span>
              </span>
            </Link>

            <Link to="/" className="auth-back-link">
              <ArrowLeft size={14} />
              Home
            </Link>
          </div>

          <div className="auth-panel-body">
            <span className="auth-panel-tag">
              <span className="auth-panel-dot"></span>
              Hospital Appointment Portal
            </span>

            <h2>Calm, predictable care starts before you step in.</h2>
            <p>
              Sign in to access your MediQueue healthcare account, manage
              appointments, and stay informed about your clinic visit.
            </p>

            <AuthHealthcareIllustration />
          </div>

          <div className="auth-highlights">
            <div className="auth-highlight-item">
              <span className="auth-highlight-icon">
                <CalendarDays size={14} />
              </span>
              <span>Book appointments online &amp; track your queue</span>
            </div>
            <div className="auth-highlight-item">
              <span className="auth-highlight-icon">
                <Bell size={14} />
              </span>
              <span>Receive updates &amp; reduce unnecessary waiting</span>
            </div>
            <div className="auth-highlight-item">
              <span className="auth-highlight-icon">
                <ShieldCheck size={14} />
              </span>
              <span>Secure access for patients, doctors &amp; hospital staff</span>
            </div>
          </div>
        </aside>

        {/* Form Panel */}
        <main className="auth-form-panel">
          <div className="auth-mobile-brand">
            <Link to="/" className="brand">
              <span className="brand-icon">
                <HeartPulse size={21} />
              </span>
              <span>
                Medi<span className="brand-accent">Queue</span>
              </span>
            </Link>
            <Link to="/" className="auth-text-btn">
              Back home
            </Link>
          </div>

          <div className="auth-form-header">
            <h1>Welcome Back</h1>
            <p>Secure access to your healthcare account.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} autoComplete="off" noValidate>
            {isSubmitting && isSlowSubmit && (
              <div className="auth-alert info" role="status">
                <Info size={17} />
                <span>The server is waking up. Please wait...</span>
              </div>
            )}

            {error && (
              <div className="auth-alert error" role="alert">
                <AlertCircle size={17} />
                <span>{error}</span>
              </div>
            )}

            {forgotMessage && (
              <div className="auth-alert info" role="status">
                <Info size={17} />
                <span>
                  Password reset is not enabled yet. Please contact your
                  hospital administrator if you need assistance.
                </span>
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="login-email">Email address</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon" aria-hidden="true">
                  <Mail size={17} />
                </span>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="off"
                  placeholder="you@example.com"
                  className={`auth-input${fieldErrors.email ? " input-error" : ""}`}
                  value={email}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: "" }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.email)}
                />
              </div>
              {fieldErrors.email && (
                <span className="auth-field-error">{fieldErrors.email}</span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="login-password">Password</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon" aria-hidden="true">
                  <Lock size={17} />
                </span>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className={`auth-input has-toggle${
                    fieldErrors.password ? " input-error" : ""
                  }`}
                  value={password}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.password)}
                />
                <button
                  type="button"
                  className="auth-toggle-btn"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="auth-field-error">{fieldErrors.password}</span>
              )}
            </div>

            <div className="auth-row">
              <label className="auth-checkbox">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  disabled={isSubmitting}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="auth-text-btn"
                onClick={() => setForgotMessage((prev) => !prev)}
              >
                Forgot password?
              </button>
            </div>

            <motion.button
              type="submit"
              className="auth-submit"
              disabled={isSubmitting}
              whileHover={{ scale: isSubmitting ? 1 : 1.01 }}
              whileTap={{ scale: isSubmitting ? 1 : 0.99 }}
            >
              {isSubmitting ? "Signing In..." : "Sign In"}
              {!isSubmitting && <ArrowRight size={17} />}
            </motion.button>
          </form>

          <p className="auth-switch">
            New to MediQueue?
            <Link to="/register">Create an account</Link>
          </p>

          <p className="auth-credit">
            Crafted with care by <strong>Leena Mandloi</strong> ✨
          </p>
        </main>
      </motion.div>
    </div>
  );
}

export default Login;
