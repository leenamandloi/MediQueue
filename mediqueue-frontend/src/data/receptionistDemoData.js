// Front-desk demo data adapter for the Receptionist Dashboard.
// Reuses canonical departments, doctors, visit types, slots, and date helpers from
// patientDemoData.js and doctorDemoData.js to keep IDs, rooms, and token formats consistent.
//
// DATA ARCHITECTURE NOTE (Frontend Demo Phase):
// PatientDashboard uses "mediqueue_patient_demo_v1", DoctorDashboard uses
// "mediqueue_doctor_demo_v1", and ReceptionistDashboard persists its unified desk
// state in "mediqueue_receptionist_demo_v1". On initial seed, this adapter merges
// existing records from the patient and doctor stores without mutating or breaking
// either dashboard. Live cross-dashboard synchronization will be enabled once all
// three dashboards switch from localStorage to Spring Boot REST APIs + MySQL.

import {
  DEPARTMENTS,
  DOCTORS,
  PATIENT_STORAGE_KEY,
  TIME_SLOT_GROUPS,
  VISIT_TYPES,
  formatAppointmentDate,
  formatIsoDate,
  getBookedSlotsForDate,
  getUpcomingDateOptions,
} from "./patientDemoData";
import {
  DOCTOR_STORAGE_KEY,
  buildInitialDoctorState,
  getStatusCssKey,
} from "./doctorDemoData";

export const RECEPTIONIST_STORAGE_KEY = "mediqueue_receptionist_demo_v1";

export const RECEPTION_DEPARTMENTS = DEPARTMENTS.filter((d) => d.id !== "all");

export const ACTIVE_QUEUE_STATUSES = [
  "Checked In",
  "Waiting",
  "Called",
  "In Consultation",
];

export const WAITING_STATUSES = ["Checked In", "Waiting"];

export function normalizePhone(phone = "") {
  return phone.replace(/\D/g, "");
}

export function formatCurrentTimeLabel() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getDepartmentById(departmentId) {
  return (
    RECEPTION_DEPARTMENTS.find((d) => d.id === departmentId) ||
    RECEPTION_DEPARTMENTS[0]
  );
}

export function getDoctorById(doctorId) {
  return DOCTORS.find((doc) => doc.id === doctorId) || DOCTORS[0];
}

export function getDoctorsByDepartment(departmentId) {
  if (!departmentId || departmentId === "all") return DOCTORS;
  return DOCTORS.filter((doc) => doc.departmentId === departmentId);
}

// Guarantees a unique token per (doctorId, dateIso) using department prefix (e.g. A-028).
export function generateUniqueToken(appointments, doctorId, dateIso) {
  const doctor = getDoctorById(doctorId);
  const dept = getDepartmentById(doctor.departmentId);
  const prefix = dept?.code || "Q";

  const scopedTokens = appointments
    .filter((apt) => apt.doctorId === doctorId && apt.date === dateIso && apt.token)
    .map((apt) => {
      const parts = String(apt.token).split("-");
      return {
        full: apt.token,
        prefix: parts[0],
        num: parseInt(parts[1], 10) || 0,
      };
    });

  const existingSet = new Set(scopedTokens.map((t) => t.full));
  const maxNum = scopedTokens
    .filter((t) => t.prefix === prefix)
    .reduce((max, t) => Math.max(max, t.num), 0);

  let nextNum = Math.max(maxNum + 1, 1);
  let candidate = `${prefix}-${String(nextNum).padStart(3, "0")}`;
  while (existingSet.has(candidate)) {
    nextNum += 1;
    candidate = `${prefix}-${String(nextNum).padStart(3, "0")}`;
  }

  return { token: candidate, prefix, tokenNumber: nextNum };
}

export function findPatientByPhone(patients, phone) {
  const target = normalizePhone(phone);
  if (!target) return null;
  return patients.find((p) => normalizePhone(p.phone) === target) || null;
}

export function createNextPatientId(patients) {
  const maxNum = patients.reduce((max, p) => {
    const num = parseInt(String(p.id).replace(/\D/g, ""), 10) || 1000;
    return Math.max(max, num);
  }, 1000);
  return `PAT-${maxNum + 1}`;
}

export function findOrCreatePatient(patients, input) {
  const existing = findPatientByPhone(patients, input.phone);
  if (existing) {
    return {
      patient: {
        ...existing,
        fullName: input.fullName.trim() || existing.fullName,
        age: Number(input.age) || existing.age,
        gender: input.gender || existing.gender,
      },
      isExisting: true,
      patients: patients.map((p) =>
        p.id === existing.id
          ? {
              ...p,
              fullName: input.fullName.trim() || p.fullName,
              age: Number(input.age) || p.age,
              gender: input.gender || p.gender,
            }
          : p
      ),
    };
  }

  const newPatient = {
    id: createNextPatientId(patients),
    fullName: input.fullName.trim(),
    age: Number(input.age),
    gender: input.gender,
    phone: input.phone.trim(),
    email: input.email?.trim() || "",
  };

  return {
    patient: newPatient,
    isExisting: false,
    patients: [newPatient, ...patients],
  };
}

function safeReadJson(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function buildInitialReceptionistState() {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const todayIso = formatIsoDate(today);
  const tomorrowIso = formatIsoDate(tomorrow);

  // Pull existing doctor demo state (Dr. Maya Sharma's Cardiology records) safely.
  const storedDoctor = safeReadJson(DOCTOR_STORAGE_KEY);
  const doctorSeed =
    storedDoctor && Array.isArray(storedDoctor.appointments)
      ? storedDoctor
      : buildInitialDoctorState();

  const storedPatient = safeReadJson(PATIENT_STORAGE_KEY);

  // Seed realistic phone numbers for Dr. Maya Sharma's patients so Patient Search works cleanly.
  const knownPhones = {
    "Rohan Deshmukh": "+1 555 201 1140",
    "Ananya Krishnan": "+1 555 201 3382",
    "Kabir Malhotra": "+1 555 201 5521",
    "Aarav Verma": storedPatient?.profile?.phone || "+1 555 214 8890",
    "Meera Nair": "+1 555 201 7743",
    "Vikram Sethi": "+1 555 201 8894",
    "Ishita Banerjee": "+1 555 201 9912",
    "Devansh Rao": "+1 555 304 1120",
    "Sana Qureshi": "+1 555 304 2219",
    "Nikhil Joshi": "+1 555 304 4450",
    "Priyanka Menon": "+1 555 304 6671",
    "Siddharth Kapoor": "+1 555 304 7782",
  };

  let patients = [];
  const appointments = [];
  const seenAptIds = new Set();
  const seenDoctorTokenKeys = new Set();

  const pushAppointment = (apt) => {
    const key = `${apt.doctorId}|${apt.date}|${apt.token}`;
    if (seenAptIds.has(apt.id) || seenDoctorTokenKeys.has(key)) return;
    seenAptIds.add(apt.id);
    seenDoctorTokenKeys.add(key);
    appointments.push(apt);
  };

  const ensurePatient = (name, age, gender, phone, email = "") => {
    const existingByPhone = findPatientByPhone(patients, phone);
    if (existingByPhone) return existingByPhone;
    const existingByName = patients.find(
      (p) => p.fullName.toLowerCase() === String(name).toLowerCase()
    );
    if (existingByName) return existingByName;
    const patient = {
      id: createNextPatientId(patients),
      fullName: name,
      age: age || 30,
      gender: gender || "Other",
      phone,
      email,
    };
    patients = [...patients, patient];
    return patient;
  };

  // Import Dr. Maya Sharma's canonical appointments first.
  doctorSeed.appointments.forEach((apt, idx) => {
    const phone =
      knownPhones[apt.patientName] ||
      `+1 555 410 ${String(1000 + idx).padStart(4, "0")}`;
    const patient = ensurePatient(
      apt.patientName,
      apt.patientAge,
      apt.patientGender,
      phone
    );
    pushAppointment({
      id: apt.id,
      token: apt.token,
      patientId: patient.id,
      patientName: patient.fullName,
      patientAge: patient.age,
      patientGender: patient.gender,
      patientPhone: patient.phone,
      doctorId: apt.doctorId,
      doctorName: apt.doctorName,
      departmentId: apt.departmentId,
      department: apt.department,
      room: apt.room,
      floor: apt.floor,
      date: apt.date,
      time: apt.time,
      visitType: apt.visitType,
      reason: apt.reason,
      status: apt.status,
      source: "Appointment",
      queue: {
        prefix: apt.queue?.prefix || "A",
        tokenNumber: apt.queue?.tokenNumber || parseInt(String(apt.token).split("-")[1], 10) || 1,
        checkedInAt: apt.queue?.checkedInAt || null,
      },
    });
  });

  // Also seed realistic front-desk appointments for other departments/doctors so queues are rich.
  const otherDeptSeeds = [
    {
      id: "rec-apt-g011",
      token: "G-011",
      name: "Tanvi Kulkarni",
      age: 28,
      gender: "Female",
      phone: "+1 555 612 1001",
      doctorId: "doc-arjun",
      date: todayIso,
      time: "09:30 AM",
      visitType: "New Consultation",
      reason: "Persistent mild fever and fatigue",
      status: "In Consultation",
      source: "Appointment",
      checkedInAt: "09:18 AM",
    },
    {
      id: "rec-apt-g012",
      token: "G-012",
      name: "Aditya Sinha",
      age: 35,
      gender: "Male",
      phone: "+1 555 612 1002",
      doctorId: "doc-arjun",
      date: todayIso,
      time: "10:00 AM",
      visitType: "Follow-up Visit",
      reason: "Post-viral recovery review",
      status: "Waiting",
      source: "Walk-in",
      checkedInAt: "09:45 AM",
    },
    {
      id: "rec-apt-g013",
      token: "G-013",
      name: "Neha Bhatia",
      age: 42,
      gender: "Female",
      phone: "+1 555 612 1003",
      doctorId: "doc-arjun",
      date: todayIso,
      time: "11:00 AM",
      visitType: "Routine Checkup",
      reason: "General health check and blood work advice",
      status: "Scheduled",
      source: "Appointment",
      checkedInAt: null,
    },
    {
      id: "rec-apt-p008",
      token: "P-008",
      name: "Reyansh Iyer",
      age: 7,
      gender: "Male",
      phone: "+1 555 612 2001",
      doctorId: "doc-claire",
      date: todayIso,
      time: "10:30 AM",
      visitType: "Routine Checkup",
      reason: "Annual pediatric growth check",
      status: "Checked In",
      source: "Appointment",
      checkedInAt: "10:12 AM",
    },
    {
      id: "rec-apt-p009",
      token: "P-009",
      name: "Diya Menon",
      age: 5,
      gender: "Female",
      phone: "+1 555 612 2002",
      doctorId: "doc-claire",
      date: todayIso,
      time: "11:30 AM",
      visitType: "New Consultation",
      reason: "Mild ear discomfort check",
      status: "Scheduled",
      source: "Appointment",
      checkedInAt: null,
    },
    {
      id: "rec-apt-o005",
      token: "O-005",
      name: "Harsh Vardhan",
      age: 47,
      gender: "Male",
      phone: "+1 555 612 3001",
      doctorId: "doc-daniel",
      date: todayIso,
      time: "01:30 PM",
      visitType: "Follow-up Visit",
      reason: "Knee sprain physiotherapy review",
      status: "Scheduled",
      source: "Appointment",
      checkedInAt: null,
    },
    {
      id: "rec-apt-d010",
      token: "D-010",
      name: "Kavya Shetty",
      age: 26,
      gender: "Female",
      phone: "+1 555 612 4001",
      doctorId: "doc-nina",
      date: todayIso,
      time: "02:00 PM",
      visitType: "New Consultation",
      reason: "Seasonal allergy and skin rash check",
      status: "Waiting",
      source: "Walk-in",
      checkedInAt: "01:40 PM",
    },
    {
      id: "rec-apt-e012",
      token: "E-012",
      name: "Manav Kapoor",
      age: 39,
      gender: "Male",
      phone: "+1 555 612 5001",
      doctorId: "doc-rohan",
      date: tomorrowIso,
      time: "03:00 PM",
      visitType: "Report Review",
      reason: "Sinus scan review consultation",
      status: "Scheduled",
      source: "Appointment",
      checkedInAt: null,
    },
  ];

  otherDeptSeeds.forEach((seed) => {
    const doc = getDoctorById(seed.doctorId);
    const dept = getDepartmentById(doc.departmentId);
    const patient = ensurePatient(seed.name, seed.age, seed.gender, seed.phone);
    pushAppointment({
      id: seed.id,
      token: seed.token,
      patientId: patient.id,
      patientName: patient.fullName,
      patientAge: patient.age,
      patientGender: patient.gender,
      patientPhone: patient.phone,
      doctorId: doc.id,
      doctorName: doc.name,
      departmentId: doc.departmentId,
      department: doc.department,
      room: doc.room,
      floor: dept.floor || "Main Wing",
      date: seed.date,
      time: seed.time,
      visitType: seed.visitType,
      reason: seed.reason,
      status: seed.status,
      source: seed.source,
      queue: {
        prefix: dept.code,
        tokenNumber: parseInt(seed.token.split("-")[1], 10) || 1,
        checkedInAt: seed.checkedInAt,
      },
    });
  });

  // Merge any newly booked appointments created in the Patient Dashboard without duplicates.
  if (storedPatient && Array.isArray(storedPatient.appointments)) {
    storedPatient.appointments.forEach((apt) => {
      if (apt.status === "Completed") return;
      const doc = getDoctorById(apt.doctorId);
      const dept = getDepartmentById(doc.departmentId);
      const patient = ensurePatient(
        storedPatient.profile?.fullName || "Aarav Verma",
        32,
        "Male",
        storedPatient.profile?.phone || "+1 555 214 8890",
        storedPatient.profile?.email || ""
      );
      pushAppointment({
        id: apt.id,
        token: apt.token,
        patientId: patient.id,
        patientName: patient.fullName,
        patientAge: patient.age,
        patientGender: patient.gender,
        patientPhone: patient.phone,
        doctorId: doc.id,
        doctorName: doc.name,
        departmentId: doc.departmentId,
        department: doc.department,
        room: apt.room || doc.room,
        floor: apt.floor || dept.floor || "Main Wing",
        date: apt.date,
        time: apt.time,
        visitType: apt.visitType,
        reason: apt.reason,
        status: apt.status,
        source: "Patient Portal",
        queue: {
          prefix: apt.queue?.prefix || dept.code,
          tokenNumber:
            apt.queue?.tokenNumber ||
            parseInt(String(apt.token).split("-")[1], 10) ||
            1,
          checkedInAt: apt.queue?.checkedInAt || null,
        },
      });
    });
  }

  // Doctor availability snapshot respects Dr. Maya Sharma's stored doctor availability.
  const doctorAvailability = {
    "doc-maya": storedDoctor?.availability?.status || "Available",
    "doc-arjun": "Available",
    "doc-claire": "Available",
    "doc-daniel": "Available",
    "doc-nina": "Available",
    "doc-rohan": "Unavailable",
  };

  return {
    patients,
    appointments,
    doctorAvailability,
    activities: [
      {
        id: "act-1",
        type: "Check-in",
        message: "Aarav Verma checked in for Cardiology (Token A-024 · Room 204).",
        time: "10:05 AM",
      },
      {
        id: "act-2",
        type: "Check-in",
        message: "Reyansh Iyer checked in for Pediatrics (Token P-008 · Room 216).",
        time: "10:12 AM",
      },
      {
        id: "act-3",
        type: "Walk-in",
        message: "Registered walk-in Aditya Sinha and issued Token G-012 for Dr. Arjun Patel.",
        time: "09:45 AM",
      },
      {
        id: "act-4",
        type: "Token",
        message: "Issued walk-in Token D-010 for Kavya Shetty (Dermatology · Room 114).",
        time: "09:20 AM",
      },
    ],
    notifications: [
      {
        id: "rnot-1",
        title: "Patient checked in · Token A-024",
        message: "Aarav Verma is ready in Cardiology queue for Dr. Maya Sharma.",
        time: "5 min ago",
        type: "checkin",
        unread: true,
      },
      {
        id: "rnot-2",
        title: "Queue moving · General Medicine",
        message: "Dr. Arjun Patel started consultation for Token G-011 (Room 108).",
        time: "14 min ago",
        type: "queue",
        unread: true,
      },
      {
        id: "rnot-3",
        title: "New appointment booked · Token E-012",
        message: "Manav Kapoor scheduled with Dr. Rohan Mehta for tomorrow at 03:00 PM.",
        time: "1 hr ago",
        type: "booking",
        unread: true,
      },
      {
        id: "rnot-4",
        title: "Doctor availability note",
        message: "Dr. Rohan Mehta (ENT) is currently marked Unavailable today.",
        time: "2 hrs ago",
        type: "queue",
        unread: false,
      },
    ],
  };
}

export function loadReceptionistState() {
  try {
    const raw = window.localStorage.getItem(RECEPTIONIST_STORAGE_KEY);
    if (!raw) return buildInitialReceptionistState();
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.appointments) &&
      Array.isArray(parsed.patients) &&
      Array.isArray(parsed.notifications)
    ) {
      return {
        ...parsed,
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        doctorAvailability: parsed.doctorAvailability || {},
      };
    }
    return buildInitialReceptionistState();
  } catch {
    return buildInitialReceptionistState();
  }
}

export function saveReceptionistState(state) {
  try {
    window.localStorage.setItem(RECEPTIONIST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota/privacy errors.
  }
}

export function computeDepartmentQueueSummary(
  appointments,
  doctorAvailability,
  dateIso
) {
  return RECEPTION_DEPARTMENTS.map((dept) => {
    const deptDoctors = getDoctorsByDepartment(dept.id);
    const dayAppointments = appointments.filter(
      (apt) =>
        apt.departmentId === dept.id &&
        apt.date === dateIso &&
        apt.status !== "Cancelled" &&
        apt.status !== "No Show"
    );

    const activeServing =
      dayAppointments.find((apt) => apt.status === "In Consultation") ||
      dayAppointments.find((apt) => apt.status === "Called") ||
      null;

    const waitingList = dayAppointments
      .filter((apt) => WAITING_STATUSES.includes(apt.status))
      .sort(
        (a, b) => (a.queue?.tokenNumber || 999) - (b.queue?.tokenNumber || 999)
      );

    const avgMinutes = deptDoctors[0]?.avgMinutes || 8;
    const estWaitMins = waitingList.length * avgMinutes;
    const hasAvailableDoctor = deptDoctors.some(
      (doc) => (doctorAvailability[doc.id] || "Available") === "Available"
    );

    let queueStatus = "Idle";
    if (!hasAvailableDoctor) {
      queueStatus = "Paused";
    } else if (waitingList.length >= 3) {
      queueStatus = "Busy";
    } else if (waitingList.length > 0 || activeServing) {
      queueStatus = "Active";
    }

    return {
      department: dept,
      doctors: deptDoctors,
      currentServing: activeServing ? activeServing.token : "—",
      waitingCount: waitingList.length,
      totalToday: dayAppointments.length,
      nextEligible: waitingList[0] || null,
      avgWaitMinutes: estWaitMins,
      queueStatus,
    };
  });
}

export {
  DOCTORS,
  TIME_SLOT_GROUPS,
  VISIT_TYPES,
  formatAppointmentDate,
  formatIsoDate,
  getBookedSlotsForDate,
  getStatusCssKey,
  getUpcomingDateOptions,
};
