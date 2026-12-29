import { useMemo, useState } from "react";
import {
  CalendarDays,
  Edit3,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  Search,
  Stethoscope,
  X,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import {
  createDoctor,
  getAdminDoctorAvailability,
  updateAdminDoctorAvailability,
  updateDoctor,
  updateDoctorStatus,
} from "../../services/adminService";
import {
  formatAvailabilityStatus,
  formatFee,
} from "../../utils/patientFormatters";
import {
  INDIAN_MOBILE_PATTERN,
  sanitizeMobileInput,
  validateIndianMobile,
} from "../../utils/phoneValidation";
import {
  buildEmptyScheduleRows,
  hydrateScheduleRows,
  serializeScheduleRows,
  validateScheduleRows,
} from "../../utils/scheduleHelpers";
import WeeklyScheduleEditor from "./WeeklyScheduleEditor";

const AVAILABILITY_OPTIONS = ["AVAILABLE", "UNAVAILABLE"];

const STATUS_FILTERS = [
  { id: "ALL", label: "All" },
  { id: "ACTIVE", label: "Active" },
  { id: "INACTIVE", label: "Inactive" },
];

function DoctorManagement({
  doctors,
  departments,
  isLoading,
  onRefresh,
  onNotify,
}) {
  const [modalMode, setModalMode] = useState(null); // "add" | "edit" | null
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [scheduleRows, setScheduleRows] = useState(() => buildEmptyScheduleRows());
  const [scheduleDoctor, setScheduleDoctor] = useState(null);
  const [scheduleModalRows, setScheduleModalRows] = useState(() =>
    buildEmptyScheduleRows()
  );
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleError, setScheduleError] = useState("");

  const counts = useMemo(() => {
    const active = doctors.filter((d) => d.accountStatus === "ACTIVE").length;
    return {
      ALL: doctors.length,
      ACTIVE: active,
      INACTIVE: doctors.length - active,
    };
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (statusFilter === "ACTIVE" && doc.accountStatus !== "ACTIVE") {
        return false;
      }
      if (statusFilter === "INACTIVE" && doc.accountStatus === "ACTIVE") {
        return false;
      }
      if (!q) return true;
      return [
        doc.fullName,
        doc.email,
        doc.specialization,
        doc.title,
        doc.departmentName,
        doc.roomNumber,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [doctors, statusFilter, searchQuery]);

  const openAdd = () => {
    const firstActiveDept = departments.find((d) => d.active) || departments[0];
    setModalMode("add");
    setForm({
      fullName: "",
      email: "",
      phone: "",
      password: "",
      departmentId: firstActiveDept?.id ? String(firstActiveDept.id) : "",
      title: "",
      specialization: "",
      roomNumber: "",
      experienceYears: "5",
      consultationFee: "500.00",
      averageConsultationMinutes: "10",
      availabilityStatus: "AVAILABLE",
      acceptingAppointments: true,
      bio: "",
    });
    setScheduleRows(buildEmptyScheduleRows());
    setFormError("");
  };

  const openEdit = (doc) => {
    setModalMode("edit");
    setForm({
      id: doc.id,
      fullName: doc.fullName || "",
      phone: doc.phone || "",
      departmentId: String(doc.departmentId || departments[0]?.id || ""),
      title: doc.title || "",
      specialization: doc.specialization || "",
      roomNumber: doc.roomNumber || "",
      experienceYears: doc.experienceYears ?? "",
      consultationFee: doc.consultationFee ?? "",
      averageConsultationMinutes: doc.averageConsultationMinutes ?? 10,
      availabilityStatus: doc.availabilityStatus || "AVAILABLE",
      acceptingAppointments: doc.acceptingAppointments !== false,
      bio: doc.bio || "",
    });
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    const phoneError = validateIndianMobile(form.phone);
    if (phoneError) {
      setFormError(phoneError);
      return;
    }

    const basePayload = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      departmentId: Number(form.departmentId),
      title: form.title.trim() || null,
      specialization: form.specialization.trim() || null,
      roomNumber: form.roomNumber.trim() || null,
      experienceYears:
        form.experienceYears === "" ? null : Number(form.experienceYears),
      consultationFee:
        form.consultationFee === "" ? null : Number(form.consultationFee),
      averageConsultationMinutes:
        form.averageConsultationMinutes === ""
          ? 10
          : Number(form.averageConsultationMinutes),
      availabilityStatus: form.availabilityStatus,
      acceptingAppointments: Boolean(form.acceptingAppointments),
      bio: form.bio.trim() || null,
    };

    setSubmitting(true);
    try {
      if (modalMode === "add") {
        const scheduleErr = validateScheduleRows(scheduleRows);
        if (scheduleErr) {
          setFormError(scheduleErr);
          setSubmitting(false);
          return;
        }
        const serializedSchedule = serializeScheduleRows(
          scheduleRows,
          basePayload.averageConsultationMinutes
        );
        await createDoctor({
          ...basePayload,
          email: form.email.trim(),
          password: form.password,
          weeklySchedule: serializedSchedule,
        });
        onNotify(
          serializedSchedule.length > 0
            ? `Doctor ${basePayload.fullName} created with ${serializedSchedule.length} working day(s).`
            : `Doctor ${basePayload.fullName} created. Configure weekly schedule anytime.`
        );
      } else {
        await updateDoctor(form.id, basePayload);
        onNotify(`Doctor ${basePayload.fullName} updated.`);
      }
      setModalMode(null);
      await onRefresh();
    } catch (err) {
      const fe = err?.response?.data?.fieldErrors;
      const firstErr = fe ? Object.values(fe)[0] : null;
      const backendMsg = extractApiErrorMessage(err, "Unable to save doctor.");
      setFormError(
        firstErr && backendMsg === "Request validation failed."
          ? firstErr
          : backendMsg
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openScheduleModal = async (doc) => {
    setScheduleDoctor(doc);
    setScheduleModalRows(buildEmptyScheduleRows());
    setScheduleError("");
    setScheduleLoading(true);
    try {
      const data = await getAdminDoctorAvailability(doc.id);
      setScheduleModalRows(hydrateScheduleRows(data?.weeklySchedule || []));
    } catch (err) {
      setScheduleError(
        extractApiErrorMessage(err, "Unable to load doctor schedule.")
      );
    } finally {
      setScheduleLoading(false);
    }
  };

  const handleSaveSchedule = async () => {
    if (!scheduleDoctor || scheduleSaving) return;
    setScheduleError("");
    const validationErr = validateScheduleRows(scheduleModalRows);
    if (validationErr) {
      setScheduleError(validationErr);
      return;
    }
    setScheduleSaving(true);
    try {
      const serialized = serializeScheduleRows(
        scheduleModalRows,
        scheduleDoctor.averageConsultationMinutes || 10
      );
      await updateAdminDoctorAvailability(scheduleDoctor.id, serialized);
      onNotify(
        `Weekly schedule saved for ${scheduleDoctor.fullName} (${serialized.length} working day(s)).`
      );
      setScheduleDoctor(null);
      await onRefresh();
    } catch (err) {
      setScheduleError(
        extractApiErrorMessage(err, "Unable to save weekly schedule.")
      );
    } finally {
      setScheduleSaving(false);
    }
  };

  const handleToggleStatus = async (doc) => {
    if (busyId) return;
    const next = doc.accountStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setBusyId(doc.id);
    try {
      await updateDoctorStatus(doc.id, next);
      onNotify(`${doc.fullName} account set to ${next}.`);
      await onRefresh();
    } catch (err) {
      onNotify(extractApiErrorMessage(err, "Unable to update doctor status."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <article className="dash-panel">
        <div className="dash-panel-header" style={{ marginBottom: 12 }}>
          <div>
            <h3>Doctor Management</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              {counts.ALL} doctors ({counts.ACTIVE} active, {counts.INACTIVE}{" "}
              inactive).
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="mq-btn mq-btn-secondary mq-btn-sm"
              onClick={onRefresh}
            >
              <RefreshCw size={14} /> Refresh
            </button>
            <button
              type="button"
              className="mq-btn mq-btn-primary mq-btn-sm"
              onClick={openAdd}
            >
              <Plus size={15} /> Add Doctor
            </button>
          </div>
        </div>

        <div className="mq-filter-toolbar">
          <div
            className="mq-chip-row"
            role="tablist"
            aria-label="Filter doctors by account status"
          >
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === f.id}
                className={`mq-chip${statusFilter === f.id ? " active" : ""}`}
                onClick={() => setStatusFilter(f.id)}
              >
                {f.label} ({counts[f.id]})
              </button>
            ))}
          </div>

          <div className="mq-search-wrap" style={{ minWidth: 220 }}>
            <Search size={16} className="mq-search-icon" />
            <input
              type="text"
              className="mq-search-input"
              placeholder="Search name, dept, room..."
              aria-label="Search doctors"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </article>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading doctors...</span>
        </div>
      ) : filteredDoctors.length === 0 ? (
        <section className="mq-empty-state">
          <Stethoscope size={30} color="#4c8f83" />
          <h4>
            {doctors.length === 0 ? "No doctors found" : "No matching doctors"}
          </h4>
          <p>
            {doctors.length === 0
              ? "Add a doctor profile to start scheduling consultations."
              : "Try adjusting your search query or account status filter."}
          </p>
        </section>
      ) : (
        <article className="dash-panel">
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Department &amp; Room</th>
                  <th>Fee / Duration</th>
                  <th>Availability</th>
                  <th>Account</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDoctors.map((doc) => (
                  <tr
                    key={doc.id}
                    className={
                      doc.accountStatus !== "ACTIVE"
                        ? "adm-row-inactive"
                        : undefined
                    }
                  >
                    <td>
                      <div className="doc-patient-cell">
                        <strong>{doc.fullName}</strong>
                        <span>
                          {doc.specialization || doc.title || doc.email}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="doc-patient-cell">
                        <strong>{doc.departmentName}</strong>
                        <span>{doc.roomNumber || "Room TBD"}</span>
                      </div>
                    </td>
                    <td>
                      {formatFee(doc.consultationFee)} ·{" "}
                      {doc.averageConsultationMinutes || 10} min
                    </td>
                    <td>
                      <span
                        className={`doc-status ${
                          doc.availabilityStatus === "AVAILABLE"
                            ? "completed"
                            : "waiting"
                        }`}
                      >
                        {formatAvailabilityStatus(doc.availabilityStatus)}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`adm-acct-status${
                          doc.accountStatus !== "ACTIVE" ? " inactive" : ""
                        }`}
                      >
                        {doc.accountStatus}
                      </span>
                    </td>
                    <td>
                      <div className="doc-row-actions">
                        <button
                          type="button"
                          className="mq-btn mq-btn-mint mq-btn-sm"
                          onClick={() => openScheduleModal(doc)}
                        >
                          <CalendarDays size={13} /> Schedule
                        </button>
                        <button
                          type="button"
                          className="mq-btn mq-btn-secondary mq-btn-sm"
                          onClick={() => openEdit(doc)}
                        >
                          <Edit3 size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className={`mq-btn mq-btn-sm ${
                            doc.accountStatus === "ACTIVE"
                              ? "mq-btn-danger-outline"
                              : "mq-btn-primary"
                          }`}
                          disabled={busyId === doc.id}
                          onClick={() => handleToggleStatus(doc)}
                        >
                          <Power size={13} />{" "}
                          {doc.accountStatus === "ACTIVE"
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      )}

      {modalMode && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={modalMode === "add" ? "Add Doctor" : "Edit Doctor"}
        >
          <div className="mq-modal-card" style={{ maxWidth: modalMode === "add" ? 680 : 560 }}>
            <div className="mq-modal-head">
              <div>
                <h3>{modalMode === "add" ? "Add New Doctor" : "Edit Doctor"}</h3>
                <p>Creates/updates using backend doctor DTO validation.</p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                disabled={submitting}
                onClick={() => setModalMode(null)}
              >
                <X size={16} />
              </button>
            </div>

            <form
              className="mq-form-grid"
              onSubmit={handleSubmit}
              autoComplete="off"
              noValidate
            >
              <div className="mq-field">
                <label htmlFor="doc-name">Full Name</label>
                <input
                  id="doc-name"
                  className="mq-input"
                  required
                  value={form.fullName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fullName: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field">
                <label htmlFor="doc-phone">Mobile Number</label>
                <input
                  id="doc-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  pattern={INDIAN_MOBILE_PATTERN}
                  autoComplete="off"
                  placeholder="9876543210"
                  className="mq-input"
                  required
                  value={form.phone}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      phone: sanitizeMobileInput(e.target.value),
                    }))
                  }
                  onPaste={(e) => {
                    e.preventDefault();
                    const pasted = e.clipboardData?.getData("text") || "";
                    setForm((p) => ({
                      ...p,
                      phone: sanitizeMobileInput(pasted),
                    }));
                  }}
                />
                {form.phone && validateIndianMobile(form.phone) && (
                  <span className="auth-field-error">
                    {validateIndianMobile(form.phone)}
                  </span>
                )}
              </div>

              {modalMode === "add" && (
                <>
                  <div className="mq-field">
                    <label htmlFor="doc-email">Email</label>
                    <input
                      id="doc-email"
                      type="email"
                      autoComplete="off"
                      className="mq-input"
                      required
                      value={form.email}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, email: e.target.value }))
                      }
                    />
                  </div>
                  <div className="mq-field">
                    <label htmlFor="doc-pass">Initial Password</label>
                    <input
                      id="doc-pass"
                      type="password"
                      autoComplete="new-password"
                      className="mq-input"
                      required
                      placeholder="Min 8 chars, A-Z, a-z, 0-9"
                      value={form.password}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, password: e.target.value }))
                      }
                    />
                  </div>
                </>
              )}

              <div className="mq-field">
                <label htmlFor="doc-dept">Department</label>
                <select
                  id="doc-dept"
                  className="mq-select"
                  value={form.departmentId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, departmentId: e.target.value }))
                  }
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.active ? d.name : `${d.name} (Inactive)`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mq-field">
                <label htmlFor="doc-room">Room Number</label>
                <input
                  id="doc-room"
                  className="mq-input"
                  value={form.roomNumber}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, roomNumber: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field">
                <label htmlFor="doc-spec">Specialization</label>
                <input
                  id="doc-spec"
                  className="mq-input"
                  value={form.specialization}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, specialization: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field">
                <label htmlFor="doc-title">Title</label>
                <input
                  id="doc-title"
                  className="mq-input"
                  value={form.title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, title: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field">
                <label htmlFor="doc-fee">Consultation Fee (₹)</label>
                <input
                  id="doc-fee"
                  type="number"
                  step="0.01"
                  min="0"
                  className="mq-input"
                  value={form.consultationFee}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, consultationFee: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field">
                <label htmlFor="doc-dur">Avg Duration (min)</label>
                <input
                  id="doc-dur"
                  type="number"
                  min="5"
                  max="120"
                  className="mq-input"
                  value={form.averageConsultationMinutes}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      averageConsultationMinutes: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="mq-field">
                <label htmlFor="doc-exp">Experience (yrs)</label>
                <input
                  id="doc-exp"
                  type="number"
                  min="0"
                  max="70"
                  className="mq-input"
                  value={form.experienceYears}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, experienceYears: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field">
                <label htmlFor="doc-avail">Availability Status</label>
                <select
                  id="doc-avail"
                  className="mq-select"
                  value={form.availabilityStatus}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      availabilityStatus: e.target.value,
                    }))
                  }
                >
                  {AVAILABILITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {formatAvailabilityStatus(opt)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mq-field full">
                <label htmlFor="doc-bio">Bio</label>
                <textarea
                  id="doc-bio"
                  className="mq-textarea"
                  maxLength={500}
                  value={form.bio}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, bio: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field full">
                <div className="mq-pref-row">
                  <div>
                    <strong>Accepting Appointments</strong>
                    <span>Allow patients to book with this doctor</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(form.acceptingAppointments)}
                    className={`mq-toggle${form.acceptingAppointments ? " on" : ""}`}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        acceptingAppointments: !p.acceptingAppointments,
                      }))
                    }
                  />
                </div>
              </div>

              {modalMode === "add" && (
                <div className="mq-field full">
                  <WeeklyScheduleEditor
                    rows={scheduleRows}
                    onChange={setScheduleRows}
                    disabled={submitting}
                  />
                </div>
              )}

              {formError && (
                <div className="mq-field full">
                  <div className="mq-inline-banner" role="alert">
                    {formError}
                  </div>
                </div>
              )}

              <div className="mq-field full">
                <div className="mq-wizard-footer" style={{ marginTop: 0 }}>
                  <button
                    type="button"
                    className="mq-btn mq-btn-secondary"
                    disabled={submitting}
                    onClick={() => setModalMode(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="mq-btn mq-btn-primary"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={14} className="mq-spin" /> Saving...
                      </>
                    ) : modalMode === "add" ? (
                      "Create Doctor"
                    ) : (
                      "Save Changes"
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {scheduleDoctor && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Manage Weekly Schedule"
        >
          <div className="mq-modal-card" style={{ maxWidth: 680 }}>
            <div className="mq-modal-head">
              <div>
                <h3>Weekly Schedule — {scheduleDoctor.fullName}</h3>
                <p>
                  {scheduleDoctor.departmentName} ·{" "}
                  {scheduleDoctor.roomNumber || "Room TBD"} · Slot duration{" "}
                  {scheduleDoctor.averageConsultationMinutes || 10} min
                </p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                disabled={scheduleSaving}
                onClick={() => setScheduleDoctor(null)}
              >
                <X size={16} />
              </button>
            </div>

            {scheduleLoading ? (
              <div className="mq-loading-panel">
                <Loader2 size={20} className="mq-spin" />
                <span>Loading weekly schedule...</span>
              </div>
            ) : (
              <>
                <WeeklyScheduleEditor
                  rows={scheduleModalRows}
                  onChange={setScheduleModalRows}
                  disabled={scheduleSaving}
                />

                {scheduleError && (
                  <div
                    className="mq-inline-banner"
                    role="alert"
                    style={{ marginTop: 12 }}
                  >
                    {scheduleError}
                  </div>
                )}

                <div className="mq-wizard-footer" style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="mq-btn mq-btn-secondary"
                    disabled={scheduleSaving}
                    onClick={() => setScheduleDoctor(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="mq-btn mq-btn-primary"
                    disabled={scheduleSaving}
                    onClick={handleSaveSchedule}
                  >
                    {scheduleSaving ? (
                      <>
                        <Loader2 size={14} className="mq-spin" /> Saving...
                      </>
                    ) : (
                      "Save Schedule"
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default DoctorManagement;
