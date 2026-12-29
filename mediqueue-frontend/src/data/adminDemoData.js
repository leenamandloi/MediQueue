// Admin Dashboard demo data layer & analytics helpers.
// Persists locally in "mediqueue_admin_demo_v1".
//
// DATA ARCHITECTURE NOTE (Frontend Demo Phase):
// The four dashboards currently maintain separate localStorage stores:
// - PatientDashboard:      "mediqueue_patient_demo_v1"
// - DoctorDashboard:       "mediqueue_doctor_demo_v1"
// - ReceptionistDashboard: "mediqueue_receptionist_demo_v1"
// - AdminDashboard:        "mediqueue_admin_demo_v1"
//
// On initial seed, Admin imports & deduplicates existing records from the other
// stores in read-only fashion without mutating or breaking them. Admin edits do
// NOT silently propagate back into separate localStorage keys. Full real-time
// cross-dashboard sync will be implemented via Spring Boot REST APIs + MySQL.

import {
  DOCTORS,
  formatAppointmentDate,
  formatIsoDate,
} from "./patientDemoData";
import {
  DOCTOR_STORAGE_KEY,
  WORKING_DAYS_LIST,
  getStatusCssKey,
} from "./doctorDemoData";
import {
  RECEPTIONIST_STORAGE_KEY,
  RECEPTION_DEPARTMENTS,
  WAITING_STATUSES,
  buildInitialReceptionistState,
} from "./receptionistDemoData";

export const ADMIN_STORAGE_KEY = "mediqueue_admin_demo_v1";

export const ALL_APPOINTMENT_STATUSES = [
  "Scheduled",
  "Checked In",
  "Waiting",
  "Called",
  "In Consultation",
  "Completed",
  "Cancelled",
  "No Show",
];

export const ACTIVE_APPOINTMENT_STATUSES = [
  "Scheduled",
  "Checked In",
  "Waiting",
  "Called",
  "In Consultation",
];

export const ROLES_LIST = ["Patient", "Doctor", "Receptionist", "Admin"];

function safeReadJson(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function formatAdminTimestamp(date = new Date()) {
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildDateOffsetIso(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatIsoDate(d);
}

export function buildInitialAdminState() {
  const storedRec = safeReadJson(RECEPTIONIST_STORAGE_KEY);
  const storedDoc = safeReadJson(DOCTOR_STORAGE_KEY);
  const recSeed =
    storedRec && Array.isArray(storedRec.appointments)
      ? storedRec
      : buildInitialReceptionistState();

  const departments = RECEPTION_DEPARTMENTS.map((dept, index) => ({
    id: dept.id,
    name: dept.name,
    code: dept.code,
    floor: dept.floor || `Wing ${index + 1}`,
    capacity: [18, 22, 16, 14, 15, 12][index] || 15,
    active: true,
  }));

  const users = [];
  const seenEmails = new Set();
  const seenIds = new Set();

  const pushUser = (user) => {
    const emailKey = (user.email || "").toLowerCase();
    if (seenIds.has(user.id) || (emailKey && seenEmails.has(emailKey))) return;
    seenIds.add(user.id);
    if (emailKey) seenEmails.add(emailKey);
    users.push(user);
  };

  // Seed Admin
  pushUser({
    id: "adm-1",
    name: "Demo Admin",
    email: "admin@demo.mediqueue.local",
    phone: "+1 555 100 0001",
    role: "Admin",
    status: "Active",
    title: "Hospital Operations Admin",
  });

  // Seed Doctors reusing canonical IDs
  const docAvailabilityMap = recSeed.doctorAvailability || {};
  DOCTORS.forEach((doc, idx) => {
    const liveMayaAvail =
      doc.id === "doc-maya"
        ? storedDoc?.availability?.status || docAvailabilityMap[doc.id] || "Available"
        : docAvailabilityMap[doc.id] || "Available";
    const liveMayaDuration =
      doc.id === "doc-maya"
        ? storedDoc?.availability?.consultationDuration || doc.avgMinutes
        : doc.avgMinutes;

    pushUser({
      id: doc.id,
      name: doc.name,
      email: `${doc.id.replace("doc-", "")}.demo@mediqueue.local`,
      phone: `+1 555 200 ${String(1010 + idx).padStart(4, "0")}`,
      role: "Doctor",
      status: "Active",
      specialization: doc.title,
      departmentId: doc.departmentId,
      room: doc.room,
      consultationDuration: liveMayaDuration,
      availability: liveMayaAvail,
      experience: doc.experience,
    });
  });

  // Seed Receptionists (fictional demo accounts)
  const receptionistSeeds = [
    {
      id: "rec-1",
      name: "Demo Receptionist",
      email: "reception@demo.mediqueue.local",
      phone: "+1 555 300 0101",
      role: "Receptionist",
      status: "Active",
      departmentId: "cardiology",
      deskLocation: "Main Lobby · Desk A",
      shift: "Morning (08:00 AM – 04:00 PM)",
      activityCount: recSeed.activities?.length || 4,
    },
    {
      id: "rec-2",
      name: "Priya Nair",
      email: "priya.desk@demo.mediqueue.local",
      phone: "+1 555 300 0102",
      role: "Receptionist",
      status: "Active",
      departmentId: "general",
      deskLocation: "1st Floor · Desk B",
      shift: "Morning (08:30 AM – 04:30 PM)",
      activityCount: 9,
    },
    {
      id: "rec-3",
      name: "Lucas Fernandez",
      email: "lucas.desk@demo.mediqueue.local",
      phone: "+1 555 300 0103",
      role: "Receptionist",
      status: "Inactive",
      departmentId: "pediatrics",
      deskLocation: "2nd Floor · Wing C Desk",
      shift: "Evening (01:00 PM – 08:00 PM)",
      activityCount: 3,
    },
  ];
  receptionistSeeds.forEach(pushUser);

  // Import existing Patients from receptionist directory (preserves PAT-... IDs)
  (recSeed.patients || []).forEach((patient, idx) => {
    pushUser({
      id: patient.id,
      name: patient.fullName,
      email:
        patient.email ||
        `${patient.fullName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@demo.local`,
      phone: patient.phone,
      role: "Patient",
      status: "Active",
      age: patient.age,
      gender: patient.gender,
      isFirstSeed: idx === 0,
    });
  });

  // Deduplicated appointments from receptionist/doctor/patient seed
  const appointments = [];
  const seenAptIds = new Set();
  const seenAptKeys = new Set();

  const pushApt = (apt) => {
    const key = `${apt.doctorId}|${apt.date}|${apt.token}`;
    if (seenAptIds.has(apt.id) || seenAptKeys.has(key)) return;
    seenAptIds.add(apt.id);
    seenAptKeys.add(key);
    appointments.push(apt);
  };

  (recSeed.appointments || []).forEach((apt) => pushApt(apt));

  // Add deterministic fictional historical demo appointments (last 2–24 days)
  // so 7-day and 30-day Analytics charts show realistic demo trends.
  const historicalSeeds = [
    { id: "hist-1", daysAgo: 1, dept: "cardiology", doc: "doc-maya", token: "A-018", status: "Completed", waitMins: 16, patient: "Rohan Deshmukh" },
    { id: "hist-2", daysAgo: 1, dept: "general", doc: "doc-arjun", token: "G-009", status: "Completed", waitMins: 11, patient: "Neha Bhatia" },
    { id: "hist-3", daysAgo: 2, dept: "pediatrics", doc: "doc-claire", token: "P-006", status: "Completed", waitMins: 14, patient: "Reyansh Iyer" },
    { id: "hist-4", daysAgo: 2, dept: "orthopedics", doc: "doc-daniel", token: "O-003", status: "No Show", waitMins: 0, patient: "Harsh Vardhan" },
    { id: "hist-5", daysAgo: 3, dept: "dermatology", doc: "doc-nina", token: "D-007", status: "Completed", waitMins: 9, patient: "Kavya Shetty" },
    { id: "hist-6", daysAgo: 3, dept: "cardiology", doc: "doc-maya", token: "A-016", status: "Cancelled", waitMins: 0, patient: "Meera Nair" },
    { id: "hist-7", daysAgo: 4, dept: "general", doc: "doc-arjun", token: "G-007", status: "Completed", waitMins: 13, patient: "Aditya Sinha" },
    { id: "hist-8", daysAgo: 5, dept: "ent", doc: "doc-rohan", token: "E-008", status: "Completed", waitMins: 15, patient: "Manav Kapoor" },
    { id: "hist-9", daysAgo: 6, dept: "cardiology", doc: "doc-maya", token: "A-012", status: "Completed", waitMins: 18, patient: "Ananya Krishnan" },
    { id: "hist-10", daysAgo: 9, dept: "pediatrics", doc: "doc-claire", token: "P-004", status: "Completed", waitMins: 12, patient: "Diya Menon" },
    { id: "hist-11", daysAgo: 12, dept: "orthopedics", doc: "doc-daniel", token: "O-002", status: "Completed", waitMins: 22, patient: "Harsh Vardhan" },
    { id: "hist-12", daysAgo: 15, dept: "general", doc: "doc-arjun", token: "G-004", status: "Cancelled", waitMins: 0, patient: "Tanvi Kulkarni" },
    { id: "hist-13", daysAgo: 18, dept: "dermatology", doc: "doc-nina", token: "D-004", status: "Completed", waitMins: 8, patient: "Kavya Shetty" },
    { id: "hist-14", daysAgo: 21, dept: "ent", doc: "doc-rohan", token: "E-005", status: "No Show", waitMins: 0, patient: "Manav Kapoor" },
    { id: "hist-15", daysAgo: 24, dept: "cardiology", doc: "doc-maya", token: "A-009", status: "Completed", waitMins: 17, patient: "Kabir Malhotra" },
  ];

  historicalSeeds.forEach((h) => {
    const doc = DOCTORS.find((d) => d.id === h.doc) || DOCTORS[0];
    const dept = departments.find((d) => d.id === h.dept) || departments[0];
    pushApt({
      id: h.id,
      token: h.token,
      patientId: "PAT-HIST",
      patientName: h.patient,
      doctorId: doc.id,
      doctorName: doc.name,
      departmentId: dept.id,
      department: dept.name,
      room: doc.room,
      floor: dept.floor,
      date: buildDateOffsetIso(h.daysAgo),
      time: "10:00 AM",
      visitType: "Follow-up Visit",
      reason: "Historical demo appointment record",
      status: h.status,
      waitMinutes: h.waitMins,
      source: "Demo History",
      isHistorical: true,
      queue: {
        prefix: dept.code,
        tokenNumber: parseInt(h.token.split("-")[1], 10) || 1,
      },
    });
  });

  return {
    departments,
    users,
    appointments,
    queueOverrides: {},
    settings: {
      hospitalName: "MediQueue Care Center (Demo)",
      contactEmail: "admin@demo.mediqueue.local",
      contactPhone: "+1 555 800 2400",
      address: "420 Wellness Avenue, Suite 100 (Demo Address)",
      workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      openingTime: "08:00",
      closingTime: "18:00",
      defaultConsultationDuration: 10,
      maxWaitAlertMins: 30,
      autoAssignTokens: true,
      enableEmailAlerts: true,
      enableSmsAlerts: true,
    },
    activityLogs: [
      {
        id: "alog-1",
        category: "System",
        action: "Store Initialized",
        actor: "System Adapter",
        description:
          "Imported fictional demo records from Patient, Doctor, and Receptionist modules without modifying source keys.",
        timestamp: formatAdminTimestamp(),
      },
      {
        id: "alog-2",
        category: "User",
        action: "Account Status Review",
        actor: "Demo Admin",
        description:
          "Receptionist account Lucas Fernandez (rec-3) is currently marked Inactive.",
        timestamp: "Today, 09:15 AM",
      },
      {
        id: "alog-3",
        category: "Department",
        action: "Capacity Configured",
        actor: "Demo Admin",
        description:
          "Verified daily queue capacities across Cardiology, General Medicine, Pediatrics, Orthopedics, Dermatology, and ENT.",
        timestamp: "Yesterday",
      },
    ],
  };
}

export function loadAdminState() {
  try {
    const raw = window.localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return buildInitialAdminState();
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.departments) &&
      Array.isArray(parsed.users) &&
      Array.isArray(parsed.appointments) &&
      parsed.settings
    ) {
      return {
        ...parsed,
        queueOverrides: parsed.queueOverrides || {},
        activityLogs: Array.isArray(parsed.activityLogs)
          ? parsed.activityLogs
          : [],
      };
    }
    return buildInitialAdminState();
  } catch {
    return buildInitialAdminState();
  }
}

export function saveAdminState(state) {
  try {
    window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors in restricted browsing contexts.
  }
}

export function canDeleteDepartment(deptId, users, appointments) {
  const assignedDoctors = users.filter(
    (u) => u.role === "Doctor" && u.departmentId === deptId
  );
  if (assignedDoctors.length > 0) {
    return {
      allowed: false,
      reason: `Reassign ${assignedDoctors.length} assigned doctor${
        assignedDoctors.length === 1 ? "" : "s"
      } before deleting this department.`,
    };
  }
  const activeApts = appointments.filter(
    (apt) =>
      apt.departmentId === deptId &&
      ACTIVE_APPOINTMENT_STATUSES.includes(apt.status)
  );
  if (activeApts.length > 0) {
    return {
      allowed: false,
      reason: `There are ${activeApts.length} active appointment${
        activeApts.length === 1 ? "" : "s"
      } linked to this department.`,
    };
  }
  return { allowed: true, reason: "" };
}

export function computeHospitalQueues(
  departments,
  users,
  appointments,
  queueOverrides,
  dateIso
) {
  const doctors = users.filter((u) => u.role === "Doctor");
  return departments.map((dept) => {
    const assignedDocs = doctors.filter((doc) => doc.departmentId === dept.id);
    const dayApts = appointments.filter(
      (apt) =>
        apt.departmentId === dept.id &&
        apt.date === dateIso &&
        apt.status !== "Cancelled" &&
        apt.status !== "No Show"
    );
    const activeServing =
      dayApts.find((apt) => apt.status === "In Consultation") ||
      dayApts.find((apt) => apt.status === "Called") ||
      null;
    const waitingList = dayApts
      .filter((apt) => WAITING_STATUSES.includes(apt.status))
      .sort(
        (a, b) => (a.queue?.tokenNumber || 999) - (b.queue?.tokenNumber || 999)
      );
    const primaryDoctor = assignedDocs[0] || null;
    const avgDuration = primaryDoctor?.consultationDuration || 10;
    const estWaitMins = waitingList.length * avgDuration;
    const isPaused = Boolean(queueOverrides?.[dept.id]?.paused);
    const hasAvailableDoc = assignedDocs.some(
      (d) => d.status === "Active" && d.availability === "Available"
    );

    let queueStatus = "Idle";
    if (isPaused) {
      queueStatus = "Paused";
    } else if (!hasAvailableDoc) {
      queueStatus = "Paused";
    } else if (waitingList.length >= 3) {
      queueStatus = "Busy";
    } else if (waitingList.length > 0 || activeServing) {
      queueStatus = "Active";
    }

    return {
      department: dept,
      assignedDoctors: assignedDocs,
      primaryDoctor,
      currentServing: activeServing ? activeServing.token : "—",
      waitingCount: waitingList.length,
      totalToday: dayApts.length,
      nextEligible: waitingList[0] || null,
      avgWaitMins: estWaitMins,
      queueStatus,
      isManuallyPaused: isPaused,
      pausedAt: queueOverrides?.[dept.id]?.pausedAt || null,
      appointments: dayApts,
    };
  });
}

export function filterAppointmentsByRange(
  appointments,
  rangeKey,
  customFrom,
  customTo
) {
  const today = new Date();
  const todayIso = formatIsoDate(today);

  if (rangeKey === "today") {
    return appointments.filter((apt) => apt.date === todayIso);
  }
  if (rangeKey === "7d") {
    const startIso = buildDateOffsetIso(6);
    return appointments.filter(
      (apt) => apt.date >= startIso && apt.date <= todayIso
    );
  }
  if (rangeKey === "30d") {
    const startIso = buildDateOffsetIso(29);
    return appointments.filter(
      (apt) => apt.date >= startIso && apt.date <= todayIso
    );
  }
  if (rangeKey === "custom") {
    return appointments.filter((apt) => {
      if (customFrom && apt.date < customFrom) return false;
      if (customTo && apt.date > customTo) return false;
      return true;
    });
  }
  return appointments;
}

export function computeAnalytics(filteredApts, departments, users) {
  const total = filteredApts.length;
  const completed = filteredApts.filter((a) => a.status === "Completed").length;
  const cancelled = filteredApts.filter((a) => a.status === "Cancelled").length;
  const noShow = filteredApts.filter((a) => a.status === "No Show").length;
  const waiting = filteredApts.filter((a) =>
    WAITING_STATUSES.includes(a.status)
  ).length;
  const noShowRate = total > 0 ? Math.round((noShow / total) * 100) : 0;

  const waitValues = filteredApts
    .map((a) => a.waitMinutes)
    .filter((v) => typeof v === "number" && v > 0);
  const avgWaitMins = waitValues.length
    ? Math.round(waitValues.reduce((s, v) => s + v, 0) / waitValues.length)
    : 12;

  const byDepartment = departments.map((dept) => {
    const list = filteredApts.filter((a) => a.departmentId === dept.id);
    return {
      id: dept.id,
      name: dept.name,
      count: list.length,
      completed: list.filter((a) => a.status === "Completed").length,
      waiting: list.filter((a) => WAITING_STATUSES.includes(a.status)).length,
    };
  });

  const doctors = users.filter((u) => u.role === "Doctor");
  const byDoctor = doctors
    .map((doc) => {
      const list = filteredApts.filter((a) => a.doctorId === doc.id);
      return {
        id: doc.id,
        name: doc.name,
        count: list.length,
        completed: list.filter((a) => a.status === "Completed").length,
      };
    })
    .sort((a, b) => b.count - a.count);

  const byDateMap = new Map();
  filteredApts.forEach((apt) => {
    byDateMap.set(apt.date, (byDateMap.get(apt.date) || 0) + 1);
  });
  const dailyTrend = Array.from(byDateMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-10)
    .map(([date, count]) => ({
      date,
      label: date === formatIsoDate(new Date()) ? "Today" : date.slice(5),
      count,
    }));

  const statusDistribution = [
    { label: "Completed", value: completed, color: "#72b7a8" },
    { label: "Waiting / Ready", value: waiting, color: "#e9b96e" },
    {
      label: "Scheduled",
      value: filteredApts.filter((a) => a.status === "Scheduled").length,
      color: "#173f46",
    },
    {
      label: "Cancelled / No Show",
      value: cancelled + noShow,
      color: "#c2554d",
    },
  ];

  return {
    total,
    completed,
    cancelled,
    noShow,
    waiting,
    noShowRate,
    avgWaitMins,
    byDepartment,
    byDoctor,
    dailyTrend,
    statusDistribution,
  };
}

export function exportAppointmentsCsv(appointments, filename = "mediqueue-demo-report.csv") {
  const headers = [
    "Appointment ID",
    "Token",
    "Patient Name",
    "Doctor",
    "Department",
    "Date",
    "Time",
    "Status",
    "Source",
  ];
  const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const rows = appointments.map((apt) =>
    [
      apt.id,
      apt.token,
      apt.patientName,
      apt.doctorName,
      apt.department,
      apt.date,
      apt.time,
      apt.status,
      apt.source || "Demo",
    ]
      .map(escape)
      .join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export {
  WORKING_DAYS_LIST,
  formatAppointmentDate,
  formatIsoDate,
  getStatusCssKey,
};
