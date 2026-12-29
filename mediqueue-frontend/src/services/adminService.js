import api from "./api";

// Reusable Admin Dashboard API service.
// Uses the shared Axios client (baseURL + Bearer JWT + 401/403 handling).
// All /api/admin/** endpoints require ROLE_ADMIN on the backend.

// ---- Analytics ----
export async function getOverviewAnalytics() {
  const response = await api.get("/admin/analytics/overview");
  return response.data;
}

export async function getAppointmentsAnalytics({ startDate, endDate } = {}) {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const response = await api.get("/admin/analytics/appointments", { params });
  return response.data;
}

export async function getDepartmentAnalytics({ startDate, endDate } = {}) {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const response = await api.get("/admin/analytics/departments", { params });
  return Array.isArray(response.data) ? response.data : [];
}

export async function getDoctorAnalytics({ startDate, endDate } = {}) {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const response = await api.get("/admin/analytics/doctors", { params });
  return Array.isArray(response.data) ? response.data : [];
}

// ---- Users ----
export async function getUsers({ role, status, search, page = 0, size = 20 } = {}) {
  const params = { page, size };
  if (role) params.role = role;
  if (status) params.status = status;
  if (search && search.trim()) params.search = search.trim();
  const response = await api.get("/admin/users", { params });
  return response.data;
}

export async function getUserById(id) {
  const response = await api.get(`/admin/users/${id}`);
  return response.data;
}

export async function updateUserStatus(id, status) {
  const response = await api.patch(`/admin/users/${id}/status`, { status });
  return response.data;
}

export async function updateUserRole(id, role) {
  const response = await api.patch(`/admin/users/${id}/role`, { role });
  return response.data;
}

// ---- Doctors ----
export async function getDoctors() {
  const response = await api.get("/admin/doctors");
  return Array.isArray(response.data) ? response.data : [];
}

export async function getDoctorById(id) {
  const response = await api.get(`/doctors/${id}`);
  return response.data;
}

export async function createDoctor(payload) {
  const response = await api.post("/admin/doctors", payload);
  return response.data;
}

export async function updateDoctor(id, payload) {
  const response = await api.put(`/admin/doctors/${id}`, payload);
  return response.data;
}

export async function updateDoctorStatus(id, status) {
  const response = await api.patch(`/admin/doctors/${id}/status`, { status });
  return response.data;
}

export async function getAdminDoctorAvailability(id) {
  const response = await api.get(`/admin/doctors/${id}/availability`);
  return response.data;
}

export async function updateAdminDoctorAvailability(id, weeklySchedule) {
  const response = await api.put(`/admin/doctors/${id}/availability`, {
    weeklySchedule,
  });
  return response.data;
}

// ---- Receptionists ----
export async function getReceptionists() {
  const response = await api.get("/admin/receptionists");
  return Array.isArray(response.data) ? response.data : [];
}

export async function getReceptionistById(id) {
  const response = await api.get(`/admin/receptionists/${id}`);
  return response.data;
}

export async function createReceptionist(payload) {
  const response = await api.post("/admin/receptionists", payload);
  return response.data;
}

export async function updateReceptionist(id, payload) {
  const response = await api.put(`/admin/receptionists/${id}`, payload);
  return response.data;
}

export async function updateReceptionistStatus(id, status) {
  const response = await api.patch(`/admin/receptionists/${id}/status`, {
    status,
  });
  return response.data;
}

// ---- Departments ----
export async function getDepartments() {
  const response = await api.get("/admin/departments");
  return Array.isArray(response.data) ? response.data : [];
}

export async function createDepartment(payload) {
  const response = await api.post("/admin/departments", payload);
  return response.data;
}

export async function updateDepartment(id, payload) {
  const response = await api.put(`/admin/departments/${id}`, payload);
  return response.data;
}

export async function updateDepartmentStatus(id, active) {
  const response = await api.patch(`/admin/departments/${id}/status`, { active });
  return response.data;
}

export async function deleteDepartment(id) {
  await api.delete(`/admin/departments/${id}`);
}

// ---- Appointments (read-only oversight) ----
export async function getAdminAppointments({
  date,
  status,
  departmentId,
  doctorId,
  bookingSource,
  page = 0,
  size = 20,
} = {}) {
  const params = { page, size };
  if (date) params.date = date;
  if (status) params.status = status;
  if (departmentId) params.departmentId = departmentId;
  if (doctorId) params.doctorId = doctorId;
  if (bookingSource) params.bookingSource = bookingSource;
  const response = await api.get("/admin/appointments", { params });
  return response.data;
}

export async function getAdminAppointmentById(id) {
  const response = await api.get(`/admin/appointments/${id}`);
  return response.data;
}

// ---- Queue Monitor ----
export async function getQueueMonitor(date) {
  const params = date ? { date } : undefined;
  const response = await api.get("/admin/queues", { params });
  return response.data;
}

// Actual backend mapping is GET /api/admin/queues/{doctorId}
export async function getDoctorQueueMonitor(doctorId, date) {
  const params = date ? { date } : undefined;
  const response = await api.get(`/admin/queues/${doctorId}`, { params });
  return response.data;
}

// ---- Audit Logs ----
export async function getAuditLogs({
  category,
  actor,
  fromDate,
  toDate,
  page = 0,
  size = 20,
} = {}) {
  const params = { page, size };
  if (category) params.category = category;
  if (actor && actor.trim()) params.actor = actor.trim();
  if (fromDate) params.fromDate = fromDate;
  if (toDate) params.toDate = toDate;
  const response = await api.get("/admin/audit-logs", { params });
  return response.data;
}

// ---- System Settings ----
export async function getSystemSettings() {
  const response = await api.get("/admin/settings");
  return response.data;
}

export async function updateSystemSettings(payload) {
  const response = await api.put("/admin/settings", payload);
  return response.data;
}

// ---- Notifications ----
export async function getNotifications(page = 0, size = 30) {
  const response = await api.get("/notifications", { params: { page, size } });
  return response.data;
}

export async function getUnreadNotificationCount() {
  const response = await api.get("/notifications/unread-count");
  return response.data;
}

export async function markNotificationAsRead(notificationId) {
  const response = await api.patch(`/notifications/${notificationId}/read`);
  return response.data;
}

export async function markAllNotificationsAsRead() {
  const response = await api.patch("/notifications/read-all");
  return response.data;
}
