import { useMemo, useState } from "react";
import {
  Building2,
  Edit3,
  Info,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import {
  createDepartment,
  deleteDepartment,
  updateDepartment,
  updateDepartmentStatus,
} from "../../services/adminService";

const STATUS_FILTERS = [
  { id: "ALL", label: "All" },
  { id: "ACTIVE", label: "Active" },
  { id: "INACTIVE", label: "Inactive" },
];

function DepartmentManagement({
  departments,
  departmentMetrics,
  isLoading,
  onRefresh,
  onNotify,
}) {
  const [modalMode, setModalMode] = useState(null);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const metricsMap = new Map(
    (departmentMetrics || []).map((m) => [m.departmentId, m])
  );

  const counts = useMemo(() => {
    const active = departments.filter((d) => d.active).length;
    return {
      ALL: departments.length,
      ACTIVE: active,
      INACTIVE: departments.length - active,
    };
  }, [departments]);

  const filteredDepartments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return departments.filter((dept) => {
      if (statusFilter === "ACTIVE" && !dept.active) return false;
      if (statusFilter === "INACTIVE" && dept.active) return false;
      if (!q) return true;
      return [dept.name, dept.code, dept.floor, dept.description]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [departments, statusFilter, searchQuery]);

  const openAdd = () => {
    setModalMode("add");
    setForm({
      name: "",
      code: "",
      floor: "",
      dailyCapacity: "20",
      description: "",
    });
    setFormError("");
  };

  const openEdit = (dept) => {
    setModalMode("edit");
    setForm({
      id: dept.id,
      name: dept.name || "",
      code: dept.code || "",
      floor: dept.floor || "",
      dailyCapacity: String(dept.dailyCapacity ?? 20),
      description: dept.description || "",
    });
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");
    setSubmitting(true);
    const payload = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      floor: form.floor.trim() || null,
      dailyCapacity: Number(form.dailyCapacity),
      description: form.description.trim() || null,
    };
    try {
      if (modalMode === "add") {
        await createDepartment(payload);
        onNotify(`Department ${payload.name} created.`);
      } else {
        await updateDepartment(form.id, payload);
        onNotify(`Department ${payload.name} updated.`);
      }
      setModalMode(null);
      await onRefresh();
    } catch (err) {
      const fe = err?.response?.data?.fieldErrors;
      const firstErr = fe ? Object.values(fe)[0] : null;
      const backendMsg = extractApiErrorMessage(
        err,
        "Unable to save department."
      );
      setFormError(
        firstErr && backendMsg === "Request validation failed."
          ? firstErr
          : backendMsg
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (dept) => {
    if (busyId) return;
    setBusyId(dept.id);
    try {
      await updateDepartmentStatus(dept.id, !dept.active);
      onNotify(
        `${dept.name} status set to ${!dept.active ? "ACTIVE" : "INACTIVE"}.`
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        extractApiErrorMessage(err, "Unable to update department status.")
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || busyId) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteDepartment(deleteTarget.id);
      onNotify(`Deleted department ${deleteTarget.name}.`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      onNotify(
        extractApiErrorMessage(
          err,
          "Cannot delete department with linked doctors or appointments."
        )
      );
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <article className="dash-panel">
        <div className="dash-panel-header" style={{ marginBottom: 12 }}>
          <div>
            <h3>Department Management</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              {counts.ALL} departments ({counts.ACTIVE} active,{" "}
              {counts.INACTIVE} inactive).
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="mq-btn mq-btn-secondary mq-btn-sm"
              onClick={onRefresh}
            >
              <RefreshCw size={14} /> Refresh
            </button>
            <button
              type="button"
              className="mq-btn mq-btn-primary mq-btn-sm"
              onClick={openAdd}
            >
              <Plus size={15} /> Add Department
            </button>
          </div>
        </div>

        <div className="mq-filter-toolbar">
          <div
            className="mq-chip-row"
            role="tablist"
            aria-label="Filter departments by status"
          >
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === f.id}
                className={`mq-chip${statusFilter === f.id ? " active" : ""}`}
                onClick={() => setStatusFilter(f.id)}
              >
                {f.label} ({counts[f.id]})
              </button>
            ))}
          </div>

          <div className="mq-search-wrap" style={{ minWidth: 220 }}>
            <Search size={16} className="mq-search-icon" />
            <input
              type="text"
              className="mq-search-input"
              placeholder="Search name, code, floor..."
              aria-label="Search departments"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </article>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading departments...</span>
        </div>
      ) : filteredDepartments.length === 0 ? (
        <section className="mq-empty-state">
          <Building2 size={30} color="#4c8f83" />
          <h4>
            {departments.length === 0
              ? "No departments found"
              : "No matching departments"}
          </h4>
          <p>
            {departments.length === 0
              ? "Create a department to organize doctors and queues."
              : "Try adjusting your search query or status filter."}
          </p>
        </section>
      ) : (
        <section className="rec-dept-grid">
          {filteredDepartments.map((dept) => {
            const metric = metricsMap.get(dept.id);
            return (
              <article
                key={dept.id}
                className={`rec-dept-card${!dept.active ? " inactive" : ""}`}
              >
                <div className="rec-dept-head">
                  <div>
                    <h4>{dept.name}</h4>
                    <p>
                      Prefix {dept.code} · {dept.floor || "Main Wing"}
                    </p>
                  </div>
                  <div className="adm-status-group">
                    {dept.queuePaused && (
                      <span className="rec-qstatus paused">Queue Paused</span>
                    )}
                    <span
                      className={`adm-acct-status${
                        !dept.active ? " inactive" : ""
                      }`}
                    >
                      {dept.active ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </div>
                </div>

                <div className="rec-dept-metrics">
                  <div className="rec-dept-metric">
                    <small>Doctors</small>
                    <strong>{dept.doctorCount ?? 0}</strong>
                  </div>
                  <div className="rec-dept-metric">
                    <small>Capacity</small>
                    <strong>{dept.dailyCapacity ?? "—"}</strong>
                  </div>
                  <div className="rec-dept-metric">
                    <small>Waiting</small>
                    <strong>{metric?.waitingCount ?? 0}</strong>
                  </div>
                </div>

                <div className="rec-dept-foot">
                  <span>
                    <strong>All-time Appointments:</strong>{" "}
                    {metric?.totalAppointments ?? 0}
                  </span>
                  {dept.description && <span>{dept.description}</span>}
                </div>

                <div className="doc-row-actions">
                  <button
                    type="button"
                    className="mq-btn mq-btn-secondary mq-btn-sm"
                    onClick={() => openEdit(dept)}
                  >
                    <Edit3 size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    className={`mq-btn mq-btn-sm ${
                      dept.active ? "mq-btn-danger-outline" : "mq-btn-primary"
                    }`}
                    disabled={busyId === dept.id}
                    onClick={() => handleToggleStatus(dept)}
                  >
                    <Power size={13} />{" "}
                    {dept.active ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    type="button"
                    className="mq-btn mq-btn-danger-outline mq-btn-sm"
                    disabled={busyId === dept.id}
                    onClick={() => setDeleteTarget(dept)}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <div className="dash-notice">
        <Info size={16} />
        <span>
          Both active and inactive departments are listed here. Deactivated
          departments remain visible for reactivation, are hidden from patient
          booking, and keep all linked doctors, appointments, and queues intact.
          Departments with assigned doctors or appointments cannot be deleted.
        </span>
      </div>

      {/* Add/Edit Modal */}
      {modalMode && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={modalMode === "add" ? "Add Department" : "Edit Department"}
        >
          <div className="mq-modal-card" style={{ maxWidth: 480 }}>
            <div className="mq-modal-head">
              <div>
                <h3>
                  {modalMode === "add" ? "Add Department" : "Edit Department"}
                </h3>
                <p>Department codes must be 1–5 alphanumeric characters.</p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                disabled={submitting}
                onClick={() => setModalMode(null)}
              >
                <X size={16} />
              </button>
            </div>

            <form className="mq-form-grid" onSubmit={handleSubmit}>
              <div className="mq-field">
                <label htmlFor="dp-name">Department Name</label>
                <input
                  id="dp-name"
                  className="mq-input"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field">
                <label htmlFor="dp-code">Token Code</label>
                <input
                  id="dp-code"
                  className="mq-input"
                  required
                  maxLength={5}
                  placeholder="e.g., N"
                  value={form.code}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, code: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field">
                <label htmlFor="dp-floor">Floor / Wing</label>
                <input
                  id="dp-floor"
                  className="mq-input"
                  value={form.floor}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, floor: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field">
                <label htmlFor="dp-cap">Daily Capacity</label>
                <input
                  id="dp-cap"
                  type="number"
                  min="1"
                  max="500"
                  required
                  className="mq-input"
                  value={form.dailyCapacity}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, dailyCapacity: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field full">
                <label htmlFor="dp-desc">Description</label>
                <textarea
                  id="dp-desc"
                  className="mq-textarea"
                  maxLength={1000}
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                />
              </div>

              {formError && (
                <div className="mq-field full">
                  <div className="mq-inline-banner" role="alert">
                    {formError}
                  </div>
                </div>
              )}

              <div className="mq-field full">
                <div className="mq-wizard-footer" style={{ marginTop: 0 }}>
                  <button
                    type="button"
                    className="mq-btn mq-btn-secondary"
                    disabled={submitting}
                    onClick={() => setModalMode(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="mq-btn mq-btn-primary"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={14} className="mq-spin" /> Saving...
                      </>
                    ) : modalMode === "add" ? (
                      "Create Department"
                    ) : (
                      "Save Changes"
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Delete Department"
        >
          <div className="mq-modal-card" style={{ maxWidth: 440 }}>
            <div className="mq-modal-head">
              <div>
                <h3>Delete Department?</h3>
                <p>
                  {deleteTarget.name} (Prefix {deleteTarget.code})
                </p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                disabled={Boolean(busyId)}
                onClick={() => setDeleteTarget(null)}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 13.5, color: "#627473", lineHeight: 1.6 }}>
              This permanently removes <strong>{deleteTarget.name}</strong> if
              no doctors or appointments are linked to it.
            </p>
            <div className="mq-wizard-footer" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="mq-btn mq-btn-secondary"
                disabled={Boolean(busyId)}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="mq-btn mq-btn-danger-outline"
                disabled={Boolean(busyId)}
                onClick={handleConfirmDelete}
              >
                {busyId ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default DepartmentManagement;
