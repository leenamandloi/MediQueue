import api from "./api";

// Reusable Doctor Dashboard API service.
// Uses the shared Axios client (baseURL + Bearer JWT + 401/403 handling).
// Doctor identity and ownership are strictly derived from the authenticated JWT on the backend.

export async function getDoctorQueue(date) {
  const params = date ? { date } : undefined;
  const response = await api.get("/doctor/queue", { params });
  return Array.isArray(response.data) ? response.data : [];
}

export async function getDoctorQueueSummary(date) {
  const params = date ? { date } : undefined;
  const response = await api.get("/doctor/queue/summary", { params });
  return response.data;
}

export async function callNextPatient(appointmentId) {
  const response = await api.post(`/doctor/queue/${appointmentId}/call-next`);
  return response.data;
}

export async function startConsultation(appointmentId) {
  const response = await api.post(`/doctor/queue/${appointmentId}/start`);
  return response.data;
}

export async function completeConsultation(appointmentId, notes) {
  // Send only exact ConsultationCompleteRequest fields when provided.
  const payload = notes
    ? {
        chiefComplaint: notes.chiefComplaint?.trim() || null,
        observations: notes.observations?.trim() || null,
        diagnosis: notes.diagnosis?.trim() || null,
        prescriptionNotes: notes.prescriptionNotes?.trim() || null,
        followUpRecommendation: notes.followUpRecommendation?.trim() || null,
      }
    : undefined;
  const response = await api.post(
    `/doctor/queue/${appointmentId}/complete`,
    payload
  );
  return response.data;
}

export async function markNoShow(appointmentId) {
  const response = await api.post(`/doctor/queue/${appointmentId}/no-show`);
  return response.data;
}

export async function getConsultationRecord(appointmentId) {
  const response = await api.get(`/doctor/queue/${appointmentId}/consultation`);
  return response.data;
}

export async function updateConsultationRecord(appointmentId, notes) {
  const payload = {
    chiefComplaint: notes.chiefComplaint?.trim() || null,
    observations: notes.observations?.trim() || null,
    diagnosis: notes.diagnosis?.trim() || null,
    prescriptionNotes: notes.prescriptionNotes?.trim() || null,
    followUpRecommendation: notes.followUpRecommendation?.trim() || null,
  };
  const response = await api.put(
    `/doctor/queue/${appointmentId}/consultation`,
    payload
  );
  return response.data;
}

export async function getDoctorProfileById(doctorId) {
  const response = await api.get(`/doctors/${doctorId}`);
  return response.data;
}

export async function getDoctorAvailabilityById(doctorId) {
  const response = await api.get(`/doctors/${doctorId}/availability`);
  return response.data;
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
