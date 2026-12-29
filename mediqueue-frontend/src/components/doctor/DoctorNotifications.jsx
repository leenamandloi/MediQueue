import { useState } from "react";
import {
  AlertCircle,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  Loader2,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react";
import { formatRelativeTime } from "../../utils/patientFormatters";

function DoctorNotifications({
  notifications,
  unreadCount,
  isLoading,
  error,
  busy,
  onRefresh,
  onMarkAllRead,
  onMarkRead,
}) {
  const [filter, setFilter] = useState("all");

  const displayed = notifications.filter((item) =>
    filter === "unread" ? item.read === false : true
  );

  const getIcon = (type) => {
    switch (type) {
      case "QUEUE":
        return Users;
      case "CHECKIN":
      case "BOOKING":
        return UserCheck;
      case "COMPLETED":
        return CheckCircle2;
      case "SCHEDULE":
      case "REMINDER":
        return CalendarClock;
      default:
        return Bell;
    }
  };

  return (
    <article className="dash-panel">
      <div className="dash-panel-header">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <h3>Notifications</h3>
          {unreadCount > 0 && (
            <span className="dash-panel-badge amber">
              {unreadCount} unread
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className={`mq-chip${filter === "all" ? " active" : ""}`}
            onClick={() => setFilter("all")}
          >
            All
          </button>
          <button
            type="button"
            className={`mq-chip${filter === "unread" ? " active" : ""}`}
            onClick={() => setFilter("unread")}
          >
            Unread
          </button>
          <button
            type="button"
            className="mq-btn mq-btn-secondary mq-btn-sm"
            disabled={isLoading}
            onClick={onRefresh}
          >
            <RefreshCw
              size={14}
              className={isLoading ? "mq-spin" : ""}
            />{" "}
            Refresh
          </button>
          <button
            type="button"
            className="mq-btn mq-btn-secondary mq-btn-sm"
            disabled={unreadCount === 0 || busy}
            onClick={onMarkAllRead}
          >
            <Check size={14} /> Mark all read
          </button>
        </div>
      </div>

      {error && (
        <div className="mq-inline-banner" role="alert" style={{ marginBottom: 14 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <AlertCircle size={16} />
            {error}
          </span>
          <button
            type="button"
            className="mq-btn mq-btn-secondary mq-btn-sm"
            onClick={onRefresh}
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="mq-loading-panel" style={{ border: "none" }}>
          <Loader2 size={20} className="mq-spin" />
          <span>Loading notifications...</span>
        </div>
      ) : displayed.length === 0 ? (
        <div className="mq-empty-state">
          <Bell size={28} color="#4c8f83" />
          <h4>You&apos;re all caught up</h4>
          <p>
            {filter === "unread"
              ? "No unread notifications right now."
              : "Booking, check-in, and queue updates will appear here."}
          </p>
        </div>
      ) : (
        <div className="dash-placeholder-list">
          {displayed.map((alert) => {
            const Icon = getIcon(alert.type);
            const isUnread = alert.read === false;
            return (
              <div
                key={alert.id}
                className={`mq-alert-item${isUnread ? " unread" : ""}`}
              >
                <span
                  className={`mq-alert-icon${
                    alert.type === "QUEUE" ? " amber" : ""
                  }`}
                >
                  <Icon size={18} />
                </span>
                <div className="mq-alert-body">
                  <strong>
                    {isUnread && (
                      <span className="mq-unread-dot" aria-hidden="true"></span>
                    )}
                    {alert.title}
                  </strong>
                  <p>{alert.message}</p>
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-end",
                    gap: 6,
                  }}
                >
                  <span className="mq-alert-time">
                    {formatRelativeTime(alert.createdAt)}
                  </span>
                  {isUnread && (
                    <button
                      type="button"
                      className="auth-text-btn"
                      disabled={busy}
                      onClick={() => onMarkRead(alert.id)}
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}

export default DoctorNotifications;
