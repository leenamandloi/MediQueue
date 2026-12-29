import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Ticket,
  UserPlus,
  Users,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import { registerWalkIn } from "../../services/receptionistService";
import {
  VISIT_TYPES,
  formatAvailabilityStatus,
  formatDateTimeLabel,
  formatStatusLabel,
} from "../../utils/patientFormatters";
import {
  INDIAN_MOBILE_PATTERN,
  sanitizeMobileInput,
  validateIndianMobile,
} from "../../utils/phoneValidation";

const GENDER_OPTIONS = [
  { value: "FEMALE", label: "Female" },
  { value: "MALE", label: "Male" },
  { value: "OTHER", label: "Other" },
];

const WALK_IN_VISIT_TYPES = ["Walk-in Consultation", ...VISIT_TYPES];

function WalkInRegistration({
  departments,
  doctors,
  selectedDate,
  onWalkInCreated,
  onGoToQueues,
  onGoToTokens,
}) {
  const initialDeptId = departments[0]?.id ? String(departments[0].id) : "";
  const [form, setForm] = useState({
    fullName: "",
    age: "",
    gender: "FEMALE",
    phone: "",
    departmentId: initialDeptId,
    doctorId: "",
    visitType: WALK_IN_VISIT_TYPES[0],
    reason: "",
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const effectiveDeptId =
    form.departmentId || (departments[0]?.id ? String(departments[0].id) : "");

  const deptDoctors = useMemo(
    () =>
      doctors.filter(
        (doc) => String(doc.departmentId) === String(effectiveDeptId)
      ),
    [doctors, effectiveDeptId]
  );

  const effectiveDoctorId = useMemo(() => {
    if (
      form.doctorId &&
      deptDoctors.some((d) => String(d.id) === String(form.doctorId))
    ) {
      return form.doctorId;
    }
    const accepting = deptDoctors.find((d) => d.acceptingAppointments !== false);
    return accepting ? String(accepting.id) : deptDoctors[0] ? String(deptDoctors[0].id) : "";
  }, [form.doctorId, deptDoctors]);

  const handleField = (field, value) => {
    setForm((prev) => {
      if (field === "departmentId") {
        return {
          ...prev,
          departmentId: value,
          doctorId: "",
        };
      }
      return { ...prev, [field]: value };
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (submitError) setSubmitError("");
  };

  const validate = () => {
    const next = {};
    const trimmedName = form.fullName.trim();
    if (!trimmedName || trimmedName.length < 2) {
      next.fullName = "Patient full name is required (min 2 characters).";
    }
    if (form.age !== "") {
      const ageNum = Number(form.age);
      if (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
        next.age = "Enter a valid age (0–120).";
      }
    }
    const phoneError = validateIndianMobile(form.phone);
    if (phoneError) {
      next.phone = phoneError;
    }
    if (!effectiveDeptId) {
      next.departmentId = "Please select a department.";
    }
    if (!effectiveDoctorId) {
      next.doctorId = "Please select a doctor.";
    }
    if (!form.reason.trim()) {
      next.reason = "Please enter a brief reason for the visit.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError("");
    try {
      const created = await registerWalkIn({
        fullName: form.fullName,
        phone: form.phone,
        age: form.age,
        gender: form.gender,
        departmentId: effectiveDeptId,
        doctorId: effectiveDoctorId,
        appointmentDate: selectedDate,
        visitType: form.visitType,
        reason: form.reason,
      });
      setConfirmation(created);
      if (typeof onWalkInCreated === "function") {
        await onWalkInCreated(created);
      }
    } catch (err) {
      const fieldErrors = err?.response?.data?.fieldErrors;
      if (fieldErrors && typeof fieldErrors === "object") {
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
      setSubmitError(
        extractApiErrorMessage(err, "Unable to register walk-in patient.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNewWalkIn = () => {
    setConfirmation(null);
    setForm({
      fullName: "",
      age: "",
      gender: "FEMALE",
      phone: "",
      departmentId: effectiveDeptId,
      doctorId: "",
      visitType: WALK_IN_VISIT_TYPES[0],
      reason: "",
    });
    setErrors({});
    setSubmitError("");
  };

  if (confirmation) {
    return (
      <motion.section
        className="mq-confirm-card"
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
      >
        <div className="mq-confirm-icon">
          <CheckCircle2 size={32} />
        </div>
        <h3 style={{ fontSize: 22, fontWeight: 800, color: "#173f46" }}>
          Walk-in Registered &amp; Checked In!
        </h3>
        <p style={{ marginTop: 8, fontSize: 13.5, color: "#627473" }}>
          Saved to backend ({confirmation.appointmentCode}) with patient code{" "}
          <strong>{confirmation.patientCode}</strong>.
        </p>

        <div className="mq-confirm-token">
          <small>Issued Token</small>
          <strong>{confirmation.tokenDisplay}</strong>
        </div>

        <div className="mq-summary-box" style={{ textAlign: "left" }}>
          <div className="mq-summary-row">
            <span>Patient</span>
            <strong>
              {confirmation.patientName} ({confirmation.patientCode})
            </strong>
          </div>
          <div className="mq-summary-row">
            <span>Doctor &amp; Dept</span>
            <strong>
              {confirmation.doctorName} · {confirmation.departmentName}
            </strong>
          </div>
          <div className="mq-summary-row">
            <span>Room</span>
            <strong>{confirmation.roomNumber || "Room TBD"}</strong>
          </div>
          <div className="mq-summary-row">
            <span>Queue Status</span>
            <strong>
              {formatStatusLabel(confirmation.status)}
              {confirmation.checkedInAt
                ? ` (${formatDateTimeLabel(confirmation.checkedInAt)})`
                : ""}
            </strong>
          </div>
        </div>

        <div className="mq-confirm-actions">
          <button
            type="button"
            className="mq-btn mq-btn-primary"
            onClick={onGoToTokens}
          >
            <Ticket size={16} /> View Tokens
          </button>
          <button
            type="button"
            className="mq-btn mq-btn-secondary"
            onClick={onGoToQueues}
          >
            <Users size={16} /> Department Queues
          </button>
          <button
            type="button"
            className="mq-btn mq-btn-mint"
            onClick={handleNewWalkIn}
          >
            <UserPlus size={16} /> Register Another
          </button>
        </div>
      </motion.section>
    );
  }

  return (
    <section className="dash-panels-grid">
      <article className="dash-panel">
        <div className="dash-panel-header">
          <h3>Walk-in Patient Registration</h3>
          <span className="dash-panel-badge">Token Issued</span>
        </div>

        {submitError && (
          <div
            className="mq-inline-banner"
            style={{ marginBottom: 14 }}
            role="alert"
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <AlertCircle size={16} />
              {submitError}
            </span>
          </div>
        )}

        <form
          className="mq-form-grid"
          onSubmit={handleSubmit}
          autoComplete="off"
          noValidate
        >
          <div className="mq-field full">
            <label htmlFor="wi-name">Patient full name</label>
            <input
              id="wi-name"
              type="text"
              className={`mq-input${errors.fullName ? " input-error" : ""}`}
              placeholder="e.g., Arjun Deshpande"
              disabled={isSubmitting}
              value={form.fullName}
              onChange={(e) => handleField("fullName", e.target.value)}
            />
            {errors.fullName && (
              <span className="auth-field-error">{errors.fullName}</span>
            )}
          </div>

          <div className="mq-field">
            <label htmlFor="wi-age">Age (optional)</label>
            <input
              id="wi-age"
              type="number"
              min="0"
              max="120"
              className={`mq-input${errors.age ? " input-error" : ""}`}
              placeholder="e.g., 34"
              disabled={isSubmitting}
              value={form.age}
              onChange={(e) => handleField("age", e.target.value)}
            />
            {errors.age && (
              <span className="auth-field-error">{errors.age}</span>
            )}
          </div>

          <div className="mq-field">
            <label htmlFor="wi-gender">Gender</label>
            <select
              id="wi-gender"
              className="mq-select"
              disabled={isSubmitting}
              value={form.gender}
              onChange={(e) => handleField("gender", e.target.value)}
            >
              {GENDER_OPTIONS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mq-field full">
            <label htmlFor="wi-phone">Mobile number</label>
            <input
              id="wi-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              pattern={INDIAN_MOBILE_PATTERN}
              autoComplete="off"
              className={`mq-input${errors.phone ? " input-error" : ""}`}
              placeholder="9876543210"
              disabled={isSubmitting}
              value={form.phone}
              onChange={(e) => {
                const sanitized = sanitizeMobileInput(e.target.value);
                handleField("phone", sanitized);
                if (
                  sanitized.length === 10 ||
                  (sanitized.length > 0 && !/^[6-9]/.test(sanitized))
                ) {
                  setErrors((prev) => ({
                    ...prev,
                    phone: validateIndianMobile(sanitized),
                  }));
                }
              }}
              onPaste={(e) => {
                e.preventDefault();
                const pasted = sanitizeMobileInput(
                  e.clipboardData?.getData("text") || ""
                );
                handleField("phone", pasted);
                if (pasted) {
                  setErrors((prev) => ({
                    ...prev,
                    phone: validateIndianMobile(pasted),
                  }));
                }
              }}
            />
            {errors.phone && (
              <span className="auth-field-error">{errors.phone}</span>
            )}
          </div>

          <div className="mq-field">
            <label htmlFor="wi-dept">Department</label>
            <select
              id="wi-dept"
              className="mq-select"
              disabled={isSubmitting || departments.length === 0}
              value={effectiveDeptId}
              onChange={(e) => handleField("departmentId", e.target.value)}
            >
              {departments.length === 0 ? (
                <option value="">No departments loaded</option>
              ) : (
                departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} (Prefix {dept.code})
                  </option>
                ))
              )}
            </select>
            {errors.departmentId && (
              <span className="auth-field-error">{errors.departmentId}</span>
            )}
          </div>

          <div className="mq-field">
            <label htmlFor="wi-doc">Doctor</label>
            <select
              id="wi-doc"
              className={`mq-select${errors.doctorId ? " input-error" : ""}`}
              disabled={isSubmitting || deptDoctors.length === 0}
              value={effectiveDoctorId}
              onChange={(e) => handleField("doctorId", e.target.value)}
            >
              {deptDoctors.length === 0 ? (
                <option value="">No doctors in department</option>
              ) : (
                deptDoctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.fullName} · {doc.roomNumber || "Room TBD"} (
                    {doc.acceptingAppointments === false
                      ? "Bookings Paused"
                      : formatAvailabilityStatus(doc.availabilityStatus)}
                    )
                  </option>
                ))
              )}
            </select>
            {errors.doctorId && (
              <span className="auth-field-error">{errors.doctorId}</span>
            )}
          </div>

          <div className="mq-field full">
            <label htmlFor="wi-visit">Visit type</label>
            <select
              id="wi-visit"
              className="mq-select"
              disabled={isSubmitting}
              value={form.visitType}
              onChange={(e) => handleField("visitType", e.target.value)}
            >
              {WALK_IN_VISIT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="mq-field full">
            <label htmlFor="wi-reason">Reason for visit</label>
            <textarea
              id="wi-reason"
              className={`mq-textarea${errors.reason ? " input-error" : ""}`}
              maxLength={500}
              disabled={isSubmitting}
              placeholder="Brief reason for walk-in consultation..."
              value={form.reason}
              onChange={(e) => handleField("reason", e.target.value)}
            />
            {errors.reason && (
              <span className="auth-field-error">{errors.reason}</span>
            )}
          </div>

          <div className="mq-field full">
            <div className="mq-wizard-footer" style={{ marginTop: 4 }}>
              <span style={{ fontSize: 12, color: "#627473" }}>
                Walk-ins are immediately added as <strong>Waiting</strong> on{" "}
                <strong>{selectedDate}</strong>.
              </span>
              <button
                type="submit"
                className="mq-btn mq-btn-primary"
                disabled={isSubmitting || deptDoctors.length === 0}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="mq-spin" /> Registering...
                  </>
                ) : (
                  <>
                    <UserPlus size={16} /> Register &amp; Issue Token
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </article>

      <article className="dash-panel">
        <div className="dash-panel-header">
          <h3>Registration Guidelines</h3>
          <span className="dash-panel-badge">Backend Rules</span>
        </div>

        <div className="dash-placeholder-list">
          <div className="dash-list-item">
            <div>
              <strong>Duplicate Patient Matching</strong>
              <span>
                The backend matches walk-ins with the same full name and phone
                number to avoid duplicate patient records.
              </span>
            </div>
          </div>
          <div className="dash-list-item">
            <div>
              <strong>Atomic Token Generation</strong>
              <span>
                Tokens are allocated transactionally per doctor and date with
                department prefixes under a database lock.
              </span>
            </div>
          </div>
          <div className="dash-list-item">
            <div>
              <strong>Instant Queue Placement</strong>
              <span>
                Newly registered walk-ins enter the selected doctor&apos;s queue
                with status Waiting and notify the assigned doctor.
              </span>
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}

export default WalkInRegistration;
