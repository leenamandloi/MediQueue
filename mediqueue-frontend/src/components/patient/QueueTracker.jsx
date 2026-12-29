import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  BellRing,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  RefreshCw,
  Stethoscope,
  Ticket,
  XCircle,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import { getQueueStatus } from "../../services/patientService";
import {
  formatAppointmentDate,
  formatStatusLabel,
  formatTimeLabel,
  isTerminalStatus,
} from "../../utils/patientFormatters";

const POLL_INTERVAL_MS = 12000;

const STEPS = [
  { id: "SCHEDULED", label: "Scheduled" },
  { id: "CHECKED_IN", label: "Checked In" },
  { id: "WAITING", label: "Waiting" },
  { id: "CALLED", label: "Called" },
  { id: "IN_CONSULTATION", label: "In Visit" },
  { id: "COMPLETED", label: "Completed" },
];

function getStepIndex(status) {
  const idx = STEPS.findIndex((s) => s.id === status);
  return idx >= 0 ? idx : 0;
}

function QueueTracker({
  appointments,
  activeAppointmentId,
  onSelectAppointment,
  onBookNew,
}) {
  const [queueData, setQueueData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const mountedRef = useRef(true);

  const selectedAppointment =
    appointments.find((apt) => apt.id === activeAppointmentId) ||
    appointments.find((apt) => !isTerminalStatus(apt.status)) ||
    appointments[0] ||
    null;

  const selectedId = selectedAppointment?.id || null;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchQueue = useCallback(async (appointmentId, { silent = false } = {}) => {
    if (!appointmentId) return null;
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError("");
    try {
      const data = await getQueueStatus(appointmentId);
      if (!mountedRef.current) return null;
      setQueueData(data);
      setLastUpdated(new Date());
      return data;
    } catch (err) {
      if (!mountedRef.current) return null;
      setError(
        extractApiErrorMessage(err, "Unable to fetch live queue status.")
      );
      return null;
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  // Fetch immediately on appointment switch and poll only while non-terminal.
  useEffect(() => {
    if (!selectedId) {
      return undefined;
    }

    let cancelled = false;
    let intervalId = null;

    const startPollingIfActive = (status) => {
      if (cancelled || isTerminalStatus(status)) return;
      intervalId = window.setInterval(async () => {
        if (cancelled) return;
        try {
          const latest = await getQueueStatus(selectedId);
          if (cancelled || !mountedRef.current) return;
          setQueueData(latest);
          setLastUpdated(new Date());
          setError("");
          if (isTerminalStatus(latest.status) && intervalId) {
            window.clearInterval(intervalId);
            intervalId = null;
          }
        } catch (err) {
          if (cancelled || !mountedRef.current) return;
          setError(
            extractApiErrorMessage(err, "Unable to fetch live queue status.")
          );
        }
      }, POLL_INTERVAL_MS);
    };

    const runInitial = async () => {
      try {
        const data = await getQueueStatus(selectedId);
        if (cancelled || !mountedRef.current) return;
        setQueueData(data);
        setLastUpdated(new Date());
        setError("");
        startPollingIfActive(data?.status || selectedAppointment?.status);
      } catch (err) {
        if (cancelled || !mountedRef.current) return;
        setError(
          extractApiErrorMessage(err, "Unable to fetch live queue status.")
        );
        startPollingIfActive(selectedAppointment?.status);
      }
    };

    runInitial();

    return () => {
      cancelled = true;
      if (intervalId) {
        window.clearInterval(intervalId);
      }
    };
  }, [selectedId, selectedAppointment?.status]);

  if (!selectedAppointment) {
    return (
      <section className="mq-empty-state">
        <Ticket size={34} color="#4c8f83" />
        <h4>No Active Queue Token</h4>
        <p>
          Book an appointment to generate your digital token and track your wait
          time live.
        </p>
        <button
          type="button"
          className="mq-btn mq-btn-primary"
          style={{ marginTop: 16 }}
          onClick={onBookNew}
        >
          Book an Appointment
        </button>
      </section>
    );
  }

  const display =
    queueData && queueData.appointmentId === selectedId
      ? queueData
      : {
          appointmentId: selectedAppointment.id,
          tokenDisplay: selectedAppointment.tokenDisplay,
          tokenNumber: selectedAppointment.tokenNumber,
          status: selectedAppointment.status,
          appointmentDate: selectedAppointment.appointmentDate,
          appointmentTime: selectedAppointment.appointmentTime,
          doctorName: selectedAppointment.doctorName,
          departmentName: selectedAppointment.departmentName,
          roomNumber: selectedAppointment.roomNumber,
          nowServingToken: null,
          peopleAhead: null,
          completedCount: null,
          estimatedWaitMinutes: selectedAppointment.estimatedWaitMinutes,
        };

  const status = display.status;
  const terminal = isTerminalStatus(status);
  const currentStepIdx = getStepIndex(status);

  const waitLabel =
    status === "CALLED" || status === "IN_CONSULTATION"
      ? "Now"
      : status === "COMPLETED"
        ? "Done"
        : status === "CANCELLED"
          ? "Cancelled"
          : status === "NO_SHOW"
            ? "No Show"
            : typeof display.estimatedWaitMinutes === "number"
              ? `${display.estimatedWaitMinutes}m`
              : "—";

  const progress =
    status === "COMPLETED"
      ? 100
      : status === "IN_CONSULTATION" || status === "CALLED"
        ? 95
        : terminal
          ? 0
          : typeof display.peopleAhead === "number"
            ? Math.min(92, Math.max(15, Math.round(100 - display.peopleAhead * 12)))
            : 15;

  return (
    <>
      {/* Switch between appointments */}
      {appointments.length > 1 && (
        <div className="mq-token-switcher" role="tablist" aria-label="Your tokens">
          {appointments.map((apt) => (
            <button
              key={apt.id}
              type="button"
              role="tab"
              aria-selected={apt.id === selectedId}
              className={`mq-token-tab${apt.id === selectedId ? " active" : ""}`}
              onClick={() => onSelectAppointment(apt.id)}
            >
              <Ticket size={14} />
              <strong>{apt.tokenDisplay}</strong>
              <span>· {apt.departmentName}</span>
            </button>
          ))}
        </div>
      )}

      {/* Live Sync Bar */}
      <div className="mq-sim-bar">
        <div className="mq-sim-info">
          <strong>Live Queue Status</strong>
          <span>
            {terminal
              ? "This appointment is no longer active in the live queue."
              : `Auto-refreshes every ${POLL_INTERVAL_MS / 1000}s while this page is open.`}
            {lastUpdated
              ? ` · Last updated ${lastUpdated.toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                  second: "2-digit",
                })}`
              : ""}
          </span>
        </div>
        <div className="mq-sim-actions">
          <button
            type="button"
            className="mq-btn mq-btn-secondary mq-btn-sm"
            disabled={isLoading || isRefreshing}
            onClick={() => fetchQueue(selectedId, { silent: true })}
          >
            <RefreshCw
              size={14}
              className={isLoading || isRefreshing ? "mq-spin" : ""}
            />{" "}
            Refresh Now
          </button>
        </div>
      </div>

      {error && (
        <div className="mq-inline-banner" role="alert">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <AlertCircle size={16} />
            {error}
          </span>
          <button
            type="button"
            className="mq-btn mq-btn-secondary mq-btn-sm"
            onClick={() => fetchQueue(selectedId, { silent: false })}
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Tracker Layout */}
      <section className="mq-tracker-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <motion.article
            key={selectedId}
            className="mq-hero-ticket"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="mq-hero-ticket-top">
              <div>
                <div className="mq-hero-ticket-label">Your Digital Token</div>
                <div className="mq-hero-token">{display.tokenDisplay}</div>
              </div>

              <span
                className={`mq-live-pill${
                  status === "CALLED" || status === "IN_CONSULTATION"
                    ? " called"
                    : terminal
                      ? " amber"
                      : ""
                }`}
              >
                <span className="mq-live-dot" aria-hidden="true"></span>
                {formatStatusLabel(status)}
              </span>
            </div>

            <div className="mq-hero-ticket-meta">
              <span>
                <Stethoscope size={15} /> {display.doctorName}
              </span>
              <span>
                <MapPin size={15} /> {display.roomNumber || "Room TBD"}
              </span>
              <span>
                <CalendarDays size={15} />{" "}
                {formatAppointmentDate(display.appointmentDate)} ·{" "}
                {formatTimeLabel(display.appointmentTime)}
              </span>
            </div>

            {status === "CALLED" && (
              <div className="mq-ticket-called-banner" role="alert">
                <BellRing size={18} />
                <span>
                  Your token {display.tokenDisplay} is being called! Please
                  proceed to {display.roomNumber || "the consultation room"}.
                </span>
              </div>
            )}

            {status === "IN_CONSULTATION" && (
              <div className="mq-ticket-completed-banner" role="status">
                <Stethoscope size={18} />
                <span>Your consultation is currently in progress.</span>
              </div>
            )}

            {status === "COMPLETED" && (
              <div className="mq-ticket-completed-banner" role="status">
                <CheckCircle2 size={18} />
                <span>This consultation has been completed.</span>
              </div>
            )}

            {(status === "CANCELLED" || status === "NO_SHOW") && (
              <div className="mq-ticket-called-banner" role="status">
                <XCircle size={18} />
                <span>
                  {status === "CANCELLED"
                    ? "This appointment was cancelled and removed from the active queue."
                    : "This appointment was marked as No Show."}
                </span>
              </div>
            )}

            <div className="mq-ticket-metrics">
              <div className="mq-ticket-metric">
                <small>Now Serving</small>
                <strong>
                  {isLoading && !queueData
                    ? "…"
                    : display.nowServingToken || "—"}
                </strong>
              </div>
              <div className="mq-ticket-metric">
                <small>People Ahead</small>
                <strong>
                  {isLoading && !queueData
                    ? "…"
                    : typeof display.peopleAhead === "number"
                      ? String(display.peopleAhead).padStart(2, "0")
                      : "—"}
                </strong>
              </div>
              <div className="mq-ticket-metric">
                <small>Est. Wait Time</small>
                <strong>{isLoading && !queueData ? "…" : waitLabel}</strong>
              </div>
            </div>

            <div className="mq-ticket-progress">
              <div className="mq-ticket-progress-top">
                <span>
                  {display.departmentName}
                  {typeof display.completedCount === "number"
                    ? ` · ${display.completedCount} completed today`
                    : ""}
                </span>
                <strong>{progress}%</strong>
              </div>
              <div className="mq-ticket-progress-track">
                <div
                  className="mq-ticket-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </motion.article>

          {/* Progress Stepper */}
          {status !== "CANCELLED" && status !== "NO_SHOW" && (
            <article className="dash-panel">
              <div className="dash-panel-header">
                <h3>Visit Milestones</h3>
                <span className="dash-panel-badge">
                  {formatStatusLabel(status)}
                </span>
              </div>

              <div
                className="mq-stepper"
                style={{ gridTemplateColumns: `repeat(${STEPS.length}, 1fr)` }}
              >
                {STEPS.map((step, index) => {
                  const isDone = index < currentStepIdx;
                  const isCurrent = index === currentStepIdx;
                  return (
                    <div
                      key={step.id}
                      className={`mq-step${isDone ? " done" : ""}${
                        isCurrent ? " current" : ""
                      }`}
                    >
                      <div className="mq-step-circle">
                        {isDone ? <Check size={14} /> : index + 1}
                      </div>
                      <span>{step.label}</span>
                    </div>
                  );
                })}
              </div>
            </article>
          )}
        </div>

        {/* Live Queue Summary Panel (no fabricated nearby tokens) */}
        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Queue Summary</h3>
            <span className="dash-panel-badge">Queue Status</span>
          </div>

          {isLoading && !queueData ? (
            <div className="mq-loading-panel" style={{ border: "none" }}>
              <Loader2 size={18} className="mq-spin" />
              <span>Loading queue summary...</span>
            </div>
          ) : (
            <div className="mq-summary-box">
              <div className="mq-summary-row">
                <span>Your Token</span>
                <strong>{display.tokenDisplay}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Current Status</span>
                <strong>{formatStatusLabel(status)}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Now Serving</span>
                <strong>{display.nowServingToken || "None yet"}</strong>
              </div>
              <div className="mq-summary-row">
                <span>People Ahead</span>
                <strong>
                  {typeof display.peopleAhead === "number"
                    ? display.peopleAhead
                    : "—"}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Completed Today</span>
                <strong>
                  {typeof display.completedCount === "number"
                    ? display.completedCount
                    : "—"}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Estimated Wait</span>
                <strong>{waitLabel}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Consultation Room</span>
                <strong>{display.roomNumber || "Room TBD"}</strong>
              </div>
            </div>
          )}

          <div
            className="dash-notice"
            style={{ marginTop: 16, padding: "12px 13px" }}
          >
            <Clock3 size={16} />
            <span>
              Queue metrics come directly from the hospital backend and update
              automatically while this tracker is open.
            </span>
          </div>
        </article>
      </section>
    </>
  );
}

export default QueueTracker;
