import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Stethoscope,
  User,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import AuthHealthcareIllustration from "../components/AuthHealthcareIllustration";
import {
  INDIAN_MOBILE_PATTERN,
  sanitizeMobileInput,
  validateIndianMobile,
} from "../utils/phoneValidation";
import "./AuthPages.css";

const INITIAL_FORM = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  acceptedTerms: false,
};

function Register() {
  const { isAuthenticated, isLoading, user, register, getDashboardPath } = useAuth();
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSlowSubmit, setIsSlowSubmit] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registeredUser, setRegisteredUser] = useState(null);

  useEffect(() => {
    if (!isSubmitting) return undefined;
    const timer = window.setTimeout(() => setIsSlowSubmit(true), 3500);
    return () => window.clearTimeout(timer);
  }, [isSubmitting]);

  if (!isLoading && isAuthenticated && user && !registeredUser) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (submitError) {
      setSubmitError("");
    }
  };

  const handlePhoneChange = (rawValue) => {
    const sanitized = sanitizeMobileInput(rawValue);
    setFormData((prev) => ({ ...prev, phone: sanitized }));
    const liveError =
      sanitized.length === 10 || (sanitized.length > 0 && !/^[6-9]/.test(sanitized))
        ? validateIndianMobile(sanitized)
        : "";
    setErrors((prev) => ({ ...prev, phone: liveError }));
    if (submitError) {
      setSubmitError("");
    }
  };

  const handlePhonePaste = (event) => {
    event.preventDefault();
    const pasted = event.clipboardData?.getData("text") || "";
    handlePhoneChange(pasted);
  };

  const validate = () => {
    const nextErrors = {};

    if (!formData.fullName.trim()) {
      nextErrors.fullName = "Full name is required.";
    } else if (formData.fullName.trim().length < 2) {
      nextErrors.fullName = "Please enter at least 2 characters.";
    }

    const trimmedEmail = formData.email.trim();
    if (!trimmedEmail) {
      nextErrors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    const phoneError = validateIndianMobile(formData.phone);
    if (phoneError) {
      nextErrors.phone = phoneError;
    }

    if (!formData.password) {
      nextErrors.password = "Password is required.";
    } else if (formData.password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters long.";
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(formData.password)) {
      nextErrors.password =
        "Password must include uppercase, lowercase, and a digit.";
    }

    if (!formData.confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    if (!formData.acceptedTerms) {
      nextErrors.acceptedTerms =
        "Please accept the terms and conditions to continue.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");
    if (!validate()) return;

    setIsSubmitting(true);
    setIsSlowSubmit(false);
    // Public registration creates PATIENT accounts only; role is never sent from the client.
    const result = await register({
      fullName: formData.fullName,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
    });
    setIsSubmitting(false);
    setIsSlowSubmit(false);

    if (!result.ok) {
      if (result.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...result.fieldErrors }));
      }
      setSubmitError(result.error);
      return;
    }

    setFormData(INITIAL_FORM);
    setRegisteredUser(result.user);
  };

  return (
    <div className="auth-page">
      <motion.div
        className="auth-shell auth-shell-register"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
      >
        {/* Decorative Healthcare Panel */}
        <aside className="auth-visual-panel" aria-label="MediQueue benefits">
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
              Join MediQueue
            </span>

            <h2>One connected platform for smoother hospital visits.</h2>
            <p>
              Register your patient account to book consultations, receive
              digital tokens, and track your queue status.
            </p>

            <AuthHealthcareIllustration compact />

            <div className="auth-highlights auth-highlights-roles">
              <div className="auth-highlight-item">
                <span className="auth-highlight-icon">
                  <User size={14} />
                </span>
                <span>Patients: self-register &amp; book consultations</span>
              </div>
              <div className="auth-highlight-item">
                <span className="auth-highlight-icon">
                  <Stethoscope size={14} />
                </span>
                <span>Doctors: provisioned by hospital admin</span>
              </div>
              <div className="auth-highlight-item">
                <span className="auth-highlight-icon">
                  <ClipboardList size={14} />
                </span>
                <span>Receptionists: provisioned by hospital admin</span>
              </div>
            </div>
          </div>

          <div className="auth-highlights">
            <div className="auth-highlight-item">
              <span className="auth-highlight-icon">
                <ShieldCheck size={15} />
              </span>
              <span>Your account and visit information stay private and secure</span>
            </div>
          </div>
        </aside>

        {/* Registration Form Panel */}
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

          {registeredUser ? (
            <motion.div
              className="auth-success-state"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35 }}
            >
              <div className="auth-success-icon">
                <CheckCircle2 size={32} />
              </div>
              <h2>Account Created!</h2>
              <p>
                Your patient account has been registered and authenticated with
                the MediQueue backend.
              </p>

              <div className="auth-success-meta">
                <div>
                  <strong>Name:</strong> {registeredUser.fullName}
                </div>
                <div>
                  <strong>Email:</strong> {registeredUser.email}
                </div>
                <div>
                  <strong>Account Role:</strong> {registeredUser.role}
                </div>
              </div>

              <div className="auth-success-actions">
                <Link
                  to={getDashboardPath(registeredUser.role)}
                  className="auth-submit"
                >
                  Go to Patient Dashboard
                  <ArrowRight size={17} />
                </Link>
              </div>
            </motion.div>
          ) : (
            <>
              <div className="auth-form-header">
                <h1>Create Account</h1>
                <p>
                  Register as a patient to start using MediQueue. Staff accounts
                  are created by hospital administrators.
                </p>
              </div>

              <form
                className="auth-form"
                onSubmit={handleSubmit}
                autoComplete="off"
                noValidate
              >
                {isSubmitting && isSlowSubmit && (
                  <div className="auth-alert info" role="status">
                    <AlertCircle size={17} />
                    <span>The server is waking up. Please wait...</span>
                  </div>
                )}

                {submitError && (
                  <div className="auth-alert error" role="alert">
                    <AlertCircle size={17} />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="auth-field">
                  <label htmlFor="reg-fullname">Full name</label>
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon" aria-hidden="true">
                      <User size={17} />
                    </span>
                    <input
                      id="reg-fullname"
                      name="fullName"
                      type="text"
                      autoComplete="off"
                      placeholder="Enter your full name"
                      disabled={isSubmitting}
                      className={`auth-input${
                        errors.fullName ? " input-error" : ""
                      }`}
                      value={formData.fullName}
                      onChange={(e) => handleChange("fullName", e.target.value)}
                      aria-invalid={Boolean(errors.fullName)}
                    />
                  </div>
                  {errors.fullName && (
                    <span className="auth-field-error">{errors.fullName}</span>
                  )}
                </div>

                <div className="auth-grid-two">
                  <div className="auth-field">
                    <label htmlFor="reg-email">Email address</label>
                    <div className="auth-input-wrap">
                      <span className="auth-input-icon" aria-hidden="true">
                        <Mail size={17} />
                      </span>
                      <input
                        id="reg-email"
                        name="email"
                        type="email"
                        autoComplete="off"
                        placeholder="you@example.com"
                        disabled={isSubmitting}
                        className={`auth-input${
                          errors.email ? " input-error" : ""
                        }`}
                        value={formData.email}
                        onChange={(e) => handleChange("email", e.target.value)}
                        aria-invalid={Boolean(errors.email)}
                      />
                    </div>
                    {errors.email && (
                      <span className="auth-field-error">{errors.email}</span>
                    )}
                  </div>

                  <div className="auth-field">
                    <label htmlFor="reg-phone">Phone number</label>
                    <div className="auth-input-wrap">
                      <span className="auth-input-icon" aria-hidden="true">
                        <Phone size={17} />
                      </span>
                      <input
                        id="reg-phone"
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        pattern={INDIAN_MOBILE_PATTERN}
                        autoComplete="off"
                        placeholder="9876543210"
                        disabled={isSubmitting}
                        className={`auth-input${
                          errors.phone ? " input-error" : ""
                        }`}
                        value={formData.phone}
                        onChange={(e) => handlePhoneChange(e.target.value)}
                        onPaste={handlePhonePaste}
                        aria-invalid={Boolean(errors.phone)}
                      />
                    </div>
                    {errors.phone && (
                      <span className="auth-field-error">{errors.phone}</span>
                    )}
                  </div>
                </div>

                <div className="auth-alert info" role="note">
                  <User size={16} />
                  <span>
                    Public registration creates a <strong>Patient</strong>{" "}
                    account automatically.
                  </span>
                </div>

                <div className="auth-grid-two">
                  <div className="auth-field">
                    <label htmlFor="reg-password">Password</label>
                    <div className="auth-input-wrap">
                      <span className="auth-input-icon" aria-hidden="true">
                        <Lock size={17} />
                      </span>
                      <input
                        id="reg-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Min. 8 chars (A-z, 0-9)"
                        disabled={isSubmitting}
                        className={`auth-input has-toggle${
                          errors.password ? " input-error" : ""
                        }`}
                        value={formData.password}
                        onChange={(e) =>
                          handleChange("password", e.target.value)
                        }
                        aria-invalid={Boolean(errors.password)}
                      />
                      <button
                        type="button"
                        className="auth-toggle-btn"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        {showPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <span className="auth-field-error">
                        {errors.password}
                      </span>
                    )}
                  </div>

                  <div className="auth-field">
                    <label htmlFor="reg-confirm">Confirm password</label>
                    <div className="auth-input-wrap">
                      <span className="auth-input-icon" aria-hidden="true">
                        <Lock size={17} />
                      </span>
                      <input
                        id="reg-confirm"
                        name="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        disabled={isSubmitting}
                        className={`auth-input has-toggle${
                          errors.confirmPassword ? " input-error" : ""
                        }`}
                        value={formData.confirmPassword}
                        onChange={(e) =>
                          handleChange("confirmPassword", e.target.value)
                        }
                        aria-invalid={Boolean(errors.confirmPassword)}
                      />
                      <button
                        type="button"
                        className="auth-toggle-btn"
                        aria-label={
                          showConfirmPassword
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                        onClick={() =>
                          setShowConfirmPassword((prev) => !prev)
                        }
                      >
                        {showConfirmPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <span className="auth-field-error">
                        {errors.confirmPassword}
                      </span>
                    )}
                  </div>
                </div>

                <div className="auth-field">
                  <label className="auth-checkbox">
                    <input
                      type="checkbox"
                      checked={formData.acceptedTerms}
                      disabled={isSubmitting}
                      onChange={(e) =>
                        handleChange("acceptedTerms", e.target.checked)
                      }
                    />
                    <span>
                      I agree to the{" "}
                      <span style={{ color: "#173f46", fontWeight: 600 }}>
                        Terms &amp; Conditions
                      </span>{" "}
                      for creating a MediQueue patient account.
                    </span>
                  </label>
                  {errors.acceptedTerms && (
                    <span className="auth-field-error">
                      {errors.acceptedTerms}
                    </span>
                  )}
                </div>

                <motion.button
                  type="submit"
                  className="auth-submit"
                  disabled={isSubmitting}
                  whileHover={{ scale: isSubmitting ? 1 : 1.01 }}
                  whileTap={{ scale: isSubmitting ? 1 : 0.99 }}
                >
                  {isSubmitting ? "Creating Account..." : "Create Account"}
                  {!isSubmitting && <ArrowRight size={17} />}
                </motion.button>
              </form>

              <p className="auth-switch">
                Already have an account?
                <Link to="/login">Sign in</Link>
              </p>
            </>
          )}

          <p className="auth-credit">
            Crafted with care by <strong>Leena Mandloi</strong> ✨
          </p>
        </main>
      </motion.div>
    </div>
  );
}

export default Register;
