import { useMemo, useState } from "react";
import {
  ClipboardList,
  Edit3,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import {
  createReceptionist,
  updateReceptionist,
  updateReceptionistStatus,
} from "../../services/adminService";
import {
  INDIAN_MOBILE_PATTERN,
  sanitizeMobileInput,
  validateIndianMobile,
} from "../../utils/phoneValidation";

const STATUS_FILTERS = [
  { id: "ALL", label: "All" },
  { id: "ACTIVE", label: "Active" },
  { id: "INACTIVE", label: "Inactive" },
];

function ReceptionistManagement({
  receptionists,
  departments,
  isLoading,
  onRefresh,
  onNotify,
}) {
  const [modalMode, setModalMode] = useState(null);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const counts = useMemo(() => {
    const active = receptionists.filter((r) => r.status === "ACTIVE").length;
    return {
      ALL: receptionists.length,
      ACTIVE: active,
      INACTIVE: receptionists.length - active,
    };
  }, [receptionists]);

  const filteredReceptionists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return receptionists.filter((rec) => {
      if (statusFilter === "ACTIVE" && rec.status !== "ACTIVE") return false;
      if (statusFilter === "INACTIVE" && rec.status === "ACTIVE") return false;
      if (!q) return true;
      return [
        rec.fullName,
        rec.email,
        rec.phone,
        rec.departmentName,
        rec.deskLocation,
        rec.shiftLabel,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [receptionists, statusFilter, searchQuery]);

  const openAdd = () => {
    const firstActiveDept = departments.find((d) => d.active) || departments[0];
    setModalMode("add");
    setForm({
      fullName: "",
      email: "",
      phone: "",
      password: "",
      departmentId: firstActiveDept?.id ? String(firstActiveDept.id) : "",
      deskLocation: "",
      shiftLabel: "",
    });
    setFormError("");
  };

  const openEdit = (rec) => {
    setModalMode("edit");
    setForm({
      id: rec.id,
      fullName: rec.fullName || "",
      phone: rec.phone || "",
      departmentId: String(rec.departmentId || departments[0]?.id || ""),
      deskLocation: rec.deskLocation || "",
      shiftLabel: rec.shiftLabel || "",
    });
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    const phoneError = validateIndianMobile(form.phone);
    if (phoneError) {
      setFormError(phoneError);
      return;
    }

    setSubmitting(true);
    try {
      if (modalMode === "add") {
        await createReceptionist({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          departmentId: Number(form.departmentId),
          deskLocation: form.deskLocation.trim(),
          shiftLabel: form.shiftLabel.trim() || null,
        });
        onNotify(`Receptionist ${form.fullName.trim()} created.`);
      } else {
        await updateReceptionist(form.id, {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          departmentId: Number(form.departmentId),
          deskLocation: form.deskLocation.trim(),
          shiftLabel: form.shiftLabel.trim() || null,
        });
        onNotify(`Receptionist ${form.fullName.trim()} updated.`);
      }
      setModalMode(null);
      await onRefresh();
    } catch (err) {
      const fe = err?.response?.data?.fieldErrors;
      const firstErr = fe ? Object.values(fe)[0] : null;
      const backendMsg = extractApiErrorMessage(
        err,
        "Unable to save receptionist."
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

  const handleToggleStatus = async (rec) => {
    if (busyId) return;
    const next = rec.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setBusyId(rec.id);
    try {
      await updateReceptionistStatus(rec.id, next);
      onNotify(`${rec.fullName} set to ${next}.`);
      await onRefresh();
    } catch (err) {
      onNotify(
        extractApiErrorMessage(err, "Unable to update receptionist status.")
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <article className="dash-panel">
        <div className="dash-panel-header" style={{ marginBottom: 12 }}>
          <div>
            <h3>Receptionist Management</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              {counts.ALL} receptionists ({counts.ACTIVE} active,{" "}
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
              <Plus size={15} /> Add Receptionist
            </button>
          </div>
        </div>

        <div className="mq-filter-toolbar">
          <div
            className="mq-chip-row"
            role="tablist"
            aria-label="Filter receptionists by status"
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
              placeholder="Search name, dept, desk..."
              aria-label="Search receptionists"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </article>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading receptionists...</span>
        </div>
      ) : filteredReceptionists.length === 0 ? (
        <section className="mq-empty-state">
          <ClipboardList size={30} color="#4c8f83" />
          <h4>
            {receptionists.length === 0
              ? "No receptionists found"
              : "No matching receptionists"}
          </h4>
          <p>
            {receptionists.length === 0
              ? "Add a receptionist account to manage front-desk check-ins."
              : "Try adjusting your search query or account status filter."}
          </p>
        </section>
      ) : (
        <article className="dash-panel">
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Name &amp; Email</th>
                  <th>Phone</th>
                  <th>Department</th>
                  <th>Desk / Shift</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredReceptionists.map((rec) => (
                  <tr
                    key={rec.id}
                    className={
                      rec.status !== "ACTIVE" ? "adm-row-inactive" : undefined
                    }
                  >
                    <td>
                      <div className="doc-patient-cell">
                        <strong>{rec.fullName}</strong>
                        <span>{rec.email}</span>
                      </div>
                    </td>
                    <td>{rec.phone || "—"}</td>
                    <td>{rec.departmentName}</td>
                    <td>
                      <div className="doc-patient-cell">
                        <strong>{rec.deskLocation}</strong>
                        <span>{rec.shiftLabel || "—"}</span>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`adm-acct-status${
                          rec.status !== "ACTIVE" ? " inactive" : ""
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td>
                      <div className="doc-row-actions">
                        <button
                          type="button"
                          className="mq-btn mq-btn-secondary mq-btn-sm"
                          onClick={() => openEdit(rec)}
                        >
                          <Edit3 size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className={`mq-btn mq-btn-sm ${
                            rec.status === "ACTIVE"
                              ? "mq-btn-danger-outline"
                              : "mq-btn-primary"
                          }`}
                          disabled={busyId === rec.id}
                          onClick={() => handleToggleStatus(rec)}
                        >
                          <Power size={13} />{" "}
                          {rec.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      )}

      {modalMode && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={
            modalMode === "add" ? "Add Receptionist" : "Edit Receptionist"
          }
        >
          <div className="mq-modal-card" style={{ maxWidth: 500 }}>
            <div className="mq-modal-head">
              <div>
                <h3>
                  {modalMode === "add"
                    ? "Add Receptionist"
                    : "Edit Receptionist"}
                </h3>
                <p>Managed via backend receptionist endpoints.</p>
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

            <form
              className="mq-form-grid"
              onSubmit={handleSubmit}
              autoComplete="off"
              noValidate
            >
              <div className="mq-field full">
                <label htmlFor="rec-name">Full Name</label>
                <input
                  id="rec-name"
                  className="mq-input"
                  required
                  value={form.fullName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fullName: e.target.value }))
                  }
                />
              </div>

              {modalMode === "add" && (
                <>
                  <div className="mq-field">
                    <label htmlFor="rec-email">Email</label>
                    <input
                      id="rec-email"
                      type="email"
                      autoComplete="off"
                      className="mq-input"
                      required
                      value={form.email}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, email: e.target.value }))
                      }
                    />
                  </div>
                  <div className="mq-field">
                    <label htmlFor="rec-pass">Initial Password</label>
                    <input
                      id="rec-pass"
                      type="password"
                      autoComplete="new-password"
                      className="mq-input"
                      required
                      placeholder="Min 8 chars, A-Z, a-z, 0-9"
                      value={form.password}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, password: e.target.value }))
                      }
                    />
                  </div>
                </>
              )}

              <div className="mq-field">
                <label htmlFor="rec-phone">Mobile Number</label>
                <input
                  id="rec-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  pattern={INDIAN_MOBILE_PATTERN}
                  autoComplete="off"
                  placeholder="9876543210"
                  className="mq-input"
                  required
                  value={form.phone}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      phone: sanitizeMobileInput(e.target.value),
                    }))
                  }
                  onPaste={(e) => {
                    e.preventDefault();
                    const pasted = e.clipboardData?.getData("text") || "";
                    setForm((p) => ({
                      ...p,
                      phone: sanitizeMobileInput(pasted),
                    }));
                  }}
                />
                {form.phone && validateIndianMobile(form.phone) && (
                  <span className="auth-field-error">
                    {validateIndianMobile(form.phone)}
                  </span>
                )}
              </div>

              <div className="mq-field">
                <label htmlFor="rec-dept">Department</label>
                <select
                  id="rec-dept"
                  className="mq-select"
                  value={form.departmentId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, departmentId: e.target.value }))
                  }
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.active ? d.name : `${d.name} (Inactive)`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mq-field">
                <label htmlFor="rec-desk">Desk Location</label>
                <input
                  id="rec-desk"
                  className="mq-input"
                  required
                  placeholder="e.g., Main Lobby · Desk C"
                  value={form.deskLocation}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, deskLocation: e.target.value }))
                  }
                />
              </div>

              <div className="mq-field">
                <label htmlFor="rec-shift">Shift Label</label>
                <input
                  id="rec-shift"
                  className="mq-input"
                  placeholder="Morning (08:00–16:00)"
                  value={form.shiftLabel}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, shiftLabel: e.target.value }))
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
                      "Create Receptionist"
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
    </>
  );
}

export default ReceptionistManagement;
