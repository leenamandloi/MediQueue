// Fictional demo data and state helpers for the Doctor Dashboard.
// Reuses Dr. Maya Sharma's identity and the exact Cardiology token format (A-xxx)
// from patientDemoData.js so both dashboards share one consistent data model.
// Stored locally in localStorage until Spring Boot REST APIs + MySQL are connected.

import {
  DEPARTMENTS,
  DOCTORS,
  TIME_SLOT_GROUPS,
  formatAppointmentDate,
  formatIsoDate,
  getUpcomingDateOptions,
} from "./patientDemoData";

export const DOCTOR_STORAGE_KEY = "mediqueue_doctor_demo_v1";

const BASE_DOCTOR =
  DOCTORS.find((doc) => doc.id === "doc-maya") || DOCTORS[0];
const BASE_DEPARTMENT =
  DEPARTMENTS.find((dept) => dept.id === BASE_DOCTOR.departmentId) ||
  DEPARTMENTS[1];

export const DOCTOR_PROFILE = {
  id: BASE_DOCTOR.id,
  name: BASE_DOCTOR.name,
  initials: BASE_DOCTOR.initials,
  title: BASE_DOCTOR.title,
  departmentId: BASE_DOCTOR.departmentId,
  department: BASE_DOCTOR.department,
  room: BASE_DOCTOR.room,
  floor: BASE_DEPARTMENT?.floor || "2nd Floor · Wing A",
  experience: BASE_DOCTOR.experience,
  rating: BASE_DOCTOR.rating,
  licenseDemo: "MQ-CARD-204 (Demo)",
};

export const QUEUE_STATUSES = [
  "Scheduled",
  "Checked In",
  "Waiting",
  "Called",
  "In Consultation",
  "Completed",
  "No Show",
];

export const WORKING_DAYS_LIST = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
];

export const MORNING_SLOTS = TIME_SLOT_GROUPS[0].slots;
export const AFTERNOON_SLOTS = TIME_SLOT_GROUPS[1].slots;

export const ELIGIBLE_CALL_STATUSES = ["Waiting", "Checked In"];

export function getStatusCssKey(status = "") {
  return status.toLowerCase().replace(/\s+/g, "-");
}

export function canCallPatient(appointment, allAppointments = []) {
  if (!ELIGIBLE_CALL_STATUSES.includes(appointment.status)) {
    return {
      allowed: false,
      reason: `Only Waiting or Checked In patients can be called (current: ${appointment.status}).`,
    };
  }
  const active = allAppointments.find(
    (apt) =>
      apt.date === appointment.date &&
      (apt.status === "Called" || apt.status === "In Consultation") &&
      apt.id !== appointment.id
  );
  if (active) {
    return {
      allowed: false,
      reason: `Finish or mark No Show for ${active.patientName} (${active.token}) before calling another patient.`,
    };
  }
  return { allowed: true, reason: "" };
}

export function canStartConsultation(appointment) {
  if (appointment.status !== "Called") {
    return {
      allowed: false,
      reason:
        "Patient must be Called before starting a consultation.",
    };
  }
  return { allowed: true, reason: "" };
}

export function canCompleteConsultation(appointment) {
  if (appointment.status !== "In Consultation") {
    return {
      allowed: false,
      reason:
        "Start the consultation before marking it Completed.",
    };
  }
  return { allowed: true, reason: "" };
}

export function canMarkNoShow(appointment) {
  const allowedStatuses = ["Scheduled", "Checked In", "Waiting", "Called"];
  if (!allowedStatuses.includes(appointment.status)) {
    return {
      allowed: false,
      reason: `Cannot mark a ${appointment.status} appointment as No Show.`,
    };
  }
  return { allowed: true, reason: "" };
}

export function getNextEligiblePatient(appointments, dateIso) {
  return appointments
    .filter(
      (apt) =>
        apt.date === dateIso && ELIGIBLE_CALL_STATUSES.includes(apt.status)
    )
    .sort(
      (a, b) => (a.queue?.tokenNumber || 999) - (b.queue?.tokenNumber || 999)
    )[0] || null;
}

export function formatCurrentTimeLabel() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatSlotTimeTo12h(time24) {
  if (!time24 || !time24.includes(":")) return time24;
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${mStr} ${period}`;
}

export function buildInitialDoctorState() {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const dayAfter = new Date(today);
  dayAfter.setDate(today.getDate() + 2);
  const inThreeDays = new Date(today);
  inThreeDays.setDate(today.getDate() + 3);

  const todayIso = formatIsoDate(today);
  const tomorrowIso = formatIsoDate(tomorrow);
  const dayAfterIso = formatIsoDate(dayAfter);
  const inThreeDaysIso = formatIsoDate(inThreeDays);

  const baseFields = {
    doctorId: DOCTOR_PROFILE.id,
    doctorName: DOCTOR_PROFILE.name,
    departmentId: DOCTOR_PROFILE.departmentId,
    department: DOCTOR_PROFILE.department,
    room: DOCTOR_PROFILE.room,
    floor: DOCTOR_PROFILE.floor,
  };

  return {
    appointments: [
      {
        ...baseFields,
        id: "doc-apt-021",
        token: "A-021",
        patientName: "Rohan Deshmukh",
        patientAge: 49,
        patientGender: "Male",
        date: todayIso,
        time: "09:00 AM",
        session: "Morning",
        visitType: "Follow-up Visit",
        reason: "Post-medication blood pressure review",
        status: "Completed",
        durationMinutes: 9,
        consultationStartTime: "09:02 AM",
        completedAt: "09:11 AM",
        queue: { prefix: "A", tokenNumber: 21, checkedInAt: "08:50 AM" },
        notes: {
          chiefComplaint: "Mild morning headaches over past week (demo).",
          observations: "BP reading recorded within acceptable follow-up range (fictional).",
          diagnosis: "Essential hypertension — stable on demo plan.",
          prescriptionNotes: "Continue current demo maintenance schedule; limit sodium intake.",
          followUp: "Review in 4 weeks with home reading log.",
          savedAt: "09:11 AM",
          isDraft: false,
        },
      },
      {
        ...baseFields,
        id: "doc-apt-022",
        token: "A-022",
        patientName: "Ananya Krishnan",
        patientAge: 34,
        patientGender: "Female",
        date: todayIso,
        time: "09:30 AM",
        session: "Morning",
        visitType: "Report Review",
        reason: "Routine lipid panel and ECG printout review",
        status: "Completed",
        durationMinutes: 7,
        consultationStartTime: "09:28 AM",
        completedAt: "09:35 AM",
        queue: { prefix: "A", tokenNumber: 22, checkedInAt: "09:18 AM" },
        notes: {
          chiefComplaint: "Follow-up to review routine preventive lab panel (demo).",
          observations: "Resting heart rate normal; demo ECG rhythm regular.",
          diagnosis: "Preventive screening — no acute concerns noted.",
          prescriptionNotes: "No medication prescribed. Hydration and light cardio advised.",
          followUp: "Annual wellness check in 12 months.",
          savedAt: "09:35 AM",
          isDraft: false,
        },
      },
      {
        ...baseFields,
        id: "doc-apt-023",
        token: "A-023",
        patientName: "Kabir Malhotra",
        patientAge: 58,
        patientGender: "Male",
        date: todayIso,
        time: "10:00 AM",
        session: "Morning",
        visitType: "New Consultation",
        reason: "Occasional palpitations after brisk walking",
        status: "Waiting",
        durationMinutes: null,
        consultationStartTime: null,
        completedAt: null,
        queue: { prefix: "A", tokenNumber: 23, checkedInAt: "09:47 AM" },
        notes: null,
      },
      {
        ...baseFields,
        id: "apt-1001",
        token: "A-024",
        patientName: "Aarav Verma",
        patientAge: 32,
        patientGender: "Male",
        date: todayIso,
        time: "10:30 AM",
        session: "Morning",
        visitType: "Follow-up Visit",
        reason: "Routine blood pressure check & ECG review",
        status: "Checked In",
        durationMinutes: null,
        consultationStartTime: null,
        completedAt: null,
        queue: { prefix: "A", tokenNumber: 24, checkedInAt: "10:05 AM" },
        notes: null,
      },
      {
        ...baseFields,
        id: "doc-apt-025",
        token: "A-025",
        patientName: "Meera Nair",
        patientAge: 41,
        patientGender: "Female",
        date: todayIso,
        time: "11:00 AM",
        session: "Morning",
        visitType: "Routine Checkup",
        reason: "Annual heart health consultation",
        status: "Waiting",
        durationMinutes: null,
        consultationStartTime: null,
        completedAt: null,
        queue: { prefix: "A", tokenNumber: 25, checkedInAt: "10:42 AM" },
        notes: null,
      },
      {
        ...baseFields,
        id: "doc-apt-026",
        token: "A-026",
        patientName: "Vikram Sethi",
        patientAge: 52,
        patientGender: "Male",
        date: todayIso,
        time: "01:30 PM",
        session: "Afternoon",
        visitType: "Report Review",
        reason: "Follow-up stress test summary discussion",
        status: "Scheduled",
        durationMinutes: null,
        consultationStartTime: null,
        completedAt: null,
        queue: { prefix: "A", tokenNumber: 26, checkedInAt: null },
        notes: null,
      },
      {
        ...baseFields,
        id: "doc-apt-027",
        token: "A-027",
        patientName: "Ishita Banerjee",
        patientAge: 29,
        patientGender: "Female",
        date: todayIso,
        time: "02:30 PM",
        session: "Afternoon",
        visitType: "New Consultation",
        reason: "Mild shortness of breath during morning jogs",
        status: "Scheduled",
        durationMinutes: null,
        consultationStartTime: null,
        completedAt: null,
        queue: { prefix: "A", tokenNumber: 27, checkedInAt: null },
        notes: null,
      },
      // Tomorrow appointments
      {
        ...baseFields,
        id: "doc-apt-101",
        token: "A-031",
        patientName: "Devansh Rao",
        patientAge: 46,
        patientGender: "Male",
        date: tomorrowIso,
        time: "09:30 AM",
        session: "Morning",
        visitType: "Follow-up Visit",
        reason: "Quarterly blood pressure trend review",
        status: "Scheduled",
        durationMinutes: null,
        consultationStartTime: null,
        completedAt: null,
        queue: { prefix: "A", tokenNumber: 31, checkedInAt: null },
        notes: null,
      },
      {
        ...baseFields,
        id: "doc-apt-102",
        token: "A-032",
        patientName: "Sana Qureshi",
        patientAge: 37,
        patientGender: "Female",
        date: tomorrowIso,
        time: "11:00 AM",
        session: "Morning",
        visitType: "New Consultation",
        reason: "Preventive cardiology screening",
        status: "Scheduled",
        durationMinutes: null,
        consultationStartTime: null,
        completedAt: null,
        queue: { prefix: "A", tokenNumber: 32, checkedInAt: null },
        notes: null,
      },
      {
        ...baseFields,
        id: "doc-apt-103",
        token: "A-033",
        patientName: "Nikhil Joshi",
        patientAge: 61,
        patientGender: "Male",
        date: tomorrowIso,
        time: "02:00 PM",
        session: "Afternoon",
        visitType: "Report Review",
        reason: "Lipid profile follow-up discussion",
        status: "Scheduled",
        durationMinutes: null,
        consultationStartTime: null,
        completedAt: null,
        queue: { prefix: "A", tokenNumber: 33, checkedInAt: null },
        notes: null,
      },
      // Upcoming appointments
      {
        ...baseFields,
        id: "doc-apt-201",
        token: "A-041",
        patientName: "Priyanka Menon",
        patientAge: 44,
        patientGender: "Female",
        date: dayAfterIso,
        time: "10:00 AM",
        session: "Morning",
        visitType: "Routine Checkup",
        reason: "Annual cardiovascular wellness review",
        status: "Scheduled",
        durationMinutes: null,
        consultationStartTime: null,
        completedAt: null,
        queue: { prefix: "A", tokenNumber: 41, checkedInAt: null },
        notes: null,
      },
      {
        ...baseFields,
        id: "doc-apt-202",
        token: "A-042",
        patientName: "Siddharth Kapoor",
        patientAge: 55,
        patientGender: "Male",
        date: inThreeDaysIso,
        time: "03:00 PM",
        session: "Afternoon",
        visitType: "Follow-up Visit",
        reason: "Lifestyle progress check and ECG review",
        status: "Scheduled",
        durationMinutes: null,
        consultationStartTime: null,
        completedAt: null,
        queue: { prefix: "A", tokenNumber: 42, checkedInAt: null },
        notes: null,
      },
    ],
    activeConsultationId: null,
    blockedSlots: {
      [todayIso]: ["11:30 AM"],
      [tomorrowIso]: ["03:30 PM"],
    },
    availability: {
      status: "Available",
      acceptingAppointments: true,
      workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      morningStart: "09:00",
      morningEnd: "12:00",
      afternoonStart: "13:30",
      afternoonEnd: "16:30",
      consultationDuration: 8,
    },
    notifications: [
      {
        id: "dnot-1",
        title: "Patient waiting · Token A-023",
        message: "Kabir Malhotra checked in and is waiting outside Room 204.",
        time: "4 min ago",
        type: "waiting",
        unread: true,
      },
      {
        id: "dnot-2",
        title: "Patient checked in · Token A-024",
        message: "Aarav Verma completed front-desk check-in for the 10:30 AM slot.",
        time: "12 min ago",
        type: "checkin",
        unread: true,
      },
      {
        id: "dnot-3",
        title: "New appointment booked · Token A-033",
        message: "Nikhil Joshi booked a Report Review for tomorrow at 02:00 PM.",
        time: "1 hr ago",
        type: "booking",
        unread: true,
      },
      {
        id: "dnot-4",
        title: "Consultation completed · Token A-022",
        message: "Session summary saved for Ananya Krishnan (7 min duration).",
        time: "2 hrs ago",
        type: "completed",
        unread: false,
      },
      {
        id: "dnot-5",
        title: "Schedule block noted",
        message: "Today's 11:30 AM slot is marked blocked for department briefing.",
        time: "Yesterday",
        type: "schedule",
        unread: false,
      },
    ],
  };
}

export function loadDoctorState() {
  try {
    const raw = window.localStorage.getItem(DOCTOR_STORAGE_KEY);
    if (!raw) return buildInitialDoctorState();
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.appointments) &&
      Array.isArray(parsed.notifications) &&
      parsed.availability
    ) {
      return {
        ...parsed,
        blockedSlots: parsed.blockedSlots || {},
      };
    }
    return buildInitialDoctorState();
  } catch {
    return buildInitialDoctorState();
  }
}

export function saveDoctorState(state) {
  try {
    window.localStorage.setItem(DOCTOR_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore localStorage quota/privacy mode errors.
  }
}

export { formatAppointmentDate, formatIsoDate, getUpcomingDateOptions };
