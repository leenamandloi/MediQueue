import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  UserCheck,
} from "lucide-react";
import {
  formatDateTimeLabel,
  formatStatusLabel,
  formatTimeLabel,
  getStatusClass,
} from "../../utils/patientFormatters";

const ACTIVE_QUEUE_STATUSES = [
  "CHECKED_IN",
  "WAITING",
  "CALLED",
  "IN_CONSULTATION",
  "COMPLETED",
];
const WAITING_STATUSES = ["CHECKED_IN", "WAITING"];

const FILTERS = [
  { id: "all", label: "All" },
  { id: "scheduled", label: "Ready to Check In" },
  { id: "checked-in", label: "Checked In / Waiting" },
  { id: "active", label: "In Clinic" },
  { id: "done", label: "Completed / Other" },
];

function CheckInDesk({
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...appointments]
      .sort((a, b) =>
        String(a.appointmentTime || "").localeCompare(
          String(b.appointmentTime || "")
        )
      )
      .filter((apt) => {
        const matchesFilter =
          filter === "all" ||
          (filter === "scheduled" && apt.status === "SCHEDULED") ||
          (filter === "checked-in" && WAITING_STATUSES.includes(apt.status)) ||
          (filter === "active" &&
            (apt.status === "CALLED" || apt.status === "IN_CONSULTATION")) ||
          (filter === "done" &&
            (apt.status === "COMPLETED" ||
              apt.status === "NO_SHOW" ||
              apt.status === "CANCELLED"));

        const matchesSearch =
          !q ||
          String(apt.patientName || "").toLowerCase().includes(q) ||
          String(apt.tokenDisplay || "").toLowerCase().includes(q) ||
          String(apt.doctorName || "").toLowerCase().includes(q) ||
          String(apt.departmentName || "").toLowerCase().includes(q);

        return matchesFilter && matchesSearch;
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
        <div className="mq-chip-row" role="tablist" aria-label="Filter check-in list">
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
            aria-label="Check-in date"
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
              placeholder="Search patient, token or doctor..."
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
          <UserCheck size={30} color="#4c8f83" />
          <h4>No appointments match</h4>
          <p>Try another date, filter, or search query.</p>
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
                    <th>Status</th>
                    <th>Check-In</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((apt) => {
                    const alreadyCheckedIn =
                      ACTIVE_QUEUE_STATUSES.includes(apt.status) ||
                      Boolean(apt.checkedInAt);
                    const canCheckIn = apt.status === "SCHEDULED";

                    return (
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
                            <span>
                              {apt.departmentName} · {apt.roomNumber || "Room TBD"}
                            </span>
                          </div>
                        </td>
                        <td>{formatTimeLabel(apt.appointmentTime)}</td>
                        <td>
                          <span
                            className={`doc-status ${getStatusClass(apt.status)}`}
                          >
                            {formatStatusLabel(apt.status)}
                          </span>
                        </td>
                        <td>
                          {canCheckIn ? (
                            <button
                              type="button"
                              className="mq-btn mq-btn-primary mq-btn-sm"
                              disabled={Boolean(busyId)}
                              onClick={() => onRequestCheckIn(apt)}
                            >
                              {busyId === apt.id ? (
                                <Loader2 size={14} className="mq-spin" />
                              ) : (
                                <UserCheck size={14} />
                              )}{" "}
                              Check In
                            </button>
                          ) : alreadyCheckedIn ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                fontSize: 12,
                                fontWeight: 600,
                                color: "#2f6c5f",
                              }}
                            >
                              <CheckCircle2 size={14} />
                              {apt.checkedInAt
                                ? formatDateTimeLabel(apt.checkedInAt)
                                : "Checked In"}
                            </span>
                          ) : (
                            <span style={{ fontSize: 12, color: "#82918e" }}>
                              —
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </article>

          <div className="doc-queue-mobile">
            {filtered.map((apt) => {
              const canCheckIn = apt.status === "SCHEDULED";
              return (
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
                      <Clock3 size={13} /> {formatTimeLabel(apt.appointmentTime)}
                    </span>
                    <span>
                      <MapPin size={13} /> {apt.roomNumber || "Room TBD"}
                    </span>
                  </div>

                  {canCheckIn ? (
                    <button
                      type="button"
                      className="mq-btn mq-btn-primary mq-btn-sm"
                      disabled={Boolean(busyId)}
                      onClick={() => onRequestCheckIn(apt)}
                    >
                      <UserCheck size={14} /> Check In Patient
                    </button>
                  ) : apt.checkedInAt ? (
                    <span
                      style={{
                        fontSize: 12,
                        color: "#2f6c5f",
                        fontWeight: 600,
                      }}
                    >
                      Checked in: {formatDateTimeLabel(apt.checkedInAt)}
                    </span>
                  ) : null}
                </article>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

export default CheckInDesk;
