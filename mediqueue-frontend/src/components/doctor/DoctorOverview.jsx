import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  PhoneCall,
  Play,
  RefreshCw,
  Stethoscope,
  Users,
} from "lucide-react";
import {
  formatAppointmentDate,
  formatAvailabilityStatus,
  formatStatusLabel,
  formatTimeLabel,
  getInitials,
  getStatusClass,
} from "../../utils/patientFormatters";

function DoctorOverview({
  doctorName,
  doctorProfile,
  summary,
  queue,
  selectedDate,
  isLoading,
  error,
  actionBusy,
  onRetry,
  onNavigate,
  onCallNext,
  onStartConsultation,
  onOpenWorkspace,
}) {
  const departmentName =
    summary?.departmentName || doctorProfile?.departmentName || "Department";
  const specialization = doctorProfile?.specialization || doctorProfile?.title;
  const roomNumber = summary?.roomNumber || doctorProfile?.roomNumber || "Room TBD";
  const floorLabel = doctorProfile?.departmentFloor || null;
  const availabilityStatus = doctorProfile?.availabilityStatus || "AVAILABLE";
  const accepting = doctorProfile?.acceptingAppointments !== false;
  const isAvailable = availabilityStatus === "AVAILABLE";

  const activePatient = queue.find(
    (apt) => apt.status === "IN_CONSULTATION" || apt.status === "CALLED"
  );
  const nextEligible = queue.find(
    (apt) => apt.status === "WAITING" || apt.status === "CHECKED_IN"
  );

  const totalToday = summary?.totalToday ?? queue.length;
  const waitingCount = summary?.waitingCount ?? 0;
  const completedCount = summary?.completedCount ?? 0;
  const avgDuration =
    summary?.averageConsultationMinutes ??
    doctorProfile?.averageConsultationMinutes ??
    0;

  return (
    <>
      {error && (
        <div className="mq-inline-banner" role="alert">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <AlertCircle size={16} />
            {error}
          </span>
          <button
            type="button"
            className="mq-btn mq-btn-secondary mq-btn-sm"
            onClick={onRetry}
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {/* Welcome Banner with Doctor Identity */}
      <section className="dash-welcome-card">
        <div className="doc-profile-strip">
          <span className="doc-hero-avatar" aria-hidden="true">
            {getInitials(doctorName)}
          </span>
          <div>
            <h2>Welcome back, {doctorName}</h2>
            <p>
              {specialization
                ? `${specialization}${specialization !== departmentName ? ` · ${departmentName}` : ""}`
                : departmentName}
            </p>
            <div className="doc-hero-meta">
              <span>
                <CalendarDays size={13} /> {formatAppointmentDate(selectedDate)}{" "}
                ({selectedDate})
              </span>
              <span>
                <MapPin size={13} /> {roomNumber}
                {floorLabel ? ` · ${floorLabel}` : ""}
              </span>
              <span
                className={`doc-avail-pill${isAvailable && accepting ? "" : " unavailable"}`}
              >
                <span className="doc-avail-dot" aria-hidden="true"></span>
                {formatAvailabilityStatus(availabilityStatus)}
                {!accepting && " · Bookings Paused"}
              </span>
            </div>
          </div>
        </div>

        <div className="dash-welcome-actions">
          <button
            type="button"
            className="dash-welcome-btn-light"
            onClick={onCallNext}
            disabled={actionBusy || Boolean(activePatient) || !nextEligible}
            title={
              activePatient
                ? `Complete or resolve ${activePatient.tokenDisplay} first`
                : !nextEligible
                  ? "No waiting patients eligible to call"
                  : `Call ${nextEligible.patientName} (${nextEligible.tokenDisplay})`
            }
          >
            <PhoneCall size={16} /> Call Next Patient
          </button>
          <button
            type="button"
            className="dash-welcome-btn-ghost"
            onClick={() => onNavigate("queue")}
          >
            <Users size={16} /> View Queue
          </button>
        </div>
      </section>

      {/* Active Patient Spotlight */}
      {activePatient && (
        <section
          className={`doc-active-banner${
            activePatient.status === "CALLED" ? " is-called" : ""
          }`}
          aria-label="Current active patient"
        >
          <div className="doc-active-left">
            <div className="doc-active-token">
              <small>Token</small>
              <strong>{activePatient.tokenDisplay}</strong>
            </div>
            <div className="doc-active-info">
              <h4>
                {activePatient.patientName}{" "}
                <span
                  className={`doc-status ${getStatusClass(activePatient.status)}`}
                  style={{ marginLeft: 6 }}
                >
                  {formatStatusLabel(activePatient.status)}
                </span>
              </h4>
              <p>
                {activePatient.visitType || "Consultation"} ·{" "}
                {formatTimeLabel(activePatient.appointmentTime)}
                {activePatient.reason ? ` · ${activePatient.reason}` : ""}
              </p>
            </div>
          </div>

          <div className="doc-active-actions">
            {activePatient.status === "CALLED" ? (
              <button
                type="button"
                className="mq-btn mq-btn-primary mq-btn-sm"
                disabled={actionBusy}
                onClick={() => onStartConsultation(activePatient.id)}
              >
                <Play size={14} /> Start Consultation
              </button>
            ) : (
              <button
                type="button"
                className="mq-btn mq-btn-primary mq-btn-sm"
                onClick={() => onOpenWorkspace(activePatient.id)}
              >
                <Stethoscope size={14} /> Open Workspace
              </button>
            )}
          </div>
        </section>
      )}

      {/* KPI Cards */}
      <section className="dash-stats-grid" aria-label="Doctor daily metrics">
        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Total Appointments</span>
            <span className="dash-stat-icon">
              <CalendarDays size={18} />
            </span>
          </div>
          <div className="dash-stat-value">{isLoading ? "…" : totalToday}</div>
          <span className="dash-stat-note">
            {summary?.scheduledCount
              ? `${summary.scheduledCount} scheduled · ${summary.cancelledCount || 0} cancelled`
              : `Date: ${selectedDate}`}
          </span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Waiting Patients</span>
            <span className="dash-stat-icon amber">
              <Users size={18} />
            </span>
          </div>
          <div className="dash-stat-value">{isLoading ? "…" : waitingCount}</div>
          <span className="dash-stat-note">
            {summary?.nextEligibleToken
              ? `Next eligible: ${summary.nextEligibleToken}`
              : "No patients waiting"}
          </span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Completed Consultations</span>
            <span className="dash-stat-icon sage">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading ? "…" : completedCount}
          </div>
          <span className="dash-stat-note">
            {summary?.noShowCount
              ? `${summary.noShowCount} no show`
              : "Current schedule"}
          </span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Avg. Consultation</span>
            <span className="dash-stat-icon">
              <Clock3 size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading ? "…" : avgDuration ? `${avgDuration} min` : "—"}
          </div>
          <span className="dash-stat-note">
            {summary?.currentServingToken
              ? `Now serving ${summary.currentServingToken}`
              : "No active consultation"}
          </span>
        </article>
      </section>

      {/* Quick Actions */}
      <section className="doc-quick-grid" aria-label="Doctor quick actions">
        <button
          type="button"
          className="mq-quick-card"
          onClick={() => onNavigate("queue")}
        >
          <span className="mq-quick-icon">
            <Users size={20} />
          </span>
          <div>
            <strong>Consultation Queue</strong>
            <span>Manage waiting tokens</span>
          </div>
        </button>

        <button
          type="button"
          className="mq-quick-card"
          disabled={actionBusy || Boolean(activePatient) || !nextEligible}
          onClick={onCallNext}
        >
          <span className="mq-quick-icon amber">
            <PhoneCall size={20} />
          </span>
          <div>
            <strong>Call Next Patient</strong>
            <span>
              {nextEligible
                ? `Ready: ${nextEligible.tokenDisplay}`
                : activePatient
                  ? `Active: ${activePatient.tokenDisplay}`
                  : "Queue clear"}
            </span>
          </div>
        </button>

        <button
          type="button"
          className="mq-quick-card"
          onClick={() => onNavigate("schedule")}
        >
          <span className="mq-quick-icon sage">
            <CalendarClock size={20} />
          </span>
          <div>
            <strong>View Schedule</strong>
            <span>Weekly hours &amp; bookings</span>
          </div>
        </button>

        <button
          type="button"
          className="mq-quick-card"
          onClick={() => onNavigate("availability")}
        >
          <span className="mq-quick-icon">
            <Stethoscope size={20} />
          </span>
          <div>
            <strong>Availability</strong>
            <span>Clinic hours &amp; status</span>
          </div>
        </button>
      </section>

      {/* Queue Preview */}
      <article className="dash-panel">
        <div className="dash-panel-header">
          <h3>Queue for {formatAppointmentDate(selectedDate)}</h3>
          <button
            type="button"
            className="mq-btn mq-btn-mint mq-btn-sm"
            onClick={() => onNavigate("queue")}
          >
            Open Full Queue <ArrowRight size={14} />
          </button>
        </div>

        {isLoading ? (
          <div className="mq-loading-panel" style={{ border: "none" }}>
            <Loader2 size={18} className="mq-spin" />
            <span>Loading queue...</span>
          </div>
        ) : queue.length === 0 ? (
          <div className="mq-empty-state">
            <Users size={28} color="#4c8f83" />
            <h4>No appointments on {formatAppointmentDate(selectedDate)}</h4>
            <p>
              Select another date in Consultation Queue to view scheduled or
              previous clinic days.
            </p>
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Token</th>
                  <th>Patient</th>
                  <th>Visit Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((apt) => (
                  <tr key={apt.id}>
                    <td>{formatTimeLabel(apt.appointmentTime)}</td>
                    <td>
                      <strong>{apt.tokenDisplay}</strong>
                    </td>
                    <td>
                      <div className="doc-patient-cell">
                        <strong>{apt.patientName}</strong>
                        <span>{apt.patientCode}</span>
                      </div>
                    </td>
                    <td>{apt.visitType || "Consultation"}</td>
                    <td>
                      <span className={`doc-status ${getStatusClass(apt.status)}`}>
                        {formatStatusLabel(apt.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </>
  );
}

export default DoctorOverview;
