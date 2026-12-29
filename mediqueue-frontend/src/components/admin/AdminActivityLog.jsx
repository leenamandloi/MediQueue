import { useEffect, useState } from "react";
import {
  AlertCircle,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import { getAuditLogs } from "../../services/adminService";
import { formatDateTimeLabel } from "../../utils/patientFormatters";

const CATEGORIES = [
  "",
  "USER",
  "DEPARTMENT",
  "APPOINTMENT",
  "QUEUE",
  "SETTINGS",
  "WALK_IN",
  "CHECK_IN",
  "TOKEN",
  "SYSTEM",
];

function AdminActivityLog() {
  const [category, setCategory] = useState("");
  const [actorInput, setActorInput] = useState("");
  const [actorQuery, setActorQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActorQuery(actorInput);
      setPage(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [actorInput]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await getAuditLogs({
          category: category || undefined,
          actor: actorQuery || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          page,
          size: 20,
        });
        if (!active) return;
        setPagedData(res);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err, "Unable to load audit logs."));
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [category, actorQuery, fromDate, toDate, page, reloadTick]);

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
            <h3>System Audit Logs</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              {pagedData.totalElements ?? 0} recorded administrative and queue
              events.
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

        <div className="mq-form-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
          <select
            className="mq-select"
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setIsLoading(true);
              setCategory(e.target.value);
              setPage(0);
            }}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat || "ALL"} value={cat}>
                {cat || "All Categories"}
              </option>
            ))}
          </select>

          <div className="mq-search-wrap" style={{ maxWidth: "100%", minWidth: 160 }}>
            <Search size={16} className="mq-search-icon" />
            <input
              type="text"
              className="mq-search-input"
              placeholder="Filter by actor..."
              value={actorInput}
              onChange={(e) => setActorInput(e.target.value)}
            />
          </div>

          <input
            type="date"
            aria-label="From date"
            className="mq-input"
            value={fromDate}
            onChange={(e) => {
              setIsLoading(true);
              setFromDate(e.target.value);
              setPage(0);
            }}
          />

          <input
            type="date"
            aria-label="To date"
            className="mq-input"
            value={toDate}
            onChange={(e) => {
              setIsLoading(true);
              setToDate(e.target.value);
              setPage(0);
            }}
          />
        </div>
      </article>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading audit logs...</span>
        </div>
      ) : rows.length === 0 ? (
        <section className="mq-empty-state">
          <ShieldCheck size={30} color="#4c8f83" />
          <h4>No audit logs found</h4>
          <p>Try clearing filters to inspect older records.</p>
        </section>
      ) : (
        <article className="dash-panel">
          <div className="dash-placeholder-list">
            {rows.map((log) => (
              <div key={log.id} className="rec-activity-item">
                <div className="rec-activity-left">
                  <span className="rec-activity-icon">
                    <ShieldCheck size={16} />
                  </span>
                  <div className="rec-activity-text">
                    <strong>
                      {log.action}{" "}
                      <span
                        className="dash-panel-badge"
                        style={{ marginLeft: 6 }}
                      >
                        {log.category}
                      </span>
                    </strong>
                    <p>{log.description}</p>
                    <p style={{ fontSize: 11.5, color: "#82918e" }}>
                      Actor: {log.actorName || "System"}
                      {log.entityType
                        ? ` · ${log.entityType}${log.entityId ? ` #${log.entityId}` : ""}`
                        : ""}
                    </p>
                  </div>
                </div>
                <span className="rec-activity-time">
                  {formatDateTimeLabel(log.createdAt)}
                </span>
              </div>
            ))}
          </div>

          {pagedData.totalPages > 1 && (
            <div className="mq-wizard-footer" style={{ marginTop: 14 }}>
              <span style={{ fontSize: 12.5, color: "#627473" }}>
                Page {pagedData.page + 1} of {pagedData.totalPages} (
                {pagedData.totalElements} events)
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
    </>
  );
}

export default AdminActivityLog;
