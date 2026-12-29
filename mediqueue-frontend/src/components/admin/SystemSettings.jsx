import { useEffect, useState } from "react";
import { AlertCircle, Check, Loader2, RefreshCw } from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import {
  getSystemSettings,
  updateSystemSettings,
} from "../../services/adminService";
import { formatDateTimeLabel } from "../../utils/patientFormatters";

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

function normalizeTimeForInput(val) {
  if (!val) return "08:00";
  return String(val).slice(0, 5);
}

function normalizeTimeForApi(val) {
  if (!val) return "08:00:00";
  return String(val).length === 5 ? `${val}:00` : String(val);
}

function SystemSettings({ onNotify }) {
  const [form, setForm] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await getSystemSettings();
        if (!active) return;
        setForm({
          hospitalName: res.hospitalName || "",
          contactEmail: res.contactEmail || "",
          contactPhone: res.contactPhone || "",
          address: res.address || "",
          workingDays: res.workingDays
            ? res.workingDays.split(",").map((s) => s.trim()).filter(Boolean)
            : ["MON", "TUE", "WED", "THU", "FRI"],
          openingTime: normalizeTimeForInput(res.openingTime),
          closingTime: normalizeTimeForInput(res.closingTime),
          defaultConsultationMinutes: res.defaultConsultationMinutes ?? 10,
          maxWaitAlertMinutes: res.maxWaitAlertMinutes ?? 30,
          autoAssignTokens: Boolean(res.autoAssignTokens),
          enableEmailAlerts: Boolean(res.enableEmailAlerts),
          enableSmsAlerts: Boolean(res.enableSmsAlerts),
          updatedAt: res.updatedAt || null,
        });
        setError("");
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err, "Unable to load system settings."));
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const toggleDay = (day) => {
    setForm((prev) => {
      const exists = prev.workingDays.includes(day);
      const next = exists
        ? prev.workingDays.filter((d) => d !== day)
        : DAYS.filter((d) => d === day || prev.workingDays.includes(d));
      return { ...prev, workingDays: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form || saving) return;
    if (!form.workingDays.length) {
      setError("Select at least one working day.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const saved = await updateSystemSettings({
        hospitalName: form.hospitalName.trim(),
        contactEmail: form.contactEmail.trim() || null,
        contactPhone: form.contactPhone.trim() || "",
        address: form.address.trim() || null,
        workingDays: form.workingDays.join(","),
        openingTime: normalizeTimeForApi(form.openingTime),
        closingTime: normalizeTimeForApi(form.closingTime),
        defaultConsultationMinutes: Number(form.defaultConsultationMinutes),
        maxWaitAlertMinutes: Number(form.maxWaitAlertMinutes),
        autoAssignTokens: Boolean(form.autoAssignTokens),
        enableEmailAlerts: Boolean(form.enableEmailAlerts),
        enableSmsAlerts: Boolean(form.enableSmsAlerts),
      });
      setForm((prev) => ({ ...prev, updatedAt: saved.updatedAt || null }));
      onNotify("System settings saved to backend database.");
    } catch (err) {
      const fe = err?.response?.data?.fieldErrors;
      const firstErr = fe ? Object.values(fe)[0] : null;
      setError(
        firstErr || extractApiErrorMessage(err, "Unable to save settings.")
      );
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mq-loading-panel">
        <Loader2 size={20} className="mq-spin" />
        <span>Loading system settings...</span>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="mq-inline-banner" role="alert">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <AlertCircle size={16} />
          {error || "System settings unavailable."}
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
    );
  }

  return (
    <section className="dash-panels-grid">
      <article className="dash-panel">
        <div className="dash-panel-header">
          <h3>Hospital System Settings</h3>
          <span className="dash-panel-badge">Configuration</span>
        </div>

        <form className="mq-form-grid" onSubmit={handleSubmit}>
          <div className="mq-field full">
            <label htmlFor="sys-name">Hospital Name</label>
            <input
              id="sys-name"
              className="mq-input"
              required
              value={form.hospitalName}
              onChange={(e) =>
                setForm((p) => ({ ...p, hospitalName: e.target.value }))
              }
            />
          </div>

          <div className="mq-field">
            <label htmlFor="sys-email">Contact Email</label>
            <input
              id="sys-email"
              type="email"
              className="mq-input"
              value={form.contactEmail}
              onChange={(e) =>
                setForm((p) => ({ ...p, contactEmail: e.target.value }))
              }
            />
          </div>

          <div className="mq-field">
            <label htmlFor="sys-phone">Contact Phone</label>
            <input
              id="sys-phone"
              className="mq-input"
              value={form.contactPhone}
              onChange={(e) =>
                setForm((p) => ({ ...p, contactPhone: e.target.value }))
              }
            />
          </div>

          <div className="mq-field full">
            <label htmlFor="sys-addr">Address</label>
            <input
              id="sys-addr"
              className="mq-input"
              value={form.address}
              onChange={(e) =>
                setForm((p) => ({ ...p, address: e.target.value }))
              }
            />
          </div>

          <div className="mq-field full">
            <label>Working Days</label>
            <div className="doc-days-grid">
              {DAYS.map((day) => {
                const active = form.workingDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    className={`doc-day-chip${active ? " active" : ""}`}
                    onClick={() => toggleDay(day)}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mq-field">
            <label htmlFor="sys-open">Opening Time</label>
            <input
              id="sys-open"
              type="time"
              className="mq-input"
              required
              value={form.openingTime}
              onChange={(e) =>
                setForm((p) => ({ ...p, openingTime: e.target.value }))
              }
            />
          </div>

          <div className="mq-field">
            <label htmlFor="sys-close">Closing Time</label>
            <input
              id="sys-close"
              type="time"
              className="mq-input"
              required
              value={form.closingTime}
              onChange={(e) =>
                setForm((p) => ({ ...p, closingTime: e.target.value }))
              }
            />
          </div>

          <div className="mq-field">
            <label htmlFor="sys-dur">Default Consultation (min)</label>
            <input
              id="sys-dur"
              type="number"
              min="5"
              max="120"
              required
              className="mq-input"
              value={form.defaultConsultationMinutes}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  defaultConsultationMinutes: e.target.value,
                }))
              }
            />
          </div>

          <div className="mq-field">
            <label htmlFor="sys-wait">Max Wait Alert (min)</label>
            <input
              id="sys-wait"
              type="number"
              min="5"
              max="240"
              required
              className="mq-input"
              value={form.maxWaitAlertMinutes}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  maxWaitAlertMinutes: e.target.value,
                }))
              }
            />
          </div>

          {error && (
            <div className="mq-field full">
              <div className="mq-inline-banner" role="alert">
                {error}
              </div>
            </div>
          )}

          <div className="mq-field full">
            <div className="mq-wizard-footer" style={{ marginTop: 4 }}>
              <span style={{ fontSize: 12, color: "#627473" }}>
                {form.updatedAt
                  ? `Last saved: ${formatDateTimeLabel(form.updatedAt)}`
                  : "Up to date"}
              </span>
              <button
                type="submit"
                className="mq-btn mq-btn-primary"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 size={15} className="mq-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Check size={15} /> Save Settings
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </article>

      <article className="dash-panel">
        <div className="dash-panel-header">
          <h3>Queue &amp; Alert Preferences</h3>
          <span className="dash-panel-badge">Persisted</span>
        </div>

        <div className="dash-placeholder-list">
          <div className="mq-pref-row">
            <div>
              <strong>Auto-Assign Tokens</strong>
              <span>Automatically allocate sequential tokens on booking</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.autoAssignTokens}
              aria-label="Toggle auto assign tokens"
              className={`mq-toggle${form.autoAssignTokens ? " on" : ""}`}
              onClick={() =>
                setForm((p) => ({ ...p, autoAssignTokens: !p.autoAssignTokens }))
              }
            />
          </div>

          <div className="mq-pref-row">
            <div>
              <strong>Email Alerts</strong>
              <span>Enable email notifications for bookings &amp; updates</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.enableEmailAlerts}
              aria-label="Toggle email alerts"
              className={`mq-toggle${form.enableEmailAlerts ? " on" : ""}`}
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  enableEmailAlerts: !p.enableEmailAlerts,
                }))
              }
            />
          </div>

          <div className="mq-pref-row">
            <div>
              <strong>SMS Alerts</strong>
              <span>Enable SMS notifications for queue turn alerts</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.enableSmsAlerts}
              aria-label="Toggle SMS alerts"
              className={`mq-toggle${form.enableSmsAlerts ? " on" : ""}`}
              onClick={() =>
                setForm((p) => ({ ...p, enableSmsAlerts: !p.enableSmsAlerts }))
              }
            />
          </div>
        </div>
      </article>
    </section>
  );
}

export default SystemSettings;
