// Realistic demo data for the Patient Appointment Booking & Queue Tracking UI.
// Stored locally in localStorage during the frontend-only phase.
// Replace with Spring Boot REST API calls via src/services/api.js later.

export const PATIENT_STORAGE_KEY = "mediqueue_patient_demo_v1";

export const DEPARTMENTS = [
  { id: "all", name: "All Departments", code: "ALL" },
  { id: "cardiology", name: "Cardiology", code: "A", floor: "2nd Floor · Wing A" },
  { id: "general", name: "General Medicine", code: "G", floor: "1st Floor · Wing B" },
  { id: "pediatrics", name: "Pediatrics", code: "P", floor: "2nd Floor · Wing C" },
  { id: "orthopedics", name: "Orthopedics", code: "O", floor: "3rd Floor · Wing A" },
  { id: "dermatology", name: "Dermatology", code: "D", floor: "1st Floor · Wing A" },
  { id: "ent", name: "ENT", code: "E", floor: "3rd Floor · Wing B" },
];

export const DOCTORS = [
  {
    id: "doc-maya",
    name: "Dr. Maya Sharma",
    initials: "MS",
    departmentId: "cardiology",
    department: "Cardiology",
    title: "Senior Consultant Cardiologist",
    experience: "12 yrs exp",
    room: "Room 204",
    avgMinutes: 8,
    rating: "4.9",
    fee: "$45",
    currentQueue: 6,
    nextAvailable: "Today, 10:30 AM",
    avatarTone: "teal",
    about: "Preventive cardiology, ECG reviews, and blood pressure management.",
  },
  {
    id: "doc-arjun",
    name: "Dr. Arjun Patel",
    initials: "AP",
    departmentId: "general",
    department: "General Medicine",
    title: "Consultant Physician",
    experience: "9 yrs exp",
    room: "Room 108",
    avgMinutes: 6,
    rating: "4.8",
    fee: "$30",
    currentQueue: 4,
    nextAvailable: "Today, 10:15 AM",
    avatarTone: "sage",
    about: "Primary consultations, fever/flu care, and routine health checkups.",
  },
  {
    id: "doc-claire",
    name: "Dr. Claire Bennett",
    initials: "CB",
    departmentId: "pediatrics",
    department: "Pediatrics",
    title: "Pediatric Specialist",
    experience: "11 yrs exp",
    room: "Room 216",
    avgMinutes: 10,
    rating: "4.9",
    fee: "$40",
    currentQueue: 3,
    nextAvailable: "Today, 11:00 AM",
    avatarTone: "amber",
    about: "Child wellness exams, immunizations, and pediatric acute care.",
  },
  {
    id: "doc-daniel",
    name: "Dr. Daniel Okafor",
    initials: "DO",
    departmentId: "orthopedics",
    department: "Orthopedics",
    title: "Orthopedic Surgeon",
    experience: "14 yrs exp",
    room: "Room 302",
    avgMinutes: 12,
    rating: "4.7",
    fee: "$55",
    currentQueue: 5,
    nextAvailable: "Tomorrow, 09:30 AM",
    avatarTone: "slate",
    about: "Joint pain evaluation, sports injuries, and post-fracture follow-ups.",
  },
  {
    id: "doc-nina",
    name: "Dr. Nina Kowalski",
    initials: "NK",
    departmentId: "dermatology",
    department: "Dermatology",
    title: "Dermatologist",
    experience: "8 yrs exp",
    room: "Room 114",
    avgMinutes: 7,
    rating: "4.8",
    fee: "$42",
    currentQueue: 2,
    nextAvailable: "Today, 02:00 PM",
    avatarTone: "sage",
    about: "Skin allergy evaluations, acne treatment plans, and routine screenings.",
  },
  {
    id: "doc-rohan",
    name: "Dr. Rohan Mehta",
    initials: "RM",
    departmentId: "ent",
    department: "ENT",
    title: "ENT Specialist",
    experience: "10 yrs exp",
    room: "Room 311",
    avgMinutes: 9,
    rating: "4.8",
    fee: "$38",
    currentQueue: 3,
    nextAvailable: "Today, 03:00 PM",
    avatarTone: "teal",
    about: "Sinus, throat, ear infections, and hearing evaluation consultations.",
  },
];

export const VISIT_TYPES = [
  "New Consultation",
  "Follow-up Visit",
  "Report Review",
  "Routine Checkup",
];

export const TIME_SLOT_GROUPS = [
  {
    label: "Morning",
    slots: ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM"],
  },
  {
    label: "Afternoon",
    slots: ["01:30 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM"],
  },
  {
    label: "Evening",
    slots: ["04:30 PM", "05:00 PM", "05:30 PM"],
  },
];

export function formatIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getUpcomingDateOptions() {
  const options = [];
  const today = new Date();
  for (let i = 0; i < 6; i += 1) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const iso = formatIsoDate(d);
    let shortLabel = d.toLocaleDateString("en-US", { weekday: "short" });
    if (i === 0) shortLabel = "Today";
    if (i === 1) shortLabel = "Tomorrow";
    options.push({
      iso,
      shortLabel,
      dayNumber: d.getDate(),
      month: d.toLocaleDateString("en-US", { month: "short" }),
      fullLabel: d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
    });
  }
  return options;
}

export function getBookedSlotsForDate(doctorId, dateIso) {
  // Deterministic mock unavailable slots so the UI feels realistic without randomness.
  const seed = `${doctorId}-${dateIso}`.split("").reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const allSlots = TIME_SLOT_GROUPS.flatMap((g) => g.slots);
  return allSlots.filter((_, idx) => (idx + seed) % 5 === 0);
}

export function createTokenNumber(departmentId, existingCount = 0) {
  const dept = DEPARTMENTS.find((d) => d.id === departmentId);
  const prefix = dept?.code && dept.code !== "ALL" ? dept.code : "Q";
  const number = 25 + existingCount;
  return `${prefix}-${String(number).padStart(3, "0")}`;
}

export function formatAppointmentDate(dateIso) {
  const today = formatIsoDate(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = formatIsoDate(tomorrowDate);

  if (dateIso === today) return "Today";
  if (dateIso === tomorrow) return "Tomorrow";

  const parsed = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateIso;
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function buildInitialPatientState(userName = "Aarav Verma", userEmail = "patient@demo.mediqueue.local") {
  const today = new Date();
  const inThreeDays = new Date(today);
  inThreeDays.setDate(today.getDate() + 3);
  const lastWeek = new Date(today);
  lastWeek.setDate(today.getDate() - 7);
  const lastMonth = new Date(today);
  lastMonth.setDate(today.getDate() - 26);

  return {
    appointments: [
      {
        id: "apt-1001",
        token: "A-024",
        doctorId: "doc-maya",
        doctorName: "Dr. Maya Sharma",
        doctorInitials: "MS",
        departmentId: "cardiology",
        department: "Cardiology",
        room: "Room 204",
        floor: "2nd Floor · Wing A",
        date: formatIsoDate(today),
        time: "10:30 AM",
        visitType: "Follow-up Visit",
        reason: "Routine blood pressure check & ECG review",
        status: "Checked In",
        fee: "$45",
        queue: {
          prefix: "A",
          tokenNumber: 24,
          currentServing: 21,
          totalInSession: 32,
          avgMinutes: 8,
          checkedInAt: "10:05 AM",
          stage: "waiting", // booked | checked_in | waiting | called | completed
        },
      },
      {
        id: "apt-1002",
        token: "G-014",
        doctorId: "doc-arjun",
        doctorName: "Dr. Arjun Patel",
        doctorInitials: "AP",
        departmentId: "general",
        department: "General Medicine",
        room: "Room 108",
        floor: "1st Floor · Wing B",
        date: formatIsoDate(inThreeDays),
        time: "11:00 AM",
        visitType: "Routine Checkup",
        reason: "Annual wellness check and lab panel review",
        status: "Scheduled",
        fee: "$30",
        queue: {
          prefix: "G",
          tokenNumber: 14,
          currentServing: 10,
          totalInSession: 24,
          avgMinutes: 6,
          checkedInAt: null,
          stage: "booked",
        },
      },
      {
        id: "apt-0994",
        token: "D-009",
        doctorId: "doc-nina",
        doctorName: "Dr. Nina Kowalski",
        doctorInitials: "NK",
        departmentId: "dermatology",
        department: "Dermatology",
        room: "Room 114",
        floor: "1st Floor · Wing A",
        date: formatIsoDate(lastWeek),
        time: "02:30 PM",
        visitType: "New Consultation",
        reason: "Seasonal skin rash evaluation",
        status: "Completed",
        fee: "$42",
        summaryNote: "Follow-up recommended only if symptoms persist after 2 weeks.",
      },
      {
        id: "apt-0981",
        token: "E-011",
        doctorId: "doc-rohan",
        doctorName: "Dr. Rohan Mehta",
        doctorInitials: "RM",
        departmentId: "ent",
        department: "ENT",
        room: "Room 311",
        floor: "3rd Floor · Wing B",
        date: formatIsoDate(lastMonth),
        time: "03:00 PM",
        visitType: "Report Review",
        reason: "Mild sinus congestion and allergy review",
        status: "Completed",
        fee: "$38",
        summaryNote: "Prescription issued; nasal rinse care plan provided.",
      },
    ],
    activeAppointmentId: "apt-1001",
    notifications: [
      {
        id: "not-1",
        title: "Token A-024 is moving quickly",
        message: "3 patients ahead for Dr. Maya Sharma (Room 204). Estimated wait is ~24 mins.",
        time: "2 min ago",
        type: "queue",
        unread: true,
      },
      {
        id: "not-2",
        title: "Check-in confirmed",
        message: "You checked in for your Cardiology Follow-up Visit at 10:05 AM.",
        time: "18 min ago",
        type: "checkin",
        unread: true,
      },
      {
        id: "not-3",
        title: "Upcoming visit reminder",
        message: "General Medicine routine checkup with Dr. Arjun Patel is scheduled in 3 days.",
        time: "Yesterday",
        type: "reminder",
        unread: false,
      },
      {
        id: "not-4",
        title: "Visit summary ready",
        message: "Your demo summary note from Dr. Nina Kowalski (Dermatology) is available.",
        time: "Last week",
        type: "info",
        unread: false,
      },
    ],
    profile: {
      fullName: userName === "Demo Patient" ? "Aarav Verma" : userName,
      email: userEmail,
      phone: "+1 555 214 8890",
      dateOfBirth: "1994-05-14",
      bloodGroup: "O+",
      emergencyContact: "Priya Verma · +1 555 214 8891",
      preferredDepartment: "Cardiology",
      smsAlerts: true,
      emailAlerts: true,
    },
  };
}

export function loadPatientState(userName, userEmail) {
  try {
    const raw = window.localStorage.getItem(PATIENT_STORAGE_KEY);
    if (!raw) return buildInitialPatientState(userName, userEmail);
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.appointments) &&
      Array.isArray(parsed.notifications) &&
      parsed.profile
    ) {
      return parsed;
    }
    return buildInitialPatientState(userName, userEmail);
  } catch {
    return buildInitialPatientState(userName, userEmail);
  }
}

export function savePatientState(state) {
  try {
    window.localStorage.setItem(PATIENT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors in restricted browsing modes.
  }
}
