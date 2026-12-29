import { useMemo, useState } from "react";
import { Loader2, MapPin, Search, Ticket, UserPlus } from "lucide-react";
import {
  formatAppointmentDate,
  formatBookingSource,
  formatStatusLabel,
  formatTimeLabel,
  getStatusClass,
} from "../../utils/patientFormatters";

function TokenManagement({
  departments,
  appointments,
  selectedDate,
  onDateChange,
  isLoading,
  onGoToWalkIn,
}) {
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [search, setSearch] = useState("");

  const tokens = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments
      .filter(
        (apt) =>
          departmentFilter === "all" ||
          String(apt.departmentId) === String(departmentFilter)
      )
      .filter(
        (apt) =>
          !q ||
          String(apt.tokenDisplay || "").toLowerCase().includes(q) ||
          String(apt.patientName || "").toLowerCase().includes(q) ||
          String(apt.doctorName || "").toLowerCase().includes(q)
      )
      .sort((a, b) =>
        String(a.tokenDisplay || "").localeCompare(String(b.tokenDisplay || ""))
      );
  }, [appointments, departmentFilter, search]);

  return (
    <>
      <article className="dash-panel">
        <div className="dash-panel-header" style={{ marginBottom: 12 }}>
          <div>
            <h3>Token Management &amp; Prefix Control</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              Tokens are allocated atomically per doctor and date on the backend.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input
              type="date"
              aria-label="Token date"
              className="mq-input"
              style={{ width: "auto", minHeight: 38, padding: "6px 10px" }}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) onDateChange(e.target.value);
              }}
            />
            <button
              type="button"
              className="mq-btn mq-btn-primary mq-btn-sm"
              onClick={onGoToWalkIn}
            >
              <UserPlus size={14} /> Issue Walk-in Token
            </button>
          </div>
        </div>

        <div className="mq-filter-toolbar">
          <div className="mq-chip-row">
            <button
              type="button"
              className={`mq-chip${departmentFilter === "all" ? " active" : ""}`}
              onClick={() => setDepartmentFilter("all")}
            >
              All Departments
            </button>
            {departments.map((dept) => (
              <button
                key={dept.id}
                type="button"
                className={`mq-chip${
                  String(departmentFilter) === String(dept.id) ? " active" : ""
                }`}
                onClick={() => setDepartmentFilter(dept.id)}
              >
                {dept.name} ({dept.code})
              </button>
            ))}
          </div>

          <div className="mq-search-wrap" style={{ minWidth: 210 }}>
            <Search size={16} className="mq-search-icon" />
            <input
              type="text"
              className="mq-search-input"
              placeholder="Search token, patient..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </article>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading issued tokens...</span>
        </div>
      ) : tokens.length === 0 ? (
        <section className="mq-empty-state">
          <Ticket size={30} color="#4c8f83" />
          <h4>No tokens found</h4>
          <p>Switch dates or department filters, or issue a new walk-in token.</p>
        </section>
      ) : (
        <section className="rec-token-grid">
          {tokens.map((apt) => (
            <article key={apt.id} className="rec-token-card">
              <div className="rec-token-card-top">
                <div>
                  <span className="mq-token-label">
                    {apt.departmentName} · {formatBookingSource(apt.bookingSource)}
                  </span>
                  <div className="rec-token-big">{apt.tokenDisplay}</div>
                </div>
                <span className={`doc-status ${getStatusClass(apt.status)}`}>
                  {formatStatusLabel(apt.status)}
                </span>
              </div>

              <div style={{ fontSize: 13 }}>
                <strong style={{ color: "#173f46" }}>
                  {apt.patientName} ({apt.patientCode})
                </strong>
                <p style={{ fontSize: 12, color: "#627473", marginTop: 2 }}>
                  {apt.doctorName}
                </p>
                <p
                  style={{
                    fontSize: 12,
                    color: "#627473",
                    marginTop: 4,
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <MapPin size={12} /> {apt.roomNumber || "Room TBD"} ·{" "}
                  {formatAppointmentDate(apt.appointmentDate)}{" "}
                  {formatTimeLabel(apt.appointmentTime)}
                </p>
              </div>
            </article>
          ))}
        </section>
      )}
    </>
  );
}

export default TokenManagement;
