import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Eye,
  Loader2,
  Power,
  RefreshCw,
  Search,
  Shield,
  Users,
  X,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import { connectAdminEventStream } from "../../services/adminEventStream";
import {
  getUserById,
  getUsers,
  updateUserRole,
  updateUserStatus,
} from "../../services/adminService";

const ROLES = ["", "PATIENT", "DOCTOR", "RECEPTIONIST", "ADMIN"];
const STATUSES = ["", "ACTIVE", "INACTIVE"];

function formatCreatedToast(event) {
  const name = event?.displayName ? ` (${event.displayName})` : "";
  switch (event?.role) {
    case "PATIENT":
      return `New patient registered${name}`;
    case "DOCTOR":
      return `New doctor added${name}`;
    case "RECEPTIONIST":
      return `New receptionist added${name}`;
    default:
      return `New user created${name}`;
  }
}

function UserManagement({ currentUserId, onNotify }) {
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [reloadTick, setReloadTick] = useState(0);
  const [sseStatus, setSseStatus] = useState("reconnecting");
  const [lastUpdated, setLastUpdated] = useState(null);

  const onNotifyRef = useRef(onNotify);
  useEffect(() => {
    onNotifyRef.current = onNotify;
  }, [onNotify]);

  const [pagedData, setPagedData] = useState({
    content: [],
    totalElements: 0,
    totalPages: 0,
    page: 0,
    size: 15,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [viewUser, setViewUser] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [pendingRole, setPendingRole] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput);
      setPage(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Open a single authenticated SSE connection while User Management is active.
  useEffect(() => {
    const disconnect = connectAdminEventStream({
      onStatusChange: (status) => {
        setSseStatus(status);
      },
      onEvent: (eventName, payload) => {
        if (
          eventName === "USER_CREATED" ||
          eventName === "USER_STATUS_UPDATED" ||
          eventName === "USER_ROLE_UPDATED"
        ) {
          setReloadTick((t) => t + 1);
          if (typeof onNotifyRef.current === "function") {
            if (eventName === "USER_CREATED") {
              onNotifyRef.current(formatCreatedToast(payload));
            } else if (eventName === "USER_STATUS_UPDATED") {
              onNotifyRef.current(
                `${payload?.displayName || "User"} status updated to ${payload?.status || "changed"}.`
              );
            } else if (eventName === "USER_ROLE_UPDATED") {
              onNotifyRef.current(
                `${payload?.displayName || "User"} role updated to ${payload?.role || "changed"}.`
              );
            }
          }
        }
      },
    });
    return () => disconnect();
  }, []);

  // Gentle fallback refresh ONLY when SSE is not connected (zero polling when Live).
  useEffect(() => {
    if (sseStatus === "live") return undefined;
    const interval = window.setInterval(() => {
      setReloadTick((t) => t + 1);
    }, 30000);
    return () => window.clearInterval(interval);
  }, [sseStatus]);

  useEffect(() => {
    const handleWindowFocus = () => {
      setReloadTick((t) => t + 1);
    };
    window.addEventListener("focus", handleWindowFocus);
    return () => window.removeEventListener("focus", handleWindowFocus);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await getUsers({
          role: roleFilter || undefined,
          status: statusFilter || undefined,
          search: searchQuery || undefined,
          page,
          size: 15,
        });
        if (!active) return;
        setPagedData(res);
        setLastUpdated(new Date());
        setError("");
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err, "Unable to load users."));
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [roleFilter, statusFilter, searchQuery, page, reloadTick]);

  const handleOpenDetails = async (u) => {
    setViewUser(u);
    try {
      const fresh = await getUserById(u.id);
      setViewUser(fresh);
    } catch {
      // Keep displayed row if refresh fails
    }
  };

  const handleConfirmSubmit = async () => {
    if (!confirmAction || busyId) return;
    const { type, user } = confirmAction;
    setBusyId(user.id);
    try {
      if (type === "status") {
        const nextStatus = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
        await updateUserStatus(user.id, nextStatus);
        onNotify(`${user.fullName} status changed to ${nextStatus}.`);
      } else if (type === "role") {
        await updateUserRole(user.id, pendingRole);
        onNotify(`${user.fullName} role updated to ${pendingRole}.`);
      }
      setConfirmAction(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      onNotify(extractApiErrorMessage(err, "Unable to update user account."));
      setConfirmAction(null);
    } finally {
      setBusyId(null);
    }
  };

  const users = Array.isArray(pagedData?.content) ? pagedData.content : [];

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
            onClick={() => setReloadTick((t) => t + 1)}
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      <article className="dash-panel">
        <div className="dash-panel-header" style={{ marginBottom: 12 }}>
          <div>
            <h3>Hospital Users</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              {pagedData.totalElements ?? 0} matching accounts · newest users
              appear first.
            </p>
          </div>
          <div className="adm-live-meta">
            <span
              className={`adm-sse-pill ${sseStatus}`}
              role="status"
              aria-live="polite"
            >
              {sseStatus === "live"
                ? "Live"
                : sseStatus === "reconnecting"
                  ? "Reconnecting"
                  : "Offline"}
            </span>
            {lastUpdated && (
              <span className="adm-last-updated">
                Last updated{" "}
                {lastUpdated.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </span>
            )}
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

        <div className="mq-filter-toolbar">
          <div className="mq-chip-row" role="tablist" aria-label="Filter by role">
            {ROLES.map((r) => (
              <button
                key={r || "ALL"}
                type="button"
                role="tab"
                aria-selected={roleFilter === r}
                className={`mq-chip${roleFilter === r ? " active" : ""}`}
                onClick={() => {
                  setIsLoading(true);
                  setRoleFilter(r);
                  setPage(0);
                }}
              >
                {r || "All Roles"}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <select
              className="mq-select"
              style={{ width: "auto", minWidth: 140, padding: "8px 10px" }}
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setIsLoading(true);
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              {STATUSES.map((s) => (
                <option key={s || "ALL"} value={s}>
                  {s ? s : "All Statuses"}
                </option>
              ))}
            </select>
            <div className="mq-search-wrap" style={{ minWidth: 210 }}>
              <Search size={16} className="mq-search-icon" />
              <input
                type="text"
                className="mq-search-input"
                placeholder="Search name or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </div>
        </div>
      </article>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading users...</span>
        </div>
      ) : users.length === 0 ? (
        <section className="mq-empty-state">
          <Users size={30} color="#4c8f83" />
          <h4>No users found</h4>
          <p>Try adjusting your search query or filters.</p>
        </section>
      ) : (
        <article className="dash-panel">
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = currentUserId && u.id === currentUserId;
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="doc-patient-cell">
                          <strong>
                            {u.fullName}
                            {isSelf ? " (You)" : ""}
                          </strong>
                          <span>{u.email}</span>
                        </div>
                      </td>
                      <td>{u.phone || "—"}</td>
                      <td>
                        <span
                          className={`adm-role-badge ${String(u.role || "").toLowerCase()}`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`adm-acct-status${
                            u.status !== "ACTIVE" ? " inactive" : ""
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td>
                        <div className="doc-row-actions">
                          <button
                            type="button"
                            className="mq-btn mq-btn-secondary mq-btn-sm"
                            onClick={() => handleOpenDetails(u)}
                          >
                            <Eye size={13} /> View
                          </button>
                          <button
                            type="button"
                            className="mq-btn mq-btn-mint mq-btn-sm"
                            disabled={isSelf || Boolean(busyId)}
                            title={
                              isSelf
                                ? "You cannot change your own role"
                                : "Update role"
                            }
                            onClick={() => {
                              setPendingRole(u.role);
                              setConfirmAction({ type: "role", user: u });
                            }}
                          >
                            <Shield size={13} /> Role
                          </button>
                          <button
                            type="button"
                            className={`mq-btn mq-btn-sm ${
                              u.status === "ACTIVE"
                                ? "mq-btn-danger-outline"
                                : "mq-btn-primary"
                            }`}
                            disabled={isSelf || Boolean(busyId)}
                            title={
                              isSelf
                                ? "You cannot deactivate your own account"
                                : u.status === "ACTIVE"
                                  ? "Deactivate user"
                                  : "Activate user"
                            }
                            onClick={() =>
                              setConfirmAction({ type: "status", user: u })
                            }
                          >
                            <Power size={13} />{" "}
                            {u.status === "ACTIVE" ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagedData.totalPages > 1 && (
            <div className="mq-wizard-footer" style={{ marginTop: 14 }}>
              <span style={{ fontSize: 12.5, color: "#627473" }}>
                Page {pagedData.page + 1} of {pagedData.totalPages} (
                {pagedData.totalElements} users)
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

      {/* User Detail Modal */}
      {viewUser && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="User details"
        >
          <div className="mq-modal-card" style={{ maxWidth: 460 }}>
            <div className="mq-modal-head">
              <div>
                <h3>{viewUser.fullName}</h3>
                <p>{viewUser.email}</p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                onClick={() => setViewUser(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="mq-summary-box">
              <div className="mq-summary-row">
                <span>User ID</span>
                <strong>#{viewUser.id}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Role</span>
                <strong>{viewUser.role}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Status</span>
                <strong>{viewUser.status}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Phone</span>
                <strong>{viewUser.phone || "—"}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Status / Role Modal */}
      {confirmAction && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm account update"
        >
          <div className="mq-modal-card" style={{ maxWidth: 440 }}>
            <div className="mq-modal-head">
              <div>
                <h3>
                  {confirmAction.type === "status"
                    ? `${confirmAction.user.status === "ACTIVE" ? "Deactivate" : "Activate"} Account?`
                    : "Update User Role"}
                </h3>
                <p>
                  {confirmAction.user.fullName} ({confirmAction.user.email})
                </p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                disabled={Boolean(busyId)}
                onClick={() => setConfirmAction(null)}
              >
                <X size={16} />
              </button>
            </div>

            {confirmAction.type === "status" ? (
              <p style={{ fontSize: 13.5, color: "#627473", lineHeight: 1.6 }}>
                Change status from{" "}
                <strong>{confirmAction.user.status}</strong> to{" "}
                <strong>
                  {confirmAction.user.status === "ACTIVE"
                    ? "INACTIVE"
                    : "ACTIVE"}
                </strong>
                ? Inactive accounts cannot sign in.
              </p>
            ) : (
              <div className="mq-field">
                <label htmlFor="usr-role-sel">New Role</label>
                <select
                  id="usr-role-sel"
                  className="mq-select"
                  value={pendingRole}
                  onChange={(e) => setPendingRole(e.target.value)}
                >
                  {ROLES.filter(Boolean).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="mq-wizard-footer" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="mq-btn mq-btn-secondary"
                disabled={Boolean(busyId)}
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="mq-btn mq-btn-primary"
                disabled={Boolean(busyId)}
                onClick={handleConfirmSubmit}
              >
                {busyId ? (
                  <>
                    <Loader2 size={14} className="mq-spin" /> Saving...
                  </>
                ) : (
                  "Confirm Update"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default UserManagement;
