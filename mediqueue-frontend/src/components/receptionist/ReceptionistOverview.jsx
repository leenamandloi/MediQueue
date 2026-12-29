import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Stethoscope,
  Ticket,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { formatAppointmentDate } from "../../utils/patientFormatters";

const ACTIVE_QUEUE_STATUSES = [
  "CHECKED_IN",
  "WAITING",
  "CALLED",
  "IN_CONSULTATION",
  "COMPLETED",
];
const WAITING_STATUSES = ["CHECKED_IN", "WAITING"];

function getQueueStatusLabel(summary) {
  if (summary.queuePaused) return "Paused";
  if (summary.currentServingToken || summary.waitingCount > 0) {
    return summary.waitingCount >= 4 ? "Busy" : "Active";
  }
  return "Idle";
}

function ReceptionistOverview({
  receptionistName,
  selectedDate,
  appointments,
  departmentQueues,
  activities,
  availableDoctorsCount,
  totalDoctorsCount,
  isLoading,
  error,
  onRetry,
  onNavigate,
}) {
  const checkedInCount = appointments.filter((apt) =>
    ACTIVE_QUEUE_STATUSES.includes(apt.status)
  ).length;
  const waitingCount = appointments.filter((apt) =>
    WAITING_STATUSES.includes(apt.status)
  ).length;
  const completedCount = appointments.filter(
    (apt) => apt.status === "COMPLETED"
  ).length;
  const tokensIssued = appointments.filter(
    (apt) => apt.tokenDisplay && apt.status !== "CANCELLED"
  ).length;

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

      <section className="dash-welcome-card">
        <div>
          <h2>Welcome back, {receptionistName}</h2>
          <p>
            Coordinate walk-ins, check in arriving patients, issue unique queue
            tokens, and monitor live department queues across the hospital.
          </p>
          <div className="doc-hero-meta">
            <span>
              <CalendarDays size={13} /> {formatAppointmentDate(selectedDate)}{" "}
              ({selectedDate})
            </span>
            <span>
              <Stethoscope size={13} /> {availableDoctorsCount} of{" "}
              {totalDoctorsCount} doctors available
            </span>
          </div>
        </div>
        <div className="dash-welcome-actions">
          <button
            type="button"
            className="dash-welcome-btn-light"
            onClick={() => onNavigate("walkin")}
          >
            <UserPlus size={16} /> Register Walk-in
          </button>
          <button
            type="button"
            className="dash-welcome-btn-ghost"
            onClick={() => onNavigate("checkin")}
          >
            <UserCheck size={16} /> Check-In Desk
          </button>
        </div>
      </section>

      {/* 5 KPI Cards */}
      <section className="rec-stats-grid" aria-label="Front desk summary">
        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Total Appointments</span>
            <span className="dash-stat-icon">
              <CalendarDays size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading ? "…" : appointments.length}
          </div>
          <span className="dash-stat-note">
            {completedCount} completed · {selectedDate}
          </span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Checked In</span>
            <span className="dash-stat-icon sage">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading ? "…" : checkedInCount}
          </div>
          <span className="dash-stat-note">Active or completed today</span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Waiting Patients</span>
            <span className="dash-stat-icon amber">
              <Users size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading ? "…" : waitingCount}
          </div>
          <span className="dash-stat-note">Ready to be called</span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Tokens Issued</span>
            <span className="dash-stat-icon">
              <Ticket size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading ? "…" : tokensIssued}
          </div>
          <span className="dash-stat-note">Unique per doctor/day</span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Available Doctors</span>
            <span className="dash-stat-icon sage">
              <Stethoscope size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading ? "…" : `${availableDoctorsCount}/${totalDoctorsCount}`}
          </div>
          <span className="dash-stat-note">Active in directory</span>
        </article>
      </section>

      {/* Quick Actions */}
      <section className="doc-quick-grid" aria-label="Desk quick actions">
        <button
          type="button"
          className="mq-quick-card"
          onClick={() => onNavigate("walkin")}
        >
          <span className="mq-quick-icon">
            <UserPlus size={20} />
          </span>
          <div>
            <strong>Walk-in Registration</strong>
            <span>Register &amp; issue token</span>
          </div>
        </button>

        <button
          type="button"
          className="mq-quick-card"
          onClick={() => onNavigate("checkin")}
        >
          <span className="mq-quick-icon sage">
            <UserCheck size={20} />
          </span>
          <div>
            <strong>Check-In Desk</strong>
            <span>Verify arriving patients</span>
          </div>
        </button>

        <button
          type="button"
          className="mq-quick-card"
          onClick={() => onNavigate("tokens")}
        >
          <span className="mq-quick-icon amber">
            <Ticket size={20} />
          </span>
          <div>
            <strong>Token Management</strong>
            <span>Inspect issued tokens</span>
          </div>
        </button>

        <button
          type="button"
          className="mq-quick-card"
          onClick={() => onNavigate("queues")}
        >
          <span className="mq-quick-icon">
            <Building2 size={20} />
          </span>
          <div>
            <strong>Department Queues</strong>
            <span>Monitor live wait times</span>
          </div>
        </button>
      </section>

      {/* Department Queue Summary + Recent Session Desk Activity */}
      <section className="dash-panels-grid">
        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Department Queue Summary</h3>
            <button
              type="button"
              className="mq-btn mq-btn-mint mq-btn-sm"
              onClick={() => onNavigate("queues")}
            >
              Monitor All <ArrowRight size={14} />
            </button>
          </div>

          {isLoading ? (
            <div className="mq-loading-panel" style={{ border: "none" }}>
              <Loader2 size={18} className="mq-spin" />
              <span>Loading department queues...</span>
            </div>
          ) : departmentQueues.length === 0 ? (
            <div className="mq-empty-state">
              <Building2 size={24} color="#4c8f83" />
              <h4>No active departments</h4>
              <p>Department queue summaries will appear here.</p>
            </div>
          ) : (
            <div className="dash-placeholder-list">
              {departmentQueues.map((summary) => {
                const statusLabel = getQueueStatusLabel(summary);
                return (
                  <div key={summary.departmentId} className="dash-list-item">
                    <div>
                      <strong>{summary.departmentName}</strong>
                      <span>
                        Serving: {summary.currentServingToken || "—"} ·{" "}
                        {summary.waitingCount} waiting · {summary.completedCount}{" "}
                        completed · Est. ~{summary.estimatedWaitMinutes} min
                      </span>
                    </div>
                    <span
                      className={`rec-qstatus ${statusLabel.toLowerCase()}`}
                    >
                      {statusLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </article>

        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Session Desk Activity</h3>
            <button
              type="button"
              className="mq-btn mq-btn-secondary mq-btn-sm"
              onClick={() => onNavigate("activity")}
            >
              View Log
            </button>
          </div>

          {activities.length === 0 ? (
            <div className="mq-empty-state">
              <CheckCircle2 size={24} color="#4c8f83" />
              <h4>No actions in this session yet</h4>
              <p>Walk-in registrations and check-ins performed now appear here.</p>
            </div>
          ) : (
            <div className="dash-placeholder-list">
              {activities.slice(0, 5).map((act) => (
                <div key={act.id} className="rec-activity-item">
                  <div className="rec-activity-text">
                    <strong>{act.type}</strong>
                    <p>{act.message}</p>
                  </div>
                  <span className="rec-activity-time">{act.time}</span>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </>
  );
}

export default ReceptionistOverview;
