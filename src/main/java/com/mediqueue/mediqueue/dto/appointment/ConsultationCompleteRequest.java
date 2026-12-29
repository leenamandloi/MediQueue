package com.mediqueue.mediqueue.dto.appointment;

import com.mediqueue.mediqueue.enums.AppointmentStatus;
import jakarta.validation.constraints.Size;

public record ConsultationCompleteRequest(
		@Size(max = 2000, message = "Chief complaint must not exceed 2000 characters.")
		String chiefComplaint,

		@Size(max = 4000, message = "Observations must not exceed 4000 characters.")
		String observations,

		@Size(max = 255, message = "Diagnosis must not exceed 255 characters.")
		String diagnosis,

		@Size(max = 4000, message = "Prescription notes must not exceed 4000 characters.")
		String prescriptionNotes,

		@Size(max = 500, message = "Follow-up recommendation must not exceed 500 characters.")
		String followUpRecommendation
) {
	public record QueueActionResponse(
			Long appointmentId,
			String tokenDisplay,
			AppointmentStatus status,
			Long consultationRecordId,
			Integer durationMinutes,
			String message
	) {
	}
}
