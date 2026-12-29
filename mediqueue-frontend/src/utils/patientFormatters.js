// Pure formatting and schedule helpers for the API-backed Patient Dashboard.
// Contains no demo records and does not access localStorage.

import { formatINR } from "./currency";

export const VISIT_TYPES = [
  "New Consultation",
  "Follow-up Visit",
  "Report Review",
  "Routine Checkup",
];

const STATUS_LABEL_MAP = {
  SCHEDULED: "Scheduled",
  CHECKED_IN: "Checked In",
  WAITING: "Waiting",
  CALLED: "Called",
  IN_CONSULTATION: "In Consultation",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No Show",
};

const AVATAR_TONES = ["teal", "sage", "amber", "slate"];
const DAY_CODES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export const ACTIVE_STATUSES = [
  "SCHEDULED",
  "CHECKED_IN",
  "WAITING",
  "CALLED",
  "IN_CONSULTATION",
];

export const CANCELLABLE_STATUSES = [
  "SCHEDULED",
  "CHECKED_IN",
  "WAITING",
  "CALLED",
];

export const TERMINAL_STATUSES = ["COMPLETED", "CANCELLED", "NO_SHOW"];

export function formatStatusLabel(status) {
  if (!status) return "Unknown";
  return STATUS_LABEL_MAP[status] || String(status).replace(/_/g, " ");
}

export function getStatusClass(status) {
  return String(status || "")
    .toLowerCase()
    .replace(/_/g, "-");
}

export function isUpcomingStatus(status) {
  return ACTIVE_STATUSES.includes(status);
}

export function isCancellableStatus(status) {
  return CANCELLABLE_STATUSES.includes(status);
}

export function isTerminalStatus(status) {
  return TERMINAL_STATUSES.includes(status);
}

export function formatBookingSource(source) {
  switch (source) {
    case "PATIENT_PORTAL":
      return "Patient Portal";
    case "WALK_IN":
      return "Walk-In";
    case "RECEPTIONIST":
      return "Front Desk";
    default:
      return source ? String(source).replace(/_/g, " ") : "—";
  }
}

export function formatSessionType(session) {
  switch (session) {
    case "MORNING":
      return "Morning";
    case "AFTERNOON":
      return "Afternoon";
    case "EVENING":
      return "Evening";
    default:
      return session ? String(session).replace(/_/g, " ") : "—";
  }
}

export function formatFee(amount) {
  return formatINR(amount);
}

export function formatAvailabilityStatus(status) {
  switch (status) {
    case "AVAILABLE":
      return "Available";
    case "UNAVAILABLE":
      return "Unavailable";
    default:
      return status ? String(status).replace(/_/g, " ") : "Unknown";
  }
}

export function getInitials(fullName) {
  const cleaned = String(fullName || "")
    .replace(/^Dr\.?\s+/i, "")
    .trim();
  if (!cleaned) return "DR";
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getDoctorTone(index) {
  return AVATAR_TONES[index % AVATAR_TONES.length];
}

export function toLocalIsoDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getUpcomingDateOptions(days = 7) {
  const today = new Date();
  const options = [];
  for (let i = 0; i < days; i += 1) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const iso = toLocalIsoDate(dt);
    const shortLabel =
      i === 0
        ? "Today"
        : i === 1
          ? "Tomorrow"
          : dt.toLocaleDateString("en-US", { weekday: "short" });
    options.push({
      iso,
      dayCode: DAY_CODES[dt.getDay()],
      shortLabel,
      dayNumber: dt.getDate(),
      month: dt.toLocaleDateString("en-US", { month: "short" }),
    });
  }
  return options;
}

export function getDayOfWeekCode(isoDate) {
  if (!isoDate) return null;
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return DAY_CODES[dt.getDay()];
}

export function formatAppointmentDate(isoDate) {
  if (!isoDate) return "—";
  const [y, m, d] = String(isoDate).split("-").map(Number);
  if (!y || !m || !d) return String(isoDate);
  const dt = new Date(y, m - 1, d);
  const today = new Date();
  const todayIso = toLocalIsoDate(today);
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const tomorrowIso = toLocalIsoDate(tomorrow);

  if (isoDate === todayIso) return "Today";
  if (isoDate === tomorrowIso) return "Tomorrow";
  return dt.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatTimeLabel(timeValue) {
  if (!timeValue) return "—";
  const parts = String(timeValue).split(":");
  const h = Number(parts[0]);
  const m = Number(parts[1] || 0);
  if (Number.isNaN(h) || Number.isNaN(m)) return String(timeValue);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatDateTimeLabel(isoDateTime) {
  if (!isoDateTime) return "—";
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) return String(isoDateTime);
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatRelativeTime(isoInstant) {
  if (!isoInstant) return "";
  const parsed = new Date(isoInstant);
  if (Number.isNaN(parsed.getTime())) return "";
  const diffSec = Math.floor((Date.now() - parsed.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function parseTimeToMinutes(timeStr) {
  if (!timeStr) return null;
  const parts = String(timeStr).split(":");
  const h = Number(parts[0]);
  const m = Number(parts[1] || 0);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function minutesToLocalTime(totalMinutes) {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const m = String(totalMinutes % 60).padStart(2, "0");
  return `${h}:${m}:00`;
}

function generateWindowSlots(startStr, endStr, stepMinutes, minMinuteAllowed) {
  const start = parseTimeToMinutes(startStr);
  const end = parseTimeToMinutes(endStr);
  if (start === null || end === null || end <= start) return [];

  const slots = [];
  for (let mins = start; mins < end; mins += stepMinutes) {
    const value = minutesToLocalTime(mins);
    slots.push({
      value,
      label: formatTimeLabel(value),
      isPast: minMinuteAllowed !== null && mins <= minMinuteAllowed,
    });
  }
  return slots;
}

// Builds bookable time slots strictly from the doctor's real backend weeklySchedule.
// Returns empty arrays when the doctor has no scheduled working hours for the selected date.
export function buildSlotsFromAvailability(availability, isoDate) {
  if (!availability || !Array.isArray(availability.weeklySchedule)) {
    return {
      isWorkingDay: false,
      morningSlots: [],
      afternoonSlots: [],
      note: "No schedule information returned by the server.",
    };
  }

  const dayCode = getDayOfWeekCode(isoDate);
  const entry = availability.weeklySchedule.find(
    (slot) => slot.dayOfWeek === dayCode
  );

  if (!entry || entry.workingDay === false) {
    return {
      isWorkingDay: false,
      morningSlots: [],
      afternoonSlots: [],
      note: `Doctor does not have scheduled hours on ${dayCode}.`,
    };
  }

  const rawStep = Number(entry.slotDurationMinutes) || 30;
  // Keep button grids clean and scannable while staying strictly inside backend hours.
  const stepMinutes = rawStep >= 20 ? rawStep : 30;

  const todayIso = toLocalIsoDate(new Date());
  const minMinuteAllowed =
    isoDate === todayIso
      ? new Date().getHours() * 60 + new Date().getMinutes()
      : null;

  const morningSlots = generateWindowSlots(
    entry.morningStart,
    entry.morningEnd,
    stepMinutes,
    minMinuteAllowed
  );
  const afternoonSlots = generateWindowSlots(
    entry.afternoonStart,
    entry.afternoonEnd,
    stepMinutes,
    minMinuteAllowed
  );

  return {
    isWorkingDay: true,
    morningSlots,
    afternoonSlots,
    slotStepMinutes: stepMinutes,
    note: null,
  };
}
