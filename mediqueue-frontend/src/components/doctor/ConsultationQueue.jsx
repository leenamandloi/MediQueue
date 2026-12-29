import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Loader2,
  PhoneCall,
  Play,
  RefreshCw,
  Search,
  Stethoscope,
  UserX,
  Users,
} from "lucide-react";
import {
  formatAppointmentDate,
  formatStatusLabel,
  formatTimeLabel,
  getStatusClass,
} from "../../utils/patientFormatters";

const QUEUE_FILTERS = [
  { id: "all", label: "All" },
  { id: "waiting", label: "Waiting / Ready" },
  { id: "active", label: "Called / Active" },
  { id: "scheduled", label: "Scheduled" },
  { id: "completed", label: "Completed" },
  { id: "no-show", label: "No Show" },
];

const NO_SHOW_ALLOWED = ["SCHEDULED", "CHECKED_IN", "WAITING", "CALLED"];
const WAITING_ELIGIBLE = ["CHECKED_IN", "WAITING"];

function ConsultationQueue({
  queue,
  selectedDate,
  onDateChange,
  isLoading,
  isRefreshing,
  error,
  actionBusyId,
  onRefresh,
  onCallNext,
  onCallPatient,
  onStartConsultation,
  onCompleteConsultation,
  onOpenWorkspace,
  onRequestNoShow,
}) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const activePatient = queue.find(
    (apt) => apt.status === "CALLED" || apt.status === "IN_CONSULTATION"
  );
  const nextEligible = queue.find((apt) =>
    WAITING_ELIGIBLE.includes(apt.status)
  );
  const anyBusy = Boolean(actionBusyId);

  const filteredQueue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...queue]
      .sort((a, b) => (a.tokenNumber ?? 9999) - (b.tokenNumber ?? 9999))
      .filter((apt) => {
        const matchesFilter =
          filter === "all" ||
          (filter === "waiting" && WAITING_ELIGIBLE.includes(apt.status)) ||
          (filter === "active" &&
            (apt.status === "CALLED" || apt.status === "IN_CONSULTATION")) ||
          (filter === "scheduled" && apt.status === "SCHEDULED") ||
          (filter === "completed" && apt.status === "COMPLETED") ||
          (filter === "no-show" && apt.status === "NO_SHOW");
        const matchesSearch =
          !q ||
          String(apt.patientName || "").toLowerCase().includes(q) ||
          String(apt.tokenDisplay || "").toLowerCase().includes(q) ||
          String(apt.visitType || "").toLowerCase().includes(q);
        return matchesFilter && matchesSearch;
      });
  }, [queue, filter, search]);

  const renderActions = (apt) => {
    const isBusyRow = actionBusyId === apt.id;
    const isNextEligible =
      Boolean(nextEligible) && nextEligible.id === apt.id && !activePatient;
    const canCallThis =
      WAITING_ELIGIBLE.includes(apt.status) && isNextEligible && !anyBusy;
    const canStartThis = apt.status === "CALLED" && !anyBusy;
    const canCompleteThis = apt.status === "IN_CONSULTATION" && !anyBusy;
    const canNoShowThis = NO_SHOW_ALLOWED.includes(apt.status) && !anyBusy;

    let callTooltip = `Call ${apt.patientName}`;
    if (activePatient) {
      callTooltip = `Finish or resolve ${activePatient.tokenDisplay} first`;
    } else if (!isNextEligible) {
      callTooltip = nextEligible
        ? `Next eligible in token order is ${nextEligible.tokenDisplay}`
        : "Not eligible to call";
    }

    return (
      <div className="doc-row-actions">
        {WAITING_ELIGIBLE.includes(apt.status) && (
          <button
            type="button"
            className="mq-btn mq-btn-mint mq-btn-sm"
            disabled={!canCallThis}
            title={callTooltip}
            onClick={() => onCallPatient(apt.id)}
          >
            {isBusyRow ? (
              <Loader2 size={13} className="mq-spin" />
            ) : (
              <PhoneCall size={13} />
            )}{" "}
            Call
          </button>
        )}

        {apt.status === "CALLED" && (
          <button
            type="button"
            className="mq-btn mq-btn-primary mq-btn-sm"
            disabled={!canStartThis}
            onClick={() => onStartConsultation(apt.id)}
          >
            {isBusyRow ? (
              <Loader2 size={13} className="mq-spin" />
            ) : (
              <Play size={13} />
            )}{" "}
            Start
          </button>
        )}

        {apt.status === "IN_CONSULTATION" && (
          <>
            <button
              type="button"
              className="mq-btn mq-btn-mint mq-btn-sm"
              onClick={() => onOpenWorkspace(apt.id)}
            >
              <Stethoscope size={13} /> Workspace
            </button>
            <button
              type="button"
              className="mq-btn mq-btn-primary mq-btn-sm"
              disabled={!canCompleteThis}
              onClick={() => onCompleteConsultation(apt.id)}
            >
              {isBusyRow ? (
                <Loader2 size={13} className="mq-spin" />
              ) : (
                <CheckCircle2 size={13} />
              )}{" "}
              Complete
            </button>
          </>
        )}

        {NO_SHOW_ALLOWED.includes(apt.status) && (
          <button
            type="button"
            className="mq-btn mq-btn-danger-outline mq-btn-sm"
            disabled={!canNoShowThis}
            title={`Mark ${apt.patientName} as No Show`}
            onClick={() => onRequestNoShow(apt)}
          >
            <UserX size={13} /> No Show
          </button>
        )}
      </div>
    );
  };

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

      {/* Top Action Bar */}
      <article className="dash-panel">
        <div className="dash-panel-header" style={{ marginBottom: 0 }}>
          <div>
            <h3>Consultation Queue · {formatAppointmentDate(selectedDate)}</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              {activePatient
                ? `Active: ${activePatient.patientName} (${activePatient.tokenDisplay}) — ${formatStatusLabel(activePatient.status)}`
                : nextEligible
                  ? `Next eligible: ${nextEligible.patientName} (${nextEligible.tokenDisplay})`
                  : "No eligible checked-in or waiting patients in queue."}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input
              id="doc-queue-date"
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
            <button
              type="button"
              className="mq-btn mq-btn-primary"
              onClick={onCallNext}
              disabled={anyBusy || Boolean(activePatient) || !nextEligible}
              title={
                activePatient
                  ? `Complete or mark No Show for ${activePatient.tokenDisplay} first`
                  : !nextEligible
                    ? "No waiting patients available"
                    : `Call ${nextEligible.tokenDisplay}`
              }
            >
              {actionBusyId === nextEligible?.id ? (
                <Loader2 size={16} className="mq-spin" />
              ) : (
                <PhoneCall size={16} />
              )}{" "}
              Call Next Patient
            </button>
          </div>
        </div>
      </article>

      {/* Active Patient Spotlight */}
      {activePatient && (
        <section
          className={`doc-active-banner${
            activePatient.status === "CALLED" ? " is-called" : ""
          }`}
          role="region"
          aria-label="Current patient in workflow"
        >
          <div className="doc-active-left">
            <div className="doc-active-token">
              <small>Token</small>
              <strong>{activePatient.tokenDisplay}</strong>
            </div>
            <div className="doc-active-info">
              <h4>
                {activePatient.patientName}{" "}
                <span
                  className={`doc-status ${getStatusClass(activePatient.status)}`}
                  style={{ marginLeft: 6 }}
                >
                  {formatStatusLabel(activePatient.status)}
                </span>
              </h4>
              <p>
                {activePatient.visitType || "Consultation"} ·{" "}
                {formatTimeLabel(activePatient.appointmentTime)}
                {activePatient.reason ? ` · ${activePatient.reason}` : ""}
              </p>
            </div>
          </div>

          <div className="doc-active-actions">
            {renderActions(activePatient)}
          </div>
        </section>
      )}

      {/* Filter & Search Toolbar */}
      <div className="mq-filter-toolbar">
        <div
          className="mq-chip-row"
          role="tablist"
          aria-label="Filter queue status"
        >
          {QUEUE_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={`mq-chip${filter === item.id ? " active" : ""}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mq-search-wrap" style={{ minWidth: 220 }}>
          <Search size={16} className="mq-search-icon" />
          <input
            type="text"
            className="mq-search-input"
            placeholder="Search token or patient..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Queue List */}
      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading queue from server...</span>
        </div>
      ) : filteredQueue.length === 0 ? (
        <section className="mq-empty-state">
          <Users size={28} color="#4c8f83" />
          <h4>
            {queue.length === 0
              ? `No patients queued for ${selectedDate}`
              : "No patients match this filter"}
          </h4>
          <p>
            {queue.length === 0
              ? "Choose another date above or refresh when patients check in."
              : "Switch status filters or clear your search term."}
          </p>
        </section>
      ) : (
        <>
          {/* Desktop Table */}
          <article className="dash-panel doc-queue-desktop">
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Patient</th>
                    <th>Time</th>
                    <th>Visit Type</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQueue.map((apt) => (
                    <tr key={apt.id}>
                      <td>
                        <strong>{apt.tokenDisplay}</strong>
                      </td>
                      <td>
                        <div className="doc-patient-cell">
                          <strong>{apt.patientName}</strong>
                          <span>{apt.patientCode}</span>
                        </div>
                      </td>
                      <td>{formatTimeLabel(apt.appointmentTime)}</td>
                      <td>{apt.visitType || "Consultation"}</td>
                      <td>
                        <span
                          className={`doc-status ${getStatusClass(apt.status)}`}
                        >
                          {formatStatusLabel(apt.status)}
                        </span>
                      </td>
                      <td>{renderActions(apt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          {/* Mobile Stacked Cards */}
          <div className="doc-queue-mobile">
            {filteredQueue.map((apt) => (
              <article key={apt.id} className="doc-queue-card">
                <div className="doc-queue-card-top">
                  <div className="doc-patient-cell">
                    <strong>
                      {apt.tokenDisplay} · {apt.patientName}
                    </strong>
                    <span>{apt.patientCode}</span>
                  </div>
                  <span className={`doc-status ${getStatusClass(apt.status)}`}>
                    {formatStatusLabel(apt.status)}
                  </span>
                </div>

                <div className="doc-queue-card-meta">
                  <span>
                    <Clock3 size={13} /> {formatTimeLabel(apt.appointmentTime)}
                  </span>
                  <span>{apt.visitType || "Consultation"}</span>
                </div>

                {renderActions(apt)}
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export default ConsultationQueue;
