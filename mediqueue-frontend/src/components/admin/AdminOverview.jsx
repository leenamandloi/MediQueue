import {
  Activity,
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
  Stethoscope,
  Users,
  XCircle,
} from "lucide-react";
import {
  HorizontalDistChart,
  StatusDonut,
  TrendBarChart,
} from "./AdminCharts";

function AdminOverview({
  adminName,
  overview,
  appointmentsAnalytics,
  departmentMetrics,
  departmentsCount,
  isLoading,
  error,
  onRetry,
  onNavigate,
}) {
  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const trendData = (appointmentsAnalytics?.dailyTrends || []).map((point) => {
    const dt = new Date(`${point.date}T00:00:00`);
    const label = Number.isNaN(dt.getTime())
      ? point.date
      : dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return {
      date: point.date,
      label,
      count: point.total ?? 0,
    };
  });

  const statusSegments = [
    {
      label: "Completed",
      value: overview?.completedAppointments ?? 0,
      color: "#72b7a8",
    },
    {
      label: "Waiting",
      value: overview?.waitingPatients ?? 0,
      color: "#e9b96e",
    },
    {
      label: "Cancelled",
      value: overview?.cancelledAppointments ?? 0,
      color: "#b94a48",
    },
    {
      label: "No Show",
      value: overview?.noShowAppointments ?? 0,
      color: "#8ba3a2",
    },
  ];

  const deptDistItems = (departmentMetrics || []).map((d) => ({
    id: d.departmentId,
    label: d.departmentName,
    value: d.totalAppointments ?? 0,
  }));

  const metricValue = (val) => (isLoading ? "…" : val ?? 0);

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
            onClick={onRetry}
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      <section className="dash-welcome-card">
        <div>
          <h2>Welcome back, {adminName}</h2>
          <p>
            Hospital-wide monitoring across departments, staff, queues,
            appointments, and system configuration.
          </p>
          <div className="doc-hero-meta">
            <span>
              <CalendarDays size={13} /> {todayLabel}
            </span>
            <span>
              <Building2 size={13} /> {departmentsCount} active departments
            </span>
          </div>
        </div>
        <div className="dash-welcome-actions">
          <button
            type="button"
            className="dash-welcome-btn-light"
            onClick={() => onNavigate("queues")}
          >
            <Activity size={16} /> Queue Monitor
          </button>
          <button
            type="button"
            className="dash-welcome-btn-ghost"
            onClick={() => onNavigate("analytics")}
          >
            Analytics &amp; Reports
          </button>
        </div>
      </section>

      {/* 8 KPI Cards */}
      <section className="adm-stats-grid" aria-label="Hospital KPI overview">
        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Registered Patients</span>
            <span className="dash-stat-icon">
              <Users size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {metricValue(overview?.totalRegisteredPatients)}
          </div>
          <span className="dash-stat-note">Total patient profiles</span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Doctors</span>
            <span className="dash-stat-icon sage">
              <Stethoscope size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {metricValue(overview?.totalDoctors)}
          </div>
          <span className="dash-stat-note">Active medical staff</span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Receptionists</span>
            <span className="dash-stat-icon">
              <Users size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {metricValue(overview?.totalReceptionists)}
          </div>
          <span className="dash-stat-note">Front desk team</span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Active Departments</span>
            <span className="dash-stat-icon amber">
              <Building2 size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading ? "…" : departmentsCount}
          </div>
          <span className="dash-stat-note">Hospital wings</span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Today&apos;s Appointments</span>
            <span className="dash-stat-icon">
              <CalendarDays size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {metricValue(overview?.todayAppointments)}
          </div>
          <span className="dash-stat-note">
            Total all-time: {overview?.totalAppointments ?? 0}
          </span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Completed</span>
            <span className="dash-stat-icon sage">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {metricValue(overview?.completedAppointments)}
          </div>
          <span className="dash-stat-note">
            Rate: {overview?.completionRatePercent ?? 0}%
          </span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Waiting Patients</span>
            <span className="dash-stat-icon amber">
              <Clock3 size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {metricValue(overview?.waitingPatients)}
          </div>
          <span className="dash-stat-note">Checked in or waiting</span>
        </article>

        <article className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Cancelled / No Show</span>
            <span className="dash-stat-icon">
              <XCircle size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            {isLoading
              ? "…"
              : (overview?.cancelledAppointments ?? 0) +
                (overview?.noShowAppointments ?? 0)}
          </div>
          <span className="dash-stat-note">
            Cancel: {overview?.cancellationRatePercent ?? 0}% · No-show:{" "}
            {overview?.noShowRatePercent ?? 0}%
          </span>
        </article>
      </section>

      {/* Visual Analytics */}
      <section className="adm-charts-grid">
        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Appointment Trends (Last 30 Days)</h3>
            <span className="dash-panel-badge">30 Days</span>
          </div>
          {isLoading ? (
            <div className="mq-loading-panel" style={{ border: "none" }}>
              <Loader2 size={18} className="mq-spin" />
              <span>Loading trends...</span>
            </div>
          ) : (
            <TrendBarChart data={trendData} />
          )}
        </article>

        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Outcome Distribution</h3>
            <span className="dash-panel-badge">All-Time</span>
          </div>
          {isLoading ? (
            <div className="mq-loading-panel" style={{ border: "none" }}>
              <Loader2 size={18} className="mq-spin" />
              <span>Loading breakdown...</span>
            </div>
          ) : (
            <StatusDonut segments={statusSegments} totalLabel="Tracked" />
          )}
        </article>
      </section>

      <article className="dash-panel">
        <div className="dash-panel-header">
          <h3>Department-wise Appointments</h3>
          <button
            type="button"
            className="mq-btn mq-btn-mint mq-btn-sm"
            onClick={() => onNavigate("departments")}
          >
            Manage Departments <ArrowRight size={14} />
          </button>
        </div>
        {isLoading ? (
          <div className="mq-loading-panel" style={{ border: "none" }}>
            <Loader2 size={18} className="mq-spin" />
            <span>Loading department distribution...</span>
          </div>
        ) : (
          <HorizontalDistChart items={deptDistItems} tone="teal" />
        )}
      </article>
    </>
  );
}

export default AdminOverview;
