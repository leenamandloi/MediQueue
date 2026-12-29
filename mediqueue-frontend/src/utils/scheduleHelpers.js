export const WEEK_DAYS = [
  { code: "MON", label: "Monday" },
  { code: "TUE", label: "Tuesday" },
  { code: "WED", label: "Wednesday" },
  { code: "THU", label: "Thursday" },
  { code: "FRI", label: "Friday" },
  { code: "SAT", label: "Saturday" },
  { code: "SUN", label: "Sunday" },
];

function toInputTime(value) {
  if (!value) return "";
  return String(value).slice(0, 5);
}

export function buildDefaultDayRow(code) {
  return {
    dayOfWeek: code,
    workingDay: true,
    morningStart: "09:00",
    morningEnd: "12:00",
    afternoonStart: "13:30",
    afternoonEnd: "17:00",
  };
}

export function buildEmptyScheduleRows() {
  return WEEK_DAYS.map(({ code }) => ({
    dayOfWeek: code,
    workingDay: false,
    morningStart: "",
    morningEnd: "",
    afternoonStart: "",
    afternoonEnd: "",
  }));
}

export function hydrateScheduleRows(weeklySchedule = []) {
  const byDay = new Map(
    (Array.isArray(weeklySchedule) ? weeklySchedule : []).map((slot) => [
      slot.dayOfWeek,
      slot,
    ])
  );
  return WEEK_DAYS.map(({ code }) => {
    const existing = byDay.get(code);
    if (!existing || existing.workingDay === false) {
      return {
        dayOfWeek: code,
        workingDay: false,
        morningStart: "",
        morningEnd: "",
        afternoonStart: "",
        afternoonEnd: "",
      };
    }
    return {
      dayOfWeek: code,
      workingDay: true,
      morningStart: toInputTime(existing.morningStart),
      morningEnd: toInputTime(existing.morningEnd),
      afternoonStart: toInputTime(existing.afternoonStart),
      afternoonEnd: toInputTime(existing.afternoonEnd),
    };
  });
}

export function validateScheduleRows(rows) {
  for (const row of rows) {
    if (!row.workingDay) continue;
    const hasMorning = Boolean(row.morningStart || row.morningEnd);
    const hasAfternoon = Boolean(row.afternoonStart || row.afternoonEnd);
    if (!hasMorning && !hasAfternoon) {
      return `Please set morning or afternoon hours for ${row.dayOfWeek}.`;
    }
    if (hasMorning) {
      if (!row.morningStart || !row.morningEnd) {
        return `Both start and end times are required for the morning session on ${row.dayOfWeek}.`;
      }
      if (row.morningStart >= row.morningEnd) {
        return `Morning start time must be before end time on ${row.dayOfWeek}.`;
      }
    }
    if (hasAfternoon) {
      if (!row.afternoonStart || !row.afternoonEnd) {
        return `Both start and end times are required for the afternoon session on ${row.dayOfWeek}.`;
      }
      if (row.afternoonStart >= row.afternoonEnd) {
        return `Afternoon start time must be before end time on ${row.dayOfWeek}.`;
      }
    }
    if (hasMorning && hasAfternoon && row.afternoonStart < row.morningEnd) {
      return `Morning and afternoon sessions must not overlap on ${row.dayOfWeek}.`;
    }
  }
  return "";
}

export function serializeScheduleRows(rows, slotDurationMinutes) {
  const duration = Number(slotDurationMinutes);
  const safeDuration =
    Number.isFinite(duration) && duration >= 5 && duration <= 120
      ? duration
      : 10;

  return rows
    .filter((row) => row.workingDay)
    .map((row) => ({
      dayOfWeek: row.dayOfWeek,
      morningStart: row.morningStart || null,
      morningEnd: row.morningEnd || null,
      afternoonStart: row.afternoonStart || null,
      afternoonEnd: row.afternoonEnd || null,
      slotDurationMinutes: safeDuration,
      workingDay: true,
    }));
}
