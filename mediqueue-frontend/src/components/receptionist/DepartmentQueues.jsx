import { useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  Clock3,
  Loader2,
  RefreshCw,
  Stethoscope,
  Users,
} from "lucide-react";

function getQueueStatusLabel(item) {
  if (item.queuePaused) return "Paused";
  if (item.currentServingToken || item.waitingCount > 0) {
    return item.waitingCount >= 4 ? "Busy" : "Active";
  }
  return "Idle";
}

function DepartmentQueues({
  departmentQueues,
  selectedDate,
  onDateChange,
  isLoading,
  isRefreshing,
  error,
  onRefresh,
}) {
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [doctorFilter, setDoctorFilter] = useState("all");

  const doctorOptions = useMemo(() => {
    const names = new Set();
    departmentQueues.forEach((dq) => {
      if (
        departmentFilter !== "all" &&
        String(dq.departmentId) !== String(departmentFilter)
      ) {
        return;
      }
      (dq.assignedDoctors || []).forEach((name) => names.add(name));
    });
    return Array.from(names).sort();
  }, [departmentQueues, departmentFilter]);

  const visibleQueues = useMemo(() => {
    return departmentQueues.filter((item) => {
      const matchesDept =
        departmentFilter === "all" ||
        String(item.departmentId) === String(departmentFilter);
      const matchesDoc =
        doctorFilter === "all" ||
        (item.assignedDoctors || []).includes(doctorFilter);
      return matchesDept && matchesDoc;
    });
  }, [departmentQueues, departmentFilter, doctorFilter]);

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

      <article className="dash-panel">
        <div className="dash-panel-header" style={{ marginBottom: 12 }}>
          <div>
            <h3>Live Department Queue Monitor</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              Filter by department or assigned doctor to inspect live serving
              tokens and wait estimates for <strong>{selectedDate}</strong>.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input
              type="date"
              aria-label="Queue date"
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
              />{" "}
              Refresh
            </button>
          </div>
        </div>

        <div className="mq-filter-toolbar">
          <div className="mq-chip-row">
            <button
              type="button"
              className={`mq-chip${departmentFilter === "all" ? " active" : ""}`}
              onClick={() => {
                setDepartmentFilter("all");
                setDoctorFilter("all");
              }}
            >
              All Departments
            </button>
            {departmentQueues.map((dept) => (
              <button
                key={dept.departmentId}
                type="button"
                className={`mq-chip${
                  String(departmentFilter) === String(dept.departmentId)
                    ? " active"
                    : ""
                }`}
                onClick={() => {
                  setDepartmentFilter(dept.departmentId);
                  setDoctorFilter("all");
                }}
              >
                {dept.departmentName}
              </button>
            ))}
          </div>

          <select
            className="mq-select"
            style={{ width: "auto", minWidth: 210, padding: "8px 12px" }}
            aria-label="Filter by doctor"
            value={doctorFilter}
            onChange={(e) => setDoctorFilter(e.target.value)}
          >
            <option value="all">All Assigned Doctors</option>
            {doctorOptions.map((docName) => (
              <option key={docName} value={docName}>
                {docName}
              </option>
            ))}
          </select>
        </div>
      </article>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading live department queues...</span>
        </div>
      ) : visibleQueues.length === 0 ? (
        <section className="mq-empty-state">
          <Building2 size={30} color="#4c8f83" />
          <h4>No queues match your filters</h4>
          <p>Reset the department or doctor filter to view all queues.</p>
        </section>
      ) : (
        <section className="rec-dept-grid">
          {visibleQueues.map((item) => {
            const statusLabel = getQueueStatusLabel(item);
            return (
              <article key={item.departmentId} className="rec-dept-card">
                <div className="rec-dept-head">
                  <div>
                    <h4>{item.departmentName}</h4>
                    <p>Prefix {item.departmentCode}</p>
                  </div>
                  <span className={`rec-qstatus ${statusLabel.toLowerCase()}`}>
                    {statusLabel}
                  </span>
                </div>

                <div className="rec-dept-metrics">
                  <div className="rec-dept-metric">
                    <small>Serving</small>
                    <strong>{item.currentServingToken || "—"}</strong>
                  </div>
                  <div className="rec-dept-metric">
                    <small>Waiting</small>
                    <strong>{item.waitingCount}</strong>
                  </div>
                  <div className="rec-dept-metric">
                    <small>Est. Wait</small>
                    <strong>~{item.estimatedWaitMinutes}m</strong>
                  </div>
                </div>

                <div className="rec-dept-foot">
                  <span>
                    <Stethoscope
                      size={12}
                      style={{
                        display: "inline",
                        verticalAlign: "-1px",
                        marginRight: 4,
                      }}
                    />
                    <strong>Doctors:</strong>{" "}
                    {item.assignedDoctors?.length
                      ? item.assignedDoctors.join(", ")
                      : "None assigned"}
                  </span>
                  <span>
                    <Users
                      size={12}
                      style={{
                        display: "inline",
                        verticalAlign: "-1px",
                        marginRight: 4,
                      }}
                    />
                    <strong>Next Eligible:</strong>{" "}
                    {item.nextEligibleToken || "None waiting"}
                  </span>
                  <span>
                    <Clock3
                      size={12}
                      style={{
                        display: "inline",
                        verticalAlign: "-1px",
                        marginRight: 4,
                      }}
                    />
                    <strong>Completed / Total:</strong> {item.completedCount} /{" "}
                    {item.totalToday}
                  </span>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}

export default DepartmentQueues;
