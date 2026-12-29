import { Info, Loader2 } from "lucide-react";
import {
  formatAvailabilityStatus,
  formatTimeLabel,
} from "../../utils/patientFormatters";

function AvailabilitySettings({
  doctorName,
  doctorProfile,
  availability,
  isLoading,
}) {
  const weeklySchedule = Array.isArray(availability?.weeklySchedule)
    ? availability.weeklySchedule
    : [];

  return (
    <section className="dash-panels-grid">
      <article className="dash-panel">
        <div className="dash-panel-header">
          <h3>Doctor Profile &amp; Availability</h3>
          <span className="dash-panel-badge">Schedule</span>
        </div>

        {isLoading ? (
          <div className="mq-loading-panel" style={{ border: "none" }}>
            <Loader2 size={18} className="mq-spin" />
            <span>Loading availability settings...</span>
          </div>
        ) : (
          <div className="mq-summary-box">
            <div className="mq-summary-row">
              <span>Doctor</span>
              <strong>{doctorProfile?.fullName || doctorName}</strong>
            </div>
            <div className="mq-summary-row">
              <span>Department</span>
              <strong>{doctorProfile?.departmentName || "—"}</strong>
            </div>
            <div className="mq-summary-row">
              <span>Specialization</span>
              <strong>{doctorProfile?.specialization || "—"}</strong>
            </div>
            <div className="mq-summary-row">
              <span>Room</span>
              <strong>{doctorProfile?.roomNumber || "—"}</strong>
            </div>
            <div className="mq-summary-row">
              <span>Clinic Status</span>
              <strong>
                {formatAvailabilityStatus(
                  availability?.availabilityStatus ||
                    doctorProfile?.availabilityStatus
                )}
              </strong>
            </div>
            <div className="mq-summary-row">
              <span>Accepting New Bookings</span>
              <strong>
                {(availability?.acceptingAppointments ??
                  doctorProfile?.acceptingAppointments) !== false
                  ? "Yes"
                  : "Paused"}
              </strong>
            </div>
            <div className="mq-summary-row">
              <span>Avg. Consultation Duration</span>
              <strong>
                {availability?.averageConsultationMinutes ||
                  doctorProfile?.averageConsultationMinutes ||
                  "—"}{" "}
                min/visit
              </strong>
            </div>
          </div>
        )}

        <div className="dash-notice" style={{ marginTop: 16 }}>
          <Info size={16} />
          <span>
            Availability and profile updates are currently managed by the
            Hospital Admin API. Self-service doctor availability editing is not
            yet exposed by the backend.
          </span>
        </div>
      </article>

      <article className="dash-panel">
        <div className="dash-panel-header">
          <h3>Weekly Working Hours</h3>
          <span className="dash-panel-badge">
            {weeklySchedule.length} day{weeklySchedule.length === 1 ? "" : "s"}
          </span>
        </div>

        {isLoading ? (
          <div className="mq-loading-panel" style={{ border: "none" }}>
            <Loader2 size={18} className="mq-spin" />
            <span>Loading weekly schedule...</span>
          </div>
        ) : weeklySchedule.length === 0 ? (
          <div className="mq-empty-state">
            <h4>No weekly hours configured</h4>
            <p>Ask an administrator to configure your weekly clinic schedule.</p>
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Morning</th>
                  <th>Afternoon</th>
                  <th>Working</th>
                </tr>
              </thead>
              <tbody>
                {weeklySchedule.map((slot) => (
                  <tr key={slot.id || slot.dayOfWeek}>
                    <td>
                      <strong>{slot.dayOfWeek}</strong>
                    </td>
                    <td>
                      {slot.morningStart && slot.morningEnd
                        ? `${formatTimeLabel(slot.morningStart)} – ${formatTimeLabel(slot.morningEnd)}`
                        : "—"}
                    </td>
                    <td>
                      {slot.afternoonStart && slot.afternoonEnd
                        ? `${formatTimeLabel(slot.afternoonStart)} – ${formatTimeLabel(slot.afternoonEnd)}`
                        : "—"}
                    </td>
                    <td>{slot.workingDay !== false ? "Yes" : "Off"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  );
}

export default AvailabilitySettings;
