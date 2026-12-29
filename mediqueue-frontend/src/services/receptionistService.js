import api from "./api";

// Reusable Receptionist Dashboard API service.
// Uses the shared Axios client (baseURL + Bearer JWT + 401/403 handling).
// Receptionist identity is strictly derived from the authenticated JWT on the backend.

export async function getReceptionistAppointments(date) {
  const params = date ? { date } : undefined;
  const response = await api.get("/receptionist/appointments", { params });
  return Array.isArray(response.data) ? response.data : [];
}

export async function registerWalkIn(walkInData) {
  // Send only exact WalkInRequest fields supported by the backend.
  const payload = {
    fullName: walkInData.fullName.trim(),
    phone: walkInData.phone.trim(),
    age:
      walkInData.age === "" || walkInData.age === null || walkInData.age === undefined
        ? null
        : Number(walkInData.age),
    gender: walkInData.gender || null,
    doctorId: Number(walkInData.doctorId),
    departmentId: Number(walkInData.departmentId),
    appointmentDate: walkInData.appointmentDate || undefined,
    visitType: walkInData.visitType || undefined,
    reason: walkInData.reason.trim(),
  };
  const response = await api.post("/receptionist/walk-ins", payload);
  return response.data;
}

export async function checkInAppointment(appointmentId) {
  const response = await api.patch(
    `/receptionist/appointments/${appointmentId}/check-in`
  );
  return response.data;
}

export async function getDepartmentQueues(date) {
  const params = date ? { date } : undefined;
  const response = await api.get("/receptionist/queues", { params });
  return Array.isArray(response.data) ? response.data : [];
}

export async function getDepartments() {
  const response = await api.get("/departments");
  return Array.isArray(response.data) ? response.data : [];
}

export async function getDoctors() {
  const response = await api.get("/doctors");
  return Array.isArray(response.data) ? response.data : [];
}

export async function getNotifications(page = 0, size = 30) {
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
