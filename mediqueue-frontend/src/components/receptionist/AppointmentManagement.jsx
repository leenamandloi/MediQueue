import { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Eye,
  Info,
  Loader2,
  RefreshCw,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import {
  formatAppointmentDate,
  formatBookingSource,
  formatDateTimeLabel,
  formatSessionType,
  formatStatusLabel,
  formatTimeLabel,
  getStatusClass,
} from "../../utils/patientFormatters";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "upcoming", label: "Scheduled / Waiting" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled / No Show" },
];

function AppointmentManagement({
  appointments,
  selectedDate,
  onDateChange,
  isLoading,
  isRefreshing,
  error,
  busyId,
  onRefresh,
  onRequestCheckIn,
}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [detailsApt, setDetailsApt] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return appointments.filter((apt) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "upcoming" &&
          (apt.status === "SCHEDULED" ||
            apt.status === "CHECKED_IN" ||
            apt.status === "WAITING")) ||
        (filter === "active" &&
          (apt.status === "CALLED" || apt.status === "IN_CONSULTATION")) ||
        (filter === "completed" && apt.status === "COMPLETED") ||
        (filter === "cancelled" &&
          (apt.status === "CANCELLED" || apt.status === "NO_SHOW"));

      const matchesQuery =
        !q ||
        String(apt.patientName || "").toLowerCase().includes(q) ||
        String(apt.patientCode || "").toLowerCase().includes(q) ||
        String(apt.doctorName || "").toLowerCase().includes(q) ||
        String(apt.tokenDisplay || "").toLowerCase().includes(q) ||
        String(apt.departmentName || "").toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [appointments, filter, query]);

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
            onClick={onRefresh}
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

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="date"
            aria-label="Appointment date"
            className="mq-input"
            style={{ width: "auto", minHeight: 38, padding: "6px 10px" }}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) onDateChange(e.target.value);
            }}
          />
          <button
            type="button"
            className="mq-btn mq-btn-secondary mq-btn-sm"
            disabled={isLoading || isRefreshing}
            onClick={onRefresh}
          >
            <RefreshCw
              size={14}
              className={isLoading || isRefreshing ? "mq-spin" : ""}
            />
          </button>
          <div className="mq-search-wrap" style={{ minWidth: 210 }}>
            <Search size={16} className="mq-search-icon" />
            <input
              type="text"
              className="mq-search-input"
              placeholder="Search patient, token, doctor..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading appointments...</span>
        </div>
      ) : filtered.length === 0 ? (
        <section className="mq-empty-state">
          <CalendarDays size={30} color="#4c8f83" />
          <h4>No appointments found</h4>
          <p>Change your date, filter, or search term.</p>
        </section>
      ) : (
        <>
          <article className="dash-panel doc-queue-desktop">
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Patient</th>
                    <th>Doctor / Dept</th>
                    <th>Time</th>
                    <th>Source</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((apt) => (
                    <tr key={apt.id}>
                      <td>
                        <strong>{apt.tokenDisplay}</strong>
                      </td>
                      <td>
                        <div className="doc-patient-cell">
                          <strong>{apt.patientName}</strong>
                          <span>{apt.patientCode}</span>
                        </div>
                      </td>
                      <td>
                        <div className="doc-patient-cell">
                          <strong>{apt.doctorName}</strong>
                          <span>{apt.departmentName}</span>
                        </div>
                      </td>
                      <td>{formatTimeLabel(apt.appointmentTime)}</td>
                      <td>{formatBookingSource(apt.bookingSource)}</td>
                      <td>
                        <span
                          className={`doc-status ${getStatusClass(apt.status)}`}
                        >
                          {formatStatusLabel(apt.status)}
                        </span>
                      </td>
                      <td>
                        <div className="doc-row-actions">
                          <button
                            type="button"
                            className="mq-btn mq-btn-secondary mq-btn-sm"
                            onClick={() => setDetailsApt(apt)}
                          >
                            <Eye size={13} /> Details
                          </button>
                          {apt.status === "SCHEDULED" && (
                            <button
                              type="button"
                              className="mq-btn mq-btn-primary mq-btn-sm"
                              disabled={Boolean(busyId)}
                              onClick={() => onRequestCheckIn(apt)}
                            >
                              {busyId === apt.id ? (
                                <Loader2 size={13} className="mq-spin" />
                              ) : (
                                <UserCheck size={13} />
                              )}{" "}
                              Check In
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <div className="doc-queue-mobile">
            {filtered.map((apt) => (
              <article key={apt.id} className="doc-queue-card">
                <div className="doc-queue-card-top">
                  <div className="doc-patient-cell">
                    <strong>
                      {apt.tokenDisplay} · {apt.patientName}
                    </strong>
                    <span>
                      {apt.doctorName} ({apt.departmentName})
                    </span>
                  </div>
                  <span className={`doc-status ${getStatusClass(apt.status)}`}>
                    {formatStatusLabel(apt.status)}
                  </span>
                </div>
                <div className="doc-queue-card-meta">
                  <span>
                    {formatAppointmentDate(apt.appointmentDate)} at{" "}
                    {formatTimeLabel(apt.appointmentTime)}
                  </span>
                  <span>{formatBookingSource(apt.bookingSource)}</span>
                </div>
                <div className="doc-row-actions">
                  <button
                    type="button"
                    className="mq-btn mq-btn-secondary mq-btn-sm"
                    onClick={() => setDetailsApt(apt)}
                  >
                    <Eye size={13} /> Details
                  </button>
                  {apt.status === "SCHEDULED" && (
                    <button
                      type="button"
                      className="mq-btn mq-btn-primary mq-btn-sm"
                      disabled={Boolean(busyId)}
                      onClick={() => onRequestCheckIn(apt)}
                    >
                      <UserCheck size={13} /> Check In
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <div className="dash-notice">
        <Info size={16} />
        <span>
          Check in arriving patients from this list to add them to their
          doctor&apos;s active queue. Contact an administrator for rescheduling
          or cancellations.
        </span>
      </div>

      {/* Details Modal */}
      {detailsApt && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Appointment details"
        >
          <div className="mq-modal-card" style={{ maxWidth: 480 }}>
            <div className="mq-modal-head">
              <div>
                <h3>Appointment Details</h3>
                <p>
                  {detailsApt.appointmentCode} · Token {detailsApt.tokenDisplay}
                </p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                onClick={() => setDetailsApt(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="mq-summary-box">
              <div className="mq-summary-row">
                <span>Patient</span>
                <strong>
                  {detailsApt.patientName} ({detailsApt.patientCode})
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Doctor</span>
                <strong>{detailsApt.doctorName}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Department</span>
                <strong>
                  {detailsApt.departmentName} ·{" "}
                  {detailsApt.roomNumber || "Room TBD"}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Date &amp; Time</span>
                <strong>
                  {formatAppointmentDate(detailsApt.appointmentDate)} ·{" "}
                  {formatTimeLabel(detailsApt.appointmentTime)}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Session / Source</span>
                <strong>
                  {formatSessionType(detailsApt.sessionType)} ·{" "}
                  {formatBookingSource(detailsApt.bookingSource)}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Visit Type</span>
                <strong>{detailsApt.visitType || "—"}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Status</span>
                <strong>{formatStatusLabel(detailsApt.status)}</strong>
              </div>
              {detailsApt.checkedInAt && (
                <div className="mq-summary-row">
                  <span>Checked In</span>
                  <strong>{formatDateTimeLabel(detailsApt.checkedInAt)}</strong>
                </div>
              )}
              {detailsApt.reason && (
                <div className="mq-summary-row">
                  <span>Reason</span>
                  <strong>{detailsApt.reason}</strong>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AppointmentManagement;
