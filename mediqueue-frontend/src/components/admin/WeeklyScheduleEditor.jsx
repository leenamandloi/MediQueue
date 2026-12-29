import {
  WEEK_DAYS,
  buildDefaultDayRow,
} from "../../utils/scheduleHelpers";

function WeeklyScheduleEditor({ rows, onChange, disabled = false }) {
  const updateDay = (dayCode, patch) => {
    onChange(
      rows.map((row) =>
        row.dayOfWeek === dayCode ? { ...row, ...patch } : row
      )
    );
  };

  const handleToggleWorking = (row) => {
    if (disabled) return;
    const nextWorking = !row.workingDay;
    if (nextWorking && !row.morningStart && !row.morningEnd && !row.afternoonStart && !row.afternoonEnd) {
      updateDay(row.dayOfWeek, {
        ...buildDefaultDayRow(row.dayOfWeek),
        workingDay: true,
      });
      return;
    }
    updateDay(row.dayOfWeek, { workingDay: nextWorking });
  };

  const handleApplyMonToWeekdays = () => {
    if (disabled) return;
    const source =
      rows.find((r) => r.dayOfWeek === "MON" && r.workingDay) ||
      rows.find((r) => r.workingDay);
    if (!source) return;
    const weekdays = new Set(["MON", "TUE", "WED", "THU", "FRI"]);
    onChange(
      rows.map((row) =>
        weekdays.has(row.dayOfWeek)
          ? {
              ...row,
              workingDay: true,
              morningStart: source.morningStart,
              morningEnd: source.morningEnd,
              afternoonStart: source.afternoonStart,
              afternoonEnd: source.afternoonEnd,
            }
          : row
      )
    );
  };

  const hasAnyWorking = rows.some((r) => r.workingDay);

  return (
    <div className="adm-sched-wrap">
      <div className="adm-sched-head">
        <div>
          <strong>Weekly Schedule</strong>
          <p>
            Select working days and session hours. Gap between morning end and
            afternoon start acts as the break window.
          </p>
        </div>
        {hasAnyWorking && (
          <button
            type="button"
            className="mq-btn mq-btn-secondary mq-btn-sm"
            disabled={disabled}
            onClick={handleApplyMonToWeekdays}
          >
            Copy to Mon–Fri
          </button>
        )}
      </div>

      <div className="adm-sched-list">
        {WEEK_DAYS.map(({ code, label }) => {
          const row =
            rows.find((r) => r.dayOfWeek === code) || {
              dayOfWeek: code,
              workingDay: false,
              morningStart: "",
              morningEnd: "",
              afternoonStart: "",
              afternoonEnd: "",
            };
          return (
            <div
              key={code}
              className={`adm-sched-row${row.workingDay ? " active" : ""}`}
            >
              <label className="adm-sched-day">
                <input
                  type="checkbox"
                  checked={Boolean(row.workingDay)}
                  disabled={disabled}
                  onChange={() => handleToggleWorking(row)}
                />
                <span>{label}</span>
              </label>

              {row.workingDay ? (
                <div className="adm-sched-times">
                  <div className="adm-sched-session">
                    <small>Morning</small>
                    <input
                      type="time"
                      className="mq-input adm-time-input"
                      aria-label={`${label} morning start`}
                      disabled={disabled}
                      value={row.morningStart}
                      onChange={(e) =>
                        updateDay(code, { morningStart: e.target.value })
                      }
                    />
                    <span>–</span>
                    <input
                      type="time"
                      className="mq-input adm-time-input"
                      aria-label={`${label} morning end`}
                      disabled={disabled}
                      value={row.morningEnd}
                      onChange={(e) =>
                        updateDay(code, { morningEnd: e.target.value })
                      }
                    />
                  </div>

                  <div className="adm-sched-session">
                    <small>Afternoon</small>
                    <input
                      type="time"
                      className="mq-input adm-time-input"
                      aria-label={`${label} afternoon start`}
                      disabled={disabled}
                      value={row.afternoonStart}
                      onChange={(e) =>
                        updateDay(code, { afternoonStart: e.target.value })
                      }
                    />
                    <span>–</span>
                    <input
                      type="time"
                      className="mq-input adm-time-input"
                      aria-label={`${label} afternoon end`}
                      disabled={disabled}
                      value={row.afternoonEnd}
                      onChange={(e) =>
                        updateDay(code, { afternoonEnd: e.target.value })
                      }
                    />
                  </div>
                </div>
              ) : (
                <span className="adm-sched-off">Not working</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default WeeklyScheduleEditor;
