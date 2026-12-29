// DEMO ONLY: Static role mappings and mock credentials for frontend preview.
// These are non-secret demonstration accounts — do not treat them as secure auth.

export const STORAGE_KEY = "mediqueue_demo_session";

export const ROLE_ROUTES = {
  PATIENT: "/patient-dashboard",
  DOCTOR: "/doctor-dashboard",
  RECEPTIONIST: "/receptionist-dashboard",
  ADMIN: "/admin-dashboard",
};

export const ROLE_LABELS = {
  PATIENT: "Patient",
  DOCTOR: "Doctor",
  RECEPTIONIST: "Receptionist",
  ADMIN: "Administrator",
};

export const DEMO_ACCOUNTS = [
  {
    id: "demo-patient",
    role: "PATIENT",
    label: "Patient",
    name: "Demo Patient",
    email: "patient@demo.mediqueue.local",
    password: "Password123",
    description: "Sample token status & appointment placeholders",
  },
  {
    id: "demo-doctor",
    role: "DOCTOR",
    label: "Doctor",
    name: "Demo Doctor",
    email: "doctor@demo.mediqueue.local",
    password: "Password123",
    description: "Consultation queue & schedule placeholders",
  },
  {
    id: "demo-receptionist",
    role: "RECEPTIONIST",
    label: "Receptionist",
    name: "Demo Receptionist",
    email: "reception@demo.mediqueue.local",
    password: "Password123",
    description: "Check-in desk & token issuance placeholders",
  },
  {
    id: "demo-admin",
    role: "ADMIN",
    label: "Admin",
    name: "Demo Admin",
    email: "admin@demo.mediqueue.local",
    password: "Password123",
    description: "System overview & department status placeholders",
  },
];

export function getDashboardPath(role) {
  return ROLE_ROUTES[role] || "/login";
}
