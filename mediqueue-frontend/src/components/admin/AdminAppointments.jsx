import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Eye,
  Info,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import {
  getAdminAppointmentById,
  getAdminAppointments,
} from "../../services/adminService";
import {
  formatAppointmentDate,
  formatBookingSource,
  formatDateTimeLabel,
  formatSessionType,
  formatStatusLabel,
  formatTimeLabel,
  getStatusClass,
} from "../../utils/patientFormatters";

const STATUS_OPTIONS = [
  "",
  "SCHEDULED",
  "CHECKED_IN",
  "WAITING",
  "CALLED",
  "IN_CONSULTATION",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

const SOURCE_OPTIONS = ["", "PATIENT_PORTAL", "WALK_IN", "RECEPTIONIST"];

function AdminAppointments({ departments, doctors }) {
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [page, setPage] = useState(0);
  const [reloadTick, setReloadTick] = useState(0);

  const [pagedData, setPagedData] = useState({
    content: [],
    totalElements: 0,
    totalPages: 0,
    page: 0,
    last: true,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [detailApt, setDetailApt] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await getAdminAppointments({
          date: dateFilter || undefined,
          status: statusFilter || undefined,
          departmentId: departmentFilter || undefined,
          doctorId: doctorFilter || undefined,
          bookingSource: sourceFilter || undefined,
          page,
          size: 15,
        });
        if (!active) return;
        setPagedData(res);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(
          extractApiErrorMessage(err, "Unable to load appointments.")
        );
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [
    dateFilter,
    statusFilter,
    departmentFilter,
    doctorFilter,
    sourceFilter,
    page,
    reloadTick,
  ]);

  const handleViewDetails = async (apt) => {
    setDetailApt(apt);
    try {
      const fresh = await getAdminAppointmentById(apt.id);
      setDetailApt(fresh);
    } catch {
      // Keep row snapshot if refresh fails
    }
  };

  const rows = Array.isArray(pagedData?.content) ? pagedData.content : [];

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
            onClick={() => {
              setIsLoading(true);
              setReloadTick((t) => t + 1);
            }}
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      <article className="dash-panel">
        <div className="dash-panel-header" style={{ marginBottom: 12 }}>
          <div>
            <h3>Hospital-Wide Appointments</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              {pagedData.totalElements ?? 0} total matching appointments
              (read-only admin oversight).
            </p>
          </div>
          <button
            type="button"
            className="mq-btn mq-btn-secondary mq-btn-sm"
            onClick={() => {
              setIsLoading(true);
              setReloadTick((t) => t + 1);
            }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        <div className="mq-form-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
          <input
            type="date"
            aria-label="Filter by date"
            className="mq-input"
            value={dateFilter}
            onChange={(e) => {
              setIsLoading(true);
              setDateFilter(e.target.value);
              setPage(0);
            }}
          />
          <select
            className="mq-select"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setIsLoading(true);
              setStatusFilter(e.target.value);
              setPage(0);
            }}
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st || "ALL"} value={st}>
                {st ? formatStatusLabel(st) : "All Statuses"}
              </option>
            ))}
          </select>
          <select
            className="mq-select"
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => {
              setIsLoading(true);
              setDepartmentFilter(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            className="mq-select"
            aria-label="Filter by doctor"
            value={doctorFilter}
            onChange={(e) => {
              setIsLoading(true);
              setDoctorFilter(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All Doctors</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fullName}
              </option>
            ))}
          </select>
          <select
            className="mq-select"
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) => {
              setIsLoading(true);
              setSourceFilter(e.target.value);
              setPage(0);
            }}
          >
            {SOURCE_OPTIONS.map((s) => (
              <option key={s || "ALL"} value={s}>
                {s ? formatBookingSource(s) : "All Sources"}
              </option>
            ))}
          </select>
        </div>
      </article>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading appointments...</span>
        </div>
      ) : rows.length === 0 ? (
        <section className="mq-empty-state">
          <CalendarDays size={30} color="#4c8f83" />
          <h4>No appointments found</h4>
          <p>Try clearing filters to view all appointments.</p>
        </section>
      ) : (
        <article className="dash-panel">
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Token / Code</th>
                  <th>Patient</th>
                  <th>Doctor / Dept</th>
                  <th>Date &amp; Time</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((apt) => (
                  <tr key={apt.id}>
                    <td>
                      <div className="doc-patient-cell">
                        <strong>{apt.tokenDisplay}</strong>
                        <span>{apt.appointmentCode}</span>
                      </div>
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
                    <td>
                      {formatAppointmentDate(apt.appointmentDate)} ·{" "}
                      {formatTimeLabel(apt.appointmentTime)}
                    </td>
                    <td>{formatBookingSource(apt.bookingSource)}</td>
                    <td>
                      <span className={`doc-status ${getStatusClass(apt.status)}`}>
                        {formatStatusLabel(apt.status)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="mq-btn mq-btn-secondary mq-btn-sm"
                        onClick={() => handleViewDetails(apt)}
                      >
                        <Eye size={13} /> Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagedData.totalPages > 1 && (
            <div className="mq-wizard-footer" style={{ marginTop: 14 }}>
              <span style={{ fontSize: 12.5, color: "#627473" }}>
                Page {pagedData.page + 1} of {pagedData.totalPages} (
                {pagedData.totalElements} records)
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="mq-btn mq-btn-secondary mq-btn-sm"
                  disabled={page <= 0}
                  onClick={() => {
                    setIsLoading(true);
                    setPage((p) => Math.max(0, p - 1));
                  }}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="mq-btn mq-btn-secondary mq-btn-sm"
                  disabled={pagedData.last}
                  onClick={() => {
                    setIsLoading(true);
                    setPage((p) => p + 1);
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </article>
      )}

      <div className="dash-notice">
        <Info size={16} />
        <span>
          Admin appointment monitoring is read-only to protect queue workflow
          integrity.
        </span>
      </div>

      {detailApt && (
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
                  {detailApt.appointmentCode} · Token {detailApt.tokenDisplay}
                </p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                onClick={() => setDetailApt(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="mq-summary-box">
              <div className="mq-summary-row">
                <span>Patient</span>
                <strong>
                  {detailApt.patientName} ({detailApt.patientCode})
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Doctor</span>
                <strong>{detailApt.doctorName}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Department</span>
                <strong>
                  {detailApt.departmentName} ·{" "}
                  {detailApt.roomNumber || "Room TBD"}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Date &amp; Time</span>
                <strong>
                  {formatAppointmentDate(detailApt.appointmentDate)} ·{" "}
                  {formatTimeLabel(detailApt.appointmentTime)}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Session / Source</span>
                <strong>
                  {formatSessionType(detailApt.sessionType)} ·{" "}
                  {formatBookingSource(detailApt.bookingSource)}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Status</span>
                <strong>{formatStatusLabel(detailApt.status)}</strong>
              </div>
              {detailApt.checkedInAt && (
                <div className="mq-summary-row">
                  <span>Checked In</span>
                  <strong>{formatDateTimeLabel(detailApt.checkedInAt)}</strong>
                </div>
              )}
              {detailApt.reason && (
                <div className="mq-summary-row">
                  <span>Reason</span>
                  <strong>{detailApt.reason}</strong>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AdminAppointments;
