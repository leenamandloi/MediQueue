import { useMemo } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Info,
  Loader2,
  Settings2,
} from "lucide-react";
import {
  formatAppointmentDate,
  formatAvailabilityStatus,
  formatStatusLabel,
  formatTimeLabel,
  getDayOfWeekCode,
  getStatusClass,
  getUpcomingDateOptions,
} from "../../utils/patientFormatters";

function DoctorSchedule({
  selectedDate,
  onDateChange,
  queue,
  queueLoading,
  availability,
  onOpenAvailability,
}) {
  const dateOptions = useMemo(() => getUpcomingDateOptions(7), []);
  const selectedDayCode = getDayOfWeekCode(selectedDate);

  const daySchedule = useMemo(() => {
    if (!Array.isArray(availability?.weeklySchedule)) return null;
    return (
      availability.weeklySchedule.find(
        (slot) => slot.dayOfWeek === selectedDayCode
      ) || null
    );
  }, [availability, selectedDayCode]);

  const activeBookings = queue.filter(
    (apt) => apt.status !== "CANCELLED" && apt.status !== "NO_SHOW"
  );
  const completedCount = queue.filter((apt) => apt.status === "COMPLETED").length;

  return (
    <>
      <article className="dash-panel">
        <div className="dash-panel-header">
          <div>
            <h3>Daily Schedule &amp; Bookings</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              Status:{" "}
              <strong style={{ color: "#173f46" }}>
                {formatAvailabilityStatus(availability?.availabilityStatus)}
              </strong>{" "}
              ·{" "}
              {availability?.averageConsultationMinutes
                ? `${availability.averageConsultationMinutes} min/visit`
                : "Duration TBD"}{" "}
              ·{" "}
              {availability?.acceptingAppointments !== false
                ? "Accepting bookings"
                : "New bookings paused"}
            </p>
          </div>
          <button
            type="button"
            className="mq-btn mq-btn-mint mq-btn-sm"
            onClick={onOpenAvailability}
          >
            <Settings2 size={14} /> View Availability
          </button>
        </div>

        <div className="mq-date-strip doc-date-strip-7">
          {dateOptions.map((opt) => (
            <button
              key={opt.iso}
              type="button"
              className={`mq-date-btn${
                selectedDate === opt.iso ? " selected" : ""
              }`}
              onClick={() => onDateChange(opt.iso)}
            >
              <small>{opt.shortLabel}</small>
              <strong>{opt.dayNumber}</strong>
              <span>{opt.month}</span>
            </button>
          ))}
        </div>
      </article>

      <section className="dash-stats-grid" aria-label="Selected day summary">
        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Morning Hours</span>
            <span className="dash-stat-icon">
              <Clock3 size={18} />
            </span>
          </div>
          <div className="dash-stat-value" style={{ fontSize: 18 }}>
            {daySchedule?.morningStart && daySchedule?.morningEnd
              ? `${formatTimeLabel(daySchedule.morningStart)} – ${formatTimeLabel(daySchedule.morningEnd)}`
              : "Not scheduled"}
          </div>
          <span className="dash-stat-note">{selectedDayCode}</span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Afternoon Hours</span>
            <span className="dash-stat-icon sage">
              <Clock3 size={18} />
            </span>
          </div>
          <div className="dash-stat-value" style={{ fontSize: 18 }}>
            {daySchedule?.afternoonStart && daySchedule?.afternoonEnd
              ? `${formatTimeLabel(daySchedule.afternoonStart)} – ${formatTimeLabel(daySchedule.afternoonEnd)}`
              : "Not scheduled"}
          </div>
          <span className="dash-stat-note">{selectedDayCode}</span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Active Bookings</span>
            <span className="dash-stat-icon">
              <CalendarDays size={18} />
            </span>
          </div>
          <div className="dash-stat-value">{activeBookings.length}</div>
          <span className="dash-stat-note">
            {formatAppointmentDate(selectedDate)}
          </span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Completed</span>
            <span className="dash-stat-icon amber">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="dash-stat-value">{completedCount}</div>
          <span className="dash-stat-note">Live backend records</span>
        </article>
      </section>

      <article className="dash-panel">
        <div className="dash-panel-header">
          <h3>Booked Appointments · {formatAppointmentDate(selectedDate)}</h3>
          <span className="dash-panel-badge">{queue.length} total</span>
        </div>

        {queueLoading ? (
          <div className="mq-loading-panel" style={{ border: "none" }}>
            <Loader2 size={18} className="mq-spin" />
            <span>Loading schedule...</span>
          </div>
        ) : queue.length === 0 ? (
          <div className="mq-empty-state">
            <CalendarDays size={28} color="#4c8f83" />
            <h4>No appointments booked on {selectedDate}</h4>
            <p>Pick another day from the date strip above.</p>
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

        <div className="dash-notice" style={{ marginTop: 16 }}>
          <Info size={16} />
          <span>
            To adjust your weekly clinic hours or blocked days, contact your
            hospital administrator.
          </span>
        </div>
      </article>
    </>
  );
}

export default DoctorSchedule;
