import { useState } from "react";
import {
  ClipboardList,
  Info,
  UserCheck,
  UserPlus,
} from "lucide-react";

const TYPES = ["All", "Walk-in", "Check-in"];

function DeskActivityLog({ activities }) {
  const [typeFilter, setTypeFilter] = useState("All");

  const filtered = activities.filter((item) =>
    typeFilter === "All"
      ? true
      : item.type.toLowerCase().includes(typeFilter.toLowerCase())
  );

  const getIconMeta = (type) => {
    const key = type.toLowerCase();
    if (key.includes("walk-in")) return { icon: UserPlus, tone: "" };
    if (key.includes("check-in")) return { icon: UserCheck, tone: "" };
    return { icon: ClipboardList, tone: "" };
  };

  return (
    <article className="dash-panel">
      <div className="dash-panel-header">
        <div>
          <h3>Session Desk Activity</h3>
          <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
            Real actions performed during this front-desk session (not stored in
            localStorage).
          </p>
        </div>
        <span className="dash-panel-badge">{activities.length} actions</span>
      </div>

      <div className="mq-chip-row" style={{ marginBottom: 16 }}>
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            className={`mq-chip${typeFilter === t ? " active" : ""}`}
            onClick={() => setTypeFilter(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mq-empty-state">
          <ClipboardList size={28} color="#4c8f83" />
          <h4>No actions recorded in this session yet</h4>
          <p>Register a walk-in or check in a patient to see events logged here.</p>
        </div>
      ) : (
        <div className="dash-placeholder-list">
          {filtered.map((item) => {
            const { icon: Icon, tone } = getIconMeta(item.type);
            return (
              <div key={item.id} className="rec-activity-item">
                <div className="rec-activity-left">
                  <span className={`rec-activity-icon ${tone}`}>
                    <Icon size={16} />
                  </span>
                  <div className="rec-activity-text">
                    <strong>{item.type}</strong>
                    <p>{item.message}</p>
                  </div>
                </div>
                <span className="rec-activity-time">{item.time}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="dash-notice" style={{ marginTop: 16 }}>
        <Info size={16} />
        <span>
          All walk-ins and check-ins are persisted to the backend{" "}
          <code>audit_logs</code> table. Hospital-wide audit log querying is
          restricted to the <code>ADMIN</code> role.
        </span>
      </div>
    </article>
  );
}

export default DeskActivityLog;
