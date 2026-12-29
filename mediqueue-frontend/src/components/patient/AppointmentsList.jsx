import { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CalendarPlus,
  Clock3,
  Eye,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Ticket,
  X,
  XCircle,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import {
  cancelAppointment,
  getAppointmentById,
} from "../../services/patientService";
import {
  formatAppointmentDate,
  formatBookingSource,
  formatDateTimeLabel,
  formatSessionType,
  formatStatusLabel,
  formatTimeLabel,
  getStatusClass,
  isCancellableStatus,
  isUpcomingStatus,
} from "../../utils/patientFormatters";

const FILTERS = [
  { id: "upcoming", label: "Upcoming" },
  { id: "past", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
  { id: "no_show", label: "No Show" },
  { id: "all", label: "All Visits" },
];

function AppointmentsList({
  appointments,
  isLoading,
  error,
  onRetry,
  onTrackAppointment,
  onAppointmentCancelled,
  onBookNew,
}) {
  const [filter, setFilter] = useState("upcoming");
  const [query, setQuery] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const [detailTarget, setDetailTarget] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const filteredAppointments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return appointments.filter((apt) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "upcoming" && isUpcomingStatus(apt.status)) ||
        (filter === "past" && apt.status === "COMPLETED") ||
        (filter === "cancelled" && apt.status === "CANCELLED") ||
        (filter === "no_show" && apt.status === "NO_SHOW");
      const matchesSearch =
        !q ||
        String(apt.doctorName || "").toLowerCase().includes(q) ||
        String(apt.departmentName || "").toLowerCase().includes(q) ||
        String(apt.tokenDisplay || "").toLowerCase().includes(q) ||
        String(apt.appointmentCode || "").toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [appointments, filter, query]);

  const handleOpenDetails = async (apt) => {
    setDetailTarget(apt);
    setDetailLoading(true);
    setDetailError("");
    try {
      const fresh = await getAppointmentById(apt.id);
      setDetailTarget(fresh);
    } catch (err) {
      setDetailError(
        extractApiErrorMessage(err, "Unable to refresh appointment details.")
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || cancelSubmitting) return;
    setCancelSubmitting(true);
    setCancelError("");
    try {
      const updated = await cancelAppointment(cancelTarget.id);
      setCancelTarget(null);
      if (typeof onAppointmentCancelled === "function") {
        await onAppointmentCancelled(updated);
      }
    } catch (err) {
      setCancelError(
        extractApiErrorMessage(err, "Unable to cancel this appointment.")
      );
    } finally {
      setCancelSubmitting(false);
    }
  };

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

      <div className="mq-filter-toolbar">
        <div className="mq-chip-row" role="tablist" aria-label="Filter appointments">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={`mq-chip${filter === item.id ? " active" : ""}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <div className="mq-search-wrap" style={{ minWidth: 210 }}>
            <Search size={16} className="mq-search-icon" />
            <input
              type="text"
              className="mq-search-input"
              placeholder="Search doctor, token..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="mq-btn mq-btn-primary mq-btn-sm"
            onClick={onBookNew}
          >
            <CalendarPlus size={15} /> Book New
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading your appointments...</span>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <section className="mq-empty-state">
          <CalendarDays size={30} color="#4c8f83" />
          <h4>No appointments found</h4>
          <p>
            {filter === "upcoming"
              ? "You have no upcoming visits right now."
              : "No appointments match the selected filter."}
          </p>
          {filter === "upcoming" && (
            <button
              type="button"
              className="mq-btn mq-btn-primary mq-btn-sm"
              style={{ marginTop: 14 }}
              onClick={onBookNew}
            >
              Book an Appointment
            </button>
          )}
        </section>
      ) : (
        <div className="dash-placeholder-list" style={{ gap: 14 }}>
          {filteredAppointments.map((apt) => {
            const statusClass = getStatusClass(apt.status);
            const canCancel = isCancellableStatus(apt.status);

            return (
              <article key={apt.id} className="mq-apt-card">
                <div className="mq-apt-left">
                  <div className="mq-apt-token-badge">
                    <small>Token</small>
                    <strong>{apt.tokenDisplay}</strong>
                  </div>

                  <div className="mq-apt-info">
                    <h4>{apt.doctorName}</h4>
                    <p>
                      {apt.departmentName} · {apt.visitType} ·{" "}
                      {formatBookingSource(apt.bookingSource)}
                    </p>
                    <div className="mq-apt-meta">
                      <span>
                        <CalendarDays size={13} />{" "}
                        {formatAppointmentDate(apt.appointmentDate)}
                      </span>
                      <span>
                        <Clock3 size={13} />{" "}
                        {formatTimeLabel(apt.appointmentTime)}
                      </span>
                      <span>
                        <MapPin size={13} /> {apt.roomNumber || "Room TBD"}
                      </span>
                    </div>
                    {apt.reason && (
                      <div className="mq-apt-note">
                        <strong>Reason:</strong> {apt.reason}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mq-apt-right">
                  <span className={`mq-status-badge ${statusClass}`}>
                    {formatStatusLabel(apt.status)}
                  </span>

                  <div className="mq-apt-actions">
                    <button
                      type="button"
                      className="mq-btn mq-btn-secondary mq-btn-sm"
                      onClick={() => handleOpenDetails(apt)}
                    >
                      <Eye size={14} /> Details
                    </button>
                    {apt.status !== "CANCELLED" && (
                      <button
                        type="button"
                        className="mq-btn mq-btn-primary mq-btn-sm"
                        onClick={() => onTrackAppointment(apt.id)}
                      >
                        <Ticket size={14} /> Track Queue
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        className="mq-btn mq-btn-danger-outline mq-btn-sm"
                        onClick={() => {
                          setCancelError("");
                          setCancelTarget(apt);
                        }}
                      >
                        <XCircle size={14} /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Details Modal */}
      {detailTarget && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Appointment details"
        >
          <div className="mq-modal-card" style={{ maxWidth: 520 }}>
            <div className="mq-modal-head">
              <div>
                <h3>Appointment Details</h3>
                <p>
                  {detailTarget.appointmentCode} · Token{" "}
                  {detailTarget.tokenDisplay}
                </p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                onClick={() => setDetailTarget(null)}
              >
                <X size={16} />
              </button>
            </div>

            {detailLoading && (
              <div className="mq-inline-banner info">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Loader2 size={15} className="mq-spin" /> Refreshing latest
                  status...
                </span>
              </div>
            )}

            {detailError && (
              <div className="mq-inline-banner" role="alert">
                <span>{detailError}</span>
              </div>
            )}

            <div className="mq-summary-box">
              <div className="mq-summary-row">
                <span>Status</span>
                <strong>{formatStatusLabel(detailTarget.status)}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Doctor</span>
                <strong>{detailTarget.doctorName}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Department</span>
                <strong>{detailTarget.departmentName}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Room</span>
                <strong>{detailTarget.roomNumber || "Room TBD"}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Date &amp; Time</span>
                <strong>
                  {formatAppointmentDate(detailTarget.appointmentDate)} ·{" "}
                  {formatTimeLabel(detailTarget.appointmentTime)}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Session / Source</span>
                <strong>
                  {formatSessionType(detailTarget.sessionType)} ·{" "}
                  {formatBookingSource(detailTarget.bookingSource)}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Visit Type</span>
                <strong>{detailTarget.visitType || "—"}</strong>
              </div>
              {detailTarget.reason && (
                <div className="mq-summary-row">
                  <span>Reason</span>
                  <strong>{detailTarget.reason}</strong>
                </div>
              )}
              {detailTarget.checkedInAt && (
                <div className="mq-summary-row">
                  <span>Checked In</span>
                  <strong>{formatDateTimeLabel(detailTarget.checkedInAt)}</strong>
                </div>
              )}
              {detailTarget.calledAt && (
                <div className="mq-summary-row">
                  <span>Called At</span>
                  <strong>{formatDateTimeLabel(detailTarget.calledAt)}</strong>
                </div>
              )}
              {detailTarget.consultationStartedAt && (
                <div className="mq-summary-row">
                  <span>Started At</span>
                  <strong>
                    {formatDateTimeLabel(detailTarget.consultationStartedAt)}
                  </strong>
                </div>
              )}
              {detailTarget.consultationCompletedAt && (
                <div className="mq-summary-row">
                  <span>Completed At</span>
                  <strong>
                    {formatDateTimeLabel(detailTarget.consultationCompletedAt)}
                  </strong>
                </div>
              )}
              {typeof detailTarget.estimatedWaitMinutes === "number" && (
                <div className="mq-summary-row">
                  <span>Est. Wait at Booking</span>
                  <strong>{detailTarget.estimatedWaitMinutes} min</strong>
                </div>
              )}
            </div>

            <div className="mq-wizard-footer" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="mq-btn mq-btn-secondary"
                onClick={() => setDetailTarget(null)}
              >
                Close
              </button>
              {detailTarget.status !== "CANCELLED" && (
                <button
                  type="button"
                  className="mq-btn mq-btn-primary"
                  onClick={() => {
                    const id = detailTarget.id;
                    setDetailTarget(null);
                    onTrackAppointment(id);
                  }}
                >
                  <Ticket size={15} /> Track Queue
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Cancel appointment"
        >
          <div className="mq-modal-card" style={{ maxWidth: 440 }}>
            <div className="mq-modal-head">
              <div>
                <h3>Cancel Appointment?</h3>
                <p>
                  {cancelTarget.doctorName} ·{" "}
                  {formatAppointmentDate(cancelTarget.appointmentDate)} at{" "}
                  {formatTimeLabel(cancelTarget.appointmentTime)}
                </p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                disabled={cancelSubmitting}
                onClick={() => setCancelTarget(null)}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 13.5, color: "#627473", lineHeight: 1.6 }}>
              Cancelling will release token{" "}
              <strong style={{ color: "#173f46" }}>
                {cancelTarget.tokenDisplay}
              </strong>
              . This action updates your appointment status immediately.
            </p>
            {cancelError && (
              <div className="mq-inline-banner" role="alert">
                <span>{cancelError}</span>
              </div>
            )}
            <div className="mq-wizard-footer" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="mq-btn mq-btn-secondary"
                disabled={cancelSubmitting}
                onClick={() => setCancelTarget(null)}
              >
                Keep Appointment
              </button>
              <button
                type="button"
                className="mq-btn mq-btn-danger-outline"
                disabled={cancelSubmitting}
                onClick={handleConfirmCancel}
              >
                {cancelSubmitting ? (
                  <>
                    <Loader2 size={14} className="mq-spin" /> Cancelling...
                  </>
                ) : (
                  "Confirm Cancel"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AppointmentsList;
