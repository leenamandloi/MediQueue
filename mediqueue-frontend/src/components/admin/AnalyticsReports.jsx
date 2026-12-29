import { useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  Download,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import {
  getAppointmentsAnalytics,
  getDepartmentAnalytics,
  getDoctorAnalytics,
} from "../../services/adminService";
import { toLocalIsoDate } from "../../utils/patientFormatters";
import {
  HorizontalDistChart,
  StatusDonut,
  TrendBarChart,
} from "./AdminCharts";

function getRangeDates(rangeKey) {
  const today = new Date();
  const end = toLocalIsoDate(today);
  if (rangeKey === "today") {
    return { startDate: end, endDate: end };
  }
  const daysBack = rangeKey === "7d" ? 6 : 29;
  const startDt = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - daysBack
  );
  return { startDate: toLocalIsoDate(startDt), endDate: end };
}

function AnalyticsReports({ onNotify }) {
  const [range, setRange] = useState("30d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const [aptAnalytics, setAptAnalytics] = useState(null);
  const [deptMetrics, setDeptMetrics] = useState([]);
  const [doctorMetrics, setDoctorMetrics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      const rangeDates =
        range === "custom"
          ? {
              startDate: customStart || undefined,
              endDate: customEnd || undefined,
            }
          : getRangeDates(range);

      try {
        const [aptRes, deptRes, docRes] = await Promise.all([
          getAppointmentsAnalytics(rangeDates),
          getDepartmentAnalytics(rangeDates),
          getDoctorAnalytics(rangeDates),
        ]);
        if (!active) return;
        setAptAnalytics(aptRes);
        setDeptMetrics(deptRes);
        setDoctorMetrics(docRes);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err, "Unable to load analytics."));
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [range, customStart, customEnd, reloadTick]);

  const trendData = (aptAnalytics?.dailyTrends || []).map((pt) => {
    const dt = new Date(`${pt.date}T00:00:00`);
    const label = Number.isNaN(dt.getTime())
      ? pt.date
      : dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return { date: pt.date, label, count: pt.total ?? 0 };
  });

  const statusSegments = [
    {
      label: "Completed",
      value: aptAnalytics?.completedAppointments ?? 0,
      color: "#72b7a8",
    },
    {
      label: "Cancelled",
      value: aptAnalytics?.cancelledAppointments ?? 0,
      color: "#b94a48",
    },
    {
      label: "No Show",
      value: aptAnalytics?.noShowAppointments ?? 0,
      color: "#8ba3a2",
    },
  ];

  const handleExportCsv = () => {
    const trends = aptAnalytics?.dailyTrends || [];
    if (!trends.length) {
      onNotify("No analytics rows to export for this range.");
      return;
    }
    const header = "Date,Total,Completed,Cancelled,NoShow";
    const lines = trends.map(
      (r) => `${r.date},${r.total},${r.completed},${r.cancelled},${r.noShow}`
    );
    const blob = new Blob([[header, ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mediqueue-analytics-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${trends.length} daily trend rows to CSV.`);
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
            <h3>Analytics &amp; Reports</h3>
            <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
              Hospital-wide appointment, department, and doctor workload reports.
            </p>
          </div>
          <button
            type="button"
            className="mq-btn mq-btn-secondary mq-btn-sm"
            onClick={handleExportCsv}
          >
            <Download size={14} /> Export CSV
          </button>
        </div>

        <div className="mq-filter-toolbar">
          <div className="mq-chip-row">
            {[
              { id: "today", label: "Today" },
              { id: "7d", label: "Last 7 Days" },
              { id: "30d", label: "Last 30 Days" },
              { id: "custom", label: "Custom Range" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`mq-chip${range === item.id ? " active" : ""}`}
                onClick={() => {
                  setIsLoading(true);
                  setRange(item.id);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {range === "custom" && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <input
                type="date"
                aria-label="Start date"
                className="mq-input"
                style={{ width: "auto" }}
                value={customStart}
                onChange={(e) => {
                  setIsLoading(true);
                  setCustomStart(e.target.value);
                }}
              />
              <input
                type="date"
                aria-label="End date"
                className="mq-input"
                style={{ width: "auto" }}
                value={customEnd}
                onChange={(e) => {
                  setIsLoading(true);
                  setCustomEnd(e.target.value);
                }}
              />
            </div>
          )}
        </div>
      </article>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading analytics reports...</span>
        </div>
      ) : (
        <>
          <section className="adm-stats-grid" aria-label="Range metrics">
            <article className="dash-stat-card">
              <div className="dash-stat-top">
                <span className="dash-stat-label">Total Appointments</span>
                <span className="dash-stat-icon">
                  <BarChart3 size={18} />
                </span>
              </div>
              <div className="dash-stat-value">
                {aptAnalytics?.totalAppointments ?? 0}
              </div>
              <span className="dash-stat-note">
                {aptAnalytics?.startDate} → {aptAnalytics?.endDate}
              </span>
            </article>

            <article className="dash-stat-card">
              <div className="dash-stat-top">
                <span className="dash-stat-label">Completed</span>
              </div>
              <div className="dash-stat-value">
                {aptAnalytics?.completedAppointments ?? 0}
              </div>
              <span className="dash-stat-note">
                Rate: {aptAnalytics?.completionRatePercent ?? 0}%
              </span>
            </article>

            <article className="dash-stat-card">
              <div className="dash-stat-top">
                <span className="dash-stat-label">Cancelled</span>
              </div>
              <div className="dash-stat-value">
                {aptAnalytics?.cancelledAppointments ?? 0}
              </div>
              <span className="dash-stat-note">
                Rate: {aptAnalytics?.cancellationRatePercent ?? 0}%
              </span>
            </article>

            <article className="dash-stat-card">
              <div className="dash-stat-top">
                <span className="dash-stat-label">No Shows</span>
              </div>
              <div className="dash-stat-value">
                {aptAnalytics?.noShowAppointments ?? 0}
              </div>
              <span className="dash-stat-note">In selected range</span>
            </article>
          </section>

          <section className="adm-charts-grid">
            <article className="dash-panel">
              <div className="dash-panel-header">
                <h3>Daily Appointment Trend</h3>
                <span className="dash-panel-badge">Summary</span>
              </div>
              <TrendBarChart data={trendData} />
            </article>

            <article className="dash-panel">
              <div className="dash-panel-header">
                <h3>Outcome Split</h3>
                <span className="dash-panel-badge">Range</span>
              </div>
              <StatusDonut segments={statusSegments} totalLabel="Outcomes" />
            </article>
          </section>

          <section className="dash-panels-grid">
            <article className="dash-panel">
              <div className="dash-panel-header">
                <h3>Department-wise Appointments</h3>
              </div>
              <HorizontalDistChart
                items={deptMetrics.map((d) => ({
                  id: d.departmentId,
                  label: d.departmentName,
                  value: d.totalAppointments ?? 0,
                }))}
                tone="teal"
              />
            </article>

            <article className="dash-panel">
              <div className="dash-panel-header">
                <h3>Doctor Workload (Consultations)</h3>
              </div>
              <HorizontalDistChart
                items={doctorMetrics.map((d) => ({
                  id: d.doctorId,
                  label: `${d.doctorName} (${d.departmentName})`,
                  value: d.totalAppointments ?? 0,
                }))}
                tone="sage"
              />
            </article>
          </section>
        </>
      )}
    </>
  );
}

export default AnalyticsReports;
