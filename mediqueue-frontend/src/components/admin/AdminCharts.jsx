// Lightweight accessible SVG/CSS charts matching the MediQueue palette.
// Zero third-party charting dependencies.

export function TrendBarChart({ data = [] }) {
  if (!data.length) {
    return (
      <p style={{ fontSize: 13, color: "#82918e", padding: "24px 0" }}>
        No demo appointment records in this date range.
      </p>
    );
  }
  const maxVal = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="adm-bar-chart" role="img" aria-label="Daily appointment trends">
      {data.map((item) => {
        const heightPct = Math.max(10, Math.round((item.count / maxVal) * 100));
        return (
          <div key={item.date} className="adm-bar-col" title={`${item.date}: ${item.count}`}>
            <span className="adm-bar-count">{item.count}</span>
            <div
              className="adm-bar-fill"
              style={{ height: `${heightPct}%` }}
            />
            <span className="adm-bar-label">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function StatusDonut({ segments = [], totalLabel = "Total" }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const computed = segments.reduce(
    (acc, seg) => {
      const length = total > 0 ? (seg.value / total) * circumference : 0;
      const offset = acc.running;
      acc.items.push({ ...seg, length, offset });
      acc.running += length;
      return acc;
    },
    { items: [], running: 0 }
  ).items;

  return (
    <div className="adm-donut-wrap">
      <svg
        className="adm-donut-svg"
        viewBox="0 0 152 152"
        role="img"
        aria-label="Queue status distribution"
      >
        <circle
          cx="76"
          cy="76"
          r={radius}
          fill="none"
          stroke="#e8f0ed"
          strokeWidth="18"
        />
        {total > 0 &&
          computed.map((seg) => (
            <circle
              key={seg.label}
              cx="76"
              cy="76"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="18"
              strokeDasharray={`${seg.length} ${circumference}`}
              strokeDashoffset={-seg.offset}
              transform="rotate(-90 76 76)"
            />
          ))}
        <text
          x="76"
          y="72"
          textAnchor="middle"
          fontSize="24"
          fontWeight="800"
          fill="#173f46"
        >
          {total}
        </text>
        <text
          x="76"
          y="91"
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          fill="#627473"
        >
          {totalLabel}
        </text>
      </svg>

      <div className="adm-donut-legend">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div key={seg.label} className="adm-legend-row">
              <span className="adm-legend-label">
                <span
                  className="adm-legend-swatch"
                  style={{ background: seg.color }}
                />
                {seg.label}
              </span>
              <strong style={{ color: "#173f46" }}>
                {seg.value} ({pct}%)
              </strong>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalDistChart({ items = [], tone = "sage", suffix = "" }) {
  if (!items.length) {
    return (
      <p style={{ fontSize: 13, color: "#82918e", padding: "12px 0" }}>
        No data available for this range.
      </p>
    );
  }
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="adm-hbar-list">
      {items.map((item) => {
        const pct = item.value > 0 ? Math.max(6, Math.round((item.value / maxVal) * 100)) : 0;
        return (
          <div key={item.id || item.label} className="adm-hbar-row">
            <div className="adm-hbar-top">
              <span>{item.label}</span>
              <span>
                {item.value}
                {suffix}
              </span>
            </div>
            <div className="adm-hbar-track">
              <div
                className={`adm-hbar-fill ${tone}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
