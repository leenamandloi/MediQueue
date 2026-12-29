import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import { getQueueMonitor } from "../../services/adminService";
import { toLocalIsoDate } from "../../utils/patientFormatters";

function getQueueStatusLabel(item) {
  if (item.queuePaused) return "Paused";
  if (
    item.currentServingToken ||
    item.waitingCount > 0 ||
    item.calledCount > 0 ||
    item.inConsultationCount > 0
  ) {
    return item.waitingCount >= 4 ? "Busy" : "Active";
  }
  return "Idle";
}

function HospitalQueueMonitor() {
  const [selectedDate, setSelectedDate] = useState(() =>
    toLocalIsoDate(new Date())
  );
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [reloadTick, setReloadTick] = useState(0);
  const [data, setData] = useState({ departments: [], doctors: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await getQueueMonitor(selectedDate);
        if (!active) return;
        setData({
          departments: Array.isArray(res?.departments) ? res.departments : [],
          doctors: Array.isArray(res?.doctors) ? res.doctors : [],
        });
        setError("");
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err, "Unable to load queue monitor."));
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    const timer = window.setInterval(load, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [selectedDate, reloadTick]);

  const visibleDepartments = useMemo(
    () =>
      data.departments.filter(
        (d) =>
          departmentFilter === "all" ||
          String(d.departmentId) === String(departmentFilter)
      ),
    [data.departments, departmentFilter]
  );

  const visibleDoctors = useMemo(
    () =>
      data.doctors.filter(
        (d) =>
          departmentFilter === "all" ||
          String(d.departmentId) === String(departmentFilter)
      ),
    [data.doctors, departmentFilter]
  );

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
            <h3>Hospital Queue Monitor</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              Read-only department &amp; doctor queue oversight for{" "}
              <strong>{selectedDate}</strong> (auto-refreshes every 15s).
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input
              type="date"
              aria-label="Queue monitor date"
              className="mq-input"
              style={{ width: "auto", minHeight: 38, padding: "6px 10px" }}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) {
                  setIsLoading(true);
                  setSelectedDate(e.target.value);
                }
              }}
            />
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
        </div>

        <div className="mq-chip-row">
          <button
            type="button"
            className={`mq-chip${departmentFilter === "all" ? " active" : ""}`}
            onClick={() => setDepartmentFilter("all")}
          >
            All Departments
          </button>
          {data.departments.map((d) => (
            <button
              key={d.departmentId}
              type="button"
              className={`mq-chip${
                String(departmentFilter) === String(d.departmentId)
                  ? " active"
                  : ""
              }`}
              onClick={() => setDepartmentFilter(d.departmentId)}
            >
              {d.departmentName}
            </button>
          ))}
        </div>
      </article>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading live hospital queues...</span>
        </div>
      ) : (
        <>
          {visibleDepartments.length === 0 ? (
            <section className="mq-empty-state">
              <Activity size={30} color="#4c8f83" />
              <h4>No department queues found</h4>
              <p>Try another date or reset department filter.</p>
            </section>
          ) : (
            <section className="rec-dept-grid">
              {visibleDepartments.map((dept) => {
                const statusLabel = getQueueStatusLabel(dept);
                return (
                  <article key={dept.departmentId} className="rec-dept-card">
                    <div className="rec-dept-head">
                      <div>
                        <h4>{dept.departmentName}</h4>
                        <p>Prefix {dept.departmentCode}</p>
                      </div>
                      <span
                        className={`rec-qstatus ${statusLabel.toLowerCase()}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    <div className="rec-dept-metrics">
                      <div className="rec-dept-metric">
                        <small>Serving</small>
                        <strong>{dept.currentServingToken || "—"}</strong>
                      </div>
                      <div className="rec-dept-metric">
                        <small>Waiting</small>
                        <strong>{dept.waitingCount}</strong>
                      </div>
                      <div className="rec-dept-metric">
                        <small>Est. Wait</small>
                        <strong>~{dept.estimatedWaitMinutes}m</strong>
                      </div>
                    </div>

                    <div className="rec-dept-foot">
                      <span>
                        <strong>Total / Completed:</strong>{" "}
                        {dept.totalAppointments} / {dept.completedCount}
                      </span>
                      <span>
                        <strong>Called / In Visit / No Show:</strong>{" "}
                        {dept.calledCount} / {dept.inConsultationCount} /{" "}
                        {dept.noShowCount}
                      </span>
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {visibleDoctors.length > 0 && (
            <article className="dash-panel">
              <div className="dash-panel-header">
                <h3>Doctor-wise Queues</h3>
                <span className="dash-panel-badge">
                  {visibleDoctors.length} doctors
                </span>
              </div>
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Doctor</th>
                      <th>Department</th>
                      <th>Serving</th>
                      <th>Waiting</th>
                      <th>In Visit</th>
                      <th>Completed</th>
                      <th>No Show</th>
                      <th>Est. Wait</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleDoctors.map((doc) => (
                      <tr key={doc.doctorId}>
                        <td>
                          <div className="doc-patient-cell">
                            <strong>{doc.doctorName}</strong>
                            <span>{doc.roomNumber || "Room TBD"}</span>
                          </div>
                        </td>
                        <td>{doc.departmentName}</td>
                        <td>
                          <strong>{doc.currentServingToken || "—"}</strong>
                        </td>
                        <td>{doc.waitingCount}</td>
                        <td>{doc.inConsultationCount}</td>
                        <td>{doc.completedCount}</td>
                        <td>{doc.noShowCount}</td>
                        <td>~{doc.estimatedWaitMinutes} min</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          )}
        </>
      )}
    </>
  );
}

export default HospitalQueueMonitor;
