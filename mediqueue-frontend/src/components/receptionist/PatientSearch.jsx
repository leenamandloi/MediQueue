import { useMemo, useState } from "react";
import {
  CalendarDays,
  Loader2,
  Search,
  Ticket,
  UserPlus,
  Users,
} from "lucide-react";
import {
  formatAppointmentDate,
  formatStatusLabel,
  formatTimeLabel,
  getStatusClass,
} from "../../utils/patientFormatters";

function PatientSearch({
  appointments,
  selectedDate,
  isLoading,
  onRegisterWalkIn,
  onGoToCheckIn,
}) {
  const [query, setQuery] = useState("");

  // Derive unique patient records from the backend appointments returned for selectedDate.
  const directory = useMemo(() => {
    const map = new Map();
    appointments.forEach((apt) => {
      const key = apt.patientId || apt.patientCode;
      if (!key) return;
      if (!map.has(key)) {
        map.set(key, {
          patientId: apt.patientId,
          patientCode: apt.patientCode,
          patientName: apt.patientName,
          appointments: [],
        });
      }
      map.get(key).appointments.push(apt);
    });
    return Array.from(map.values());
  }, [appointments]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return directory;
    return directory.filter((entry) => {
      const matchesName = String(entry.patientName || "")
        .toLowerCase()
        .includes(q);
      const matchesCode = String(entry.patientCode || "")
        .toLowerCase()
        .includes(q);
      const matchesToken = entry.appointments.some(
        (apt) =>
          String(apt.tokenDisplay || "").toLowerCase().includes(q) ||
          String(apt.appointmentCode || "").toLowerCase().includes(q)
      );
      return matchesName || matchesCode || matchesToken;
    });
  }, [directory, query]);

  return (
    <>
      <article className="dash-panel">
        <div className="dash-panel-header">
          <div>
            <h3>Patient Directory Search</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              Search patients from <strong>{selectedDate}</strong> appointments
              by name, patient code (<code>PAT-...</code>), or token number.
            </p>
          </div>
          <button
            type="button"
            className="mq-btn mq-btn-primary mq-btn-sm"
            onClick={onRegisterWalkIn}
          >
            <UserPlus size={15} /> Register Walk-in
          </button>
        </div>

        <div className="mq-search-wrap" style={{ maxWidth: "100%" }}>
          <Search size={17} className="mq-search-icon" />
          <input
            type="text"
            className="mq-search-input"
            style={{ height: 44 }}
            placeholder="Try: Aarav, LEENA, PAT-1001, or G-002..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search patients"
          />
        </div>
      </article>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading patient records...</span>
        </div>
      ) : results.length === 0 ? (
        <section className="mq-empty-state">
          <Users size={30} color="#4c8f83" />
          <h4>No matching patients</h4>
          <p>
            {query
              ? `No records on ${selectedDate} match "${query}".`
              : `No appointments found on ${selectedDate}.`}
          </p>
        </section>
      ) : (
        <section className="rec-patient-grid">
          {results.map((entry) => {
            const latestApt = entry.appointments[0] || null;
            return (
              <article key={entry.patientCode} className="rec-patient-card">
                <div className="rec-patient-head">
                  <div>
                    <h4
                      style={{
                        fontSize: 15.5,
                        fontWeight: 800,
                        color: "#173f46",
                      }}
                    >
                      {entry.patientName}
                    </h4>
                    <div className="rec-patient-meta" style={{ marginTop: 4 }}>
                      <span>
                        {entry.appointments.length} appointment
                        {entry.appointments.length === 1 ? "" : "s"} on{" "}
                        {formatAppointmentDate(selectedDate)}
                      </span>
                    </div>
                  </div>
                  <span className="rec-patient-id">{entry.patientCode}</span>
                </div>

                {latestApt && (
                  <div className="dash-list-item">
                    <div>
                      <strong>
                        <Ticket
                          size={12}
                          style={{
                            display: "inline",
                            verticalAlign: "-2px",
                            marginRight: 4,
                          }}
                        />
                        {latestApt.tokenDisplay} · {latestApt.doctorName}
                      </strong>
                      <span>
                        <CalendarDays
                          size={11}
                          style={{
                            display: "inline",
                            verticalAlign: "-1px",
                            marginRight: 3,
                          }}
                        />
                        {formatAppointmentDate(latestApt.appointmentDate)} at{" "}
                        {formatTimeLabel(latestApt.appointmentTime)} ·{" "}
                        {latestApt.departmentName}
                      </span>
                    </div>
                    <span
                      className={`doc-status ${getStatusClass(latestApt.status)}`}
                    >
                      {formatStatusLabel(latestApt.status)}
                    </span>
                  </div>
                )}

                {latestApt?.status === "SCHEDULED" && (
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="auth-text-btn"
                      onClick={onGoToCheckIn}
                    >
                      Go to Check-In →
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}

export default PatientSearch;
