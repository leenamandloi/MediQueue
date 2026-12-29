import api from "./api";

// Reusable Patient Dashboard API service.
// Uses the shared Axios client (baseURL + Bearer JWT + 401/403 handling).

export async function getDepartments() {
  const response = await api.get("/departments");
  return Array.isArray(response.data) ? response.data : [];
}

export async function getDoctors() {
  const response = await api.get("/doctors");
  return Array.isArray(response.data) ? response.data : [];
}

export async function getDoctorsByDepartment(departmentId) {
  const response = await api.get(`/doctors/department/${departmentId}`);
  return Array.isArray(response.data) ? response.data : [];
}

export async function getDoctorAvailability(doctorId) {
  const response = await api.get(`/doctors/${doctorId}/availability`);
  return response.data;
}

export async function getDoctorBookedSlots(doctorId, date) {
  const response = await api.get(`/doctors/${doctorId}/booked-slots`, {
    params: { date },
  });
  return Array.isArray(response.data) ? response.data : [];
}

export async function getAppointments() {
  const response = await api.get("/patient/appointments");
  return Array.isArray(response.data) ? response.data : [];
}

export async function getAppointmentById(appointmentId) {
  const response = await api.get(`/patient/appointments/${appointmentId}`);
  return response.data;
}

export async function bookAppointment(appointmentData) {
  // Explicitly send only BookAppointmentRequest fields; never send patientId.
  const payload = {
    doctorId: appointmentData.doctorId,
    departmentId: appointmentData.departmentId,
    appointmentDate: appointmentData.appointmentDate,
    appointmentTime: appointmentData.appointmentTime,
    visitType: appointmentData.visitType,
    reason: appointmentData.reason,
  };
  const response = await api.post("/patient/appointments", payload);
  return response.data;
}

export async function cancelAppointment(appointmentId) {
  const response = await api.patch(`/patient/appointments/${appointmentId}/cancel`);
  return response.data;
}

export async function getQueueStatus(appointmentId) {
  const response = await api.get(`/patient/queue/${appointmentId}`);
  return response.data;
}

export async function getNotifications(page = 0, size = 20) {
  const response = await api.get("/notifications", {
    params: { page, size },
  });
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
