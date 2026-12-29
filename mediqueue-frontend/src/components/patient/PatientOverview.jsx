import {
  AlertCircle,
  ArrowRight,
  Bell,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Loader2,
  MapPin,
  RefreshCw,
  Ticket,
  XCircle,
} from "lucide-react";
import {
  formatAppointmentDate,
  formatStatusLabel,
  formatTimeLabel,
  getStatusClass,
  isUpcomingStatus,
  formatRelativeTime,
} from "../../utils/patientFormatters";

function PatientOverview({
  appointments,
  activeAppointment,
  activeQueueStatus,
  notifications,
  unreadCount,
  isLoading,
  error,
  onRetry,
  onNavigate,
  onTrackAppointment,
}) {
  const totalCount = appointments.length;
  const upcomingAppointments = appointments.filter((apt) =>
    isUpcomingStatus(apt.status)
  );
  const completedCount = appointments.filter(
    (apt) => apt.status === "COMPLETED"
  ).length;
  const cancelledCount = appointments.filter(
    (apt) => apt.status === "CANCELLED"
  ).length;

  const recentAlerts = notifications.slice(0, 3);
  const nextAppointment = upcomingAppointments[0] || null;

  const queueStatusValue = activeQueueStatus?.status || activeAppointment?.status;
  const queuePeopleAhead =
    typeof activeQueueStatus?.peopleAhead === "number"
      ? activeQueueStatus.peopleAhead
      : null;
  const queueCompletedCount =
    typeof activeQueueStatus?.completedCount === "number"
      ? activeQueueStatus.completedCount
      : null;
  const queueWaitMinutes =
    typeof activeQueueStatus?.estimatedWaitMinutes === "number"
      ? activeQueueStatus.estimatedWaitMinutes
      : typeof activeAppointment?.estimatedWaitMinutes === "number"
        ? activeAppointment.estimatedWaitMinutes
        : null;
  const nowServingToken = activeQueueStatus?.nowServingToken || null;

  const progress =
    queueStatusValue === "COMPLETED"
      ? 100
      : queueStatusValue === "IN_CONSULTATION" || queueStatusValue === "CALLED"
        ? 95
        : queuePeopleAhead !== null
          ? Math.min(92, Math.max(15, Math.round(100 - queuePeopleAhead * 12)))
          : null;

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

      {/* KPI Stats */}
      <section className="dash-stats-grid" aria-label="Patient summary">
        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Total Appointments</span>
            <span className="dash-stat-icon">
              <CalendarDays size={18} />
            </span>
          </div>
          <div className="dash-stat-value">{isLoading ? "…" : totalCount}</div>
          <span className="dash-stat-note">
            {nextAppointment
              ? `Next: ${formatAppointmentDate(
                  nextAppointment.appointmentDate
                )} · ${formatTimeLabel(nextAppointment.appointmentTime)}`
              : "No upcoming visits booked"}
          </span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Upcoming Visits</span>
            <span className="dash-stat-icon sage">
              <Ticket size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading ? "…" : upcomingAppointments.length}
          </div>
          <span className="dash-stat-note">
            {activeAppointment
              ? `Active token ${activeAppointment.tokenDisplay}`
              : "Book a visit to receive a token"}
          </span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Completed</span>
            <span className="dash-stat-icon amber">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading ? "…" : completedCount}
          </div>
          <span className="dash-stat-note">
            {unreadCount > 0
              ? `${unreadCount} unread alert${unreadCount === 1 ? "" : "s"}`
              : "All alerts caught up"}
          </span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Cancelled</span>
            <span className="dash-stat-icon">
              <XCircle size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading ? "…" : cancelledCount}
          </div>
          <span className="dash-stat-note">Total recorded visits</span>
        </article>
      </section>

      {/* Quick Actions */}
      <section className="mq-quick-actions" aria-label="Quick actions">
        <button
          type="button"
          className="mq-quick-card"
          onClick={() => onNavigate("book")}
        >
          <span className="mq-quick-icon">
            <CalendarPlus size={20} />
          </span>
          <div>
            <strong>Book Appointment</strong>
            <span>Pick a doctor, slot &amp; get a live token</span>
          </div>
        </button>

        <button
          type="button"
          className="mq-quick-card"
          onClick={() => onNavigate("tokens")}
        >
          <span className="mq-quick-icon sage">
            <Ticket size={20} />
          </span>
          <div>
            <strong>Track Live Queue</strong>
            <span>View token position &amp; wait estimates</span>
          </div>
        </button>

        <button
          type="button"
          className="mq-quick-card"
          onClick={() => onNavigate("alerts")}
        >
          <span className="mq-quick-icon amber">
            <Bell size={20} />
          </span>
          <div>
            <strong>Queue Alerts</strong>
            <span>
              {unreadCount > 0
                ? `${unreadCount} new notification${unreadCount === 1 ? "" : "s"}`
                : "View recent queue & visit updates"}
            </span>
          </div>
        </button>
      </section>

      {/* Main Split: Live Queue Mini Widget + Alerts */}
      <section className="dash-panels-grid">
        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Active Queue Snapshot</h3>
            {activeAppointment ? (
              <span
                className={`mq-live-pill${
                  queueStatusValue === "CALLED" ||
                  queueStatusValue === "IN_CONSULTATION"
                    ? " called"
                    : ""
                }`}
              >
                <span className="mq-live-dot" aria-hidden="true"></span>
                {formatStatusLabel(queueStatusValue)}
              </span>
            ) : (
              <span className="dash-panel-badge">Idle</span>
            )}
          </div>

          {isLoading ? (
            <div className="mq-loading-panel" style={{ border: "none" }}>
              <Loader2 size={18} className="mq-spin" />
              <span>Loading queue details...</span>
            </div>
          ) : activeAppointment ? (
            <div className="mq-queue-mini">
              <div className="mq-queue-mini-top">
                <div>
                  <span className="mq-token-label">Your Token Number</span>
                  <div className="mq-token-number-sm">
                    {activeQueueStatus?.tokenDisplay ||
                      activeAppointment.tokenDisplay}
                  </div>
                  <p className="mq-lineup-sub">
                    {activeAppointment.doctorName} ·{" "}
                    {activeAppointment.departmentName}
                  </p>
                </div>
                <button
                  type="button"
                  className="mq-btn mq-btn-primary mq-btn-sm"
                  onClick={() => onTrackAppointment(activeAppointment.id)}
                >
                  Open Tracker <ArrowRight size={14} />
                </button>
              </div>

              <div className="mq-queue-mini-stats">
                <div className="mq-queue-mini-stat">
                  <small>Now serving</small>
                  <strong>{nowServingToken || "—"}</strong>
                </div>
                <div className="mq-queue-mini-stat">
                  <small>People ahead</small>
                  <strong>
                    {queuePeopleAhead !== null ? queuePeopleAhead : "—"}
                  </strong>
                </div>
                <div className="mq-queue-mini-stat">
                  <small>Est. wait</small>
                  <strong>
                    {queueWaitMinutes !== null
                      ? queueWaitMinutes === 0 &&
                        (queueStatusValue === "CALLED" ||
                          queueStatusValue === "IN_CONSULTATION")
                        ? "Now"
                        : `${queueWaitMinutes} min`
                      : "—"}
                  </strong>
                </div>
              </div>

              {progress !== null && (
                <div>
                  <div className="dash-progress-item-top">
                    <span>
                      Queue progress
                      {queueCompletedCount !== null
                        ? ` · ${queueCompletedCount} completed today`
                        : ""}
                    </span>
                    <span>{progress}%</span>
                  </div>
                  <div className="dash-progress-track">
                    <div
                      className="dash-progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mq-empty-state">
              <Ticket size={28} color="#4c8f83" />
              <h4>No active queue token</h4>
              <p>Book a new appointment to receive your digital queue token.</p>
              <button
                type="button"
                className="mq-btn mq-btn-primary mq-btn-sm"
                style={{ marginTop: 14 }}
                onClick={() => onNavigate("book")}
              >
                Book Appointment
              </button>
            </div>
          )}
        </article>

        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Recent Alerts</h3>
            <button
              type="button"
              className="mq-btn mq-btn-secondary mq-btn-sm"
              onClick={() => onNavigate("alerts")}
            >
              View all
            </button>
          </div>

          {isLoading ? (
            <div className="mq-loading-panel" style={{ border: "none" }}>
              <Loader2 size={18} className="mq-spin" />
              <span>Loading notifications...</span>
            </div>
          ) : recentAlerts.length === 0 ? (
            <div className="mq-empty-state">
              <Bell size={24} color="#4c8f83" />
              <h4>No alerts yet</h4>
              <p>Booking, check-in, and queue updates will appear here.</p>
            </div>
          ) : (
            <div className="dash-placeholder-list">
              {recentAlerts.map((alert) => {
                const isUnread = alert.read === false;
                return (
                  <div
                    key={alert.id}
                    className={`mq-alert-item${isUnread ? " unread" : ""}`}
                  >
                    <div className="mq-alert-body">
                      <strong>
                        {isUnread && (
                          <span
                            className="mq-unread-dot"
                            aria-hidden="true"
                          ></span>
                        )}
                        {alert.title}
                      </strong>
                      <p>{alert.message}</p>
                    </div>
                    <span className="mq-alert-time">
                      {formatRelativeTime(alert.createdAt)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </section>

      {/* Upcoming Appointments Preview */}
      <article className="dash-panel">
        <div className="dash-panel-header">
          <h3>Upcoming Appointments</h3>
          <button
            type="button"
            className="mq-btn mq-btn-mint mq-btn-sm"
            onClick={() => onNavigate("appointments")}
          >
            Manage all <ArrowRight size={14} />
          </button>
        </div>

        {isLoading ? (
          <div className="mq-loading-panel" style={{ border: "none" }}>
            <Loader2 size={18} className="mq-spin" />
            <span>Loading appointments...</span>
          </div>
        ) : upcomingAppointments.length === 0 ? (
          <div className="mq-empty-state">
            <CalendarDays size={28} color="#4c8f83" />
            <h4>No upcoming visits</h4>
            <p>Schedule your next consultation in under a minute.</p>
            <button
              type="button"
              className="mq-btn mq-btn-primary mq-btn-sm"
              style={{ marginTop: 14 }}
              onClick={() => onNavigate("book")}
            >
              Book Appointment
            </button>
          </div>
        ) : (
          <div className="dash-placeholder-list">
            {upcomingAppointments.slice(0, 3).map((apt) => (
              <div key={apt.id} className="dash-list-item">
                <div>
                  <strong>
                    {apt.doctorName} · {apt.departmentName}
                  </strong>
                  <span>
                    {formatAppointmentDate(apt.appointmentDate)} at{" "}
                    {formatTimeLabel(apt.appointmentTime)} ·{" "}
                    <MapPin
                      size={11}
                      style={{ display: "inline", verticalAlign: "-1px" }}
                    />{" "}
                    {apt.roomNumber || "Room TBD"} · Token {apt.tokenDisplay}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    className={`mq-status-badge ${getStatusClass(apt.status)}`}
                  >
                    {formatStatusLabel(apt.status)}
                  </span>
                  <button
                    type="button"
                    className="mq-btn mq-btn-secondary mq-btn-sm"
                    onClick={() => onTrackAppointment(apt.id)}
                  >
                    Track
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>
    </>
  );
}

export default PatientOverview;
