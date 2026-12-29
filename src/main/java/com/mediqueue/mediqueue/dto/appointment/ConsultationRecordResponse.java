package com.mediqueue.mediqueue.dto.appointment;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record ConsultationRecordResponse(
		Long id,
		Long appointmentId,
		String appointmentCode,
		LocalDate appointmentDate,
		LocalTime appointmentTime,
		String tokenDisplay,
		String patientName,
		String patientCode,
		String doctorName,
		String departmentName,
		String roomNumber,
		String chiefComplaint,
		String observations,
		String diagnosis,
		String prescriptionNotes,
		String followUpRecommendation,
		Integer durationMinutes,
		String hospitalName,
		String hospitalPhone,
		String hospitalAddress,
		LocalDateTime completedAt,
		Instant updatedAt
) {
}
