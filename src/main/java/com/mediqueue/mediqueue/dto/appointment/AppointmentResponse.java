package com.mediqueue.mediqueue.dto.appointment;

import com.mediqueue.mediqueue.entity.Appointment;
import com.mediqueue.mediqueue.enums.AppointmentStatus;
import com.mediqueue.mediqueue.enums.BookingSource;
import com.mediqueue.mediqueue.enums.SessionType;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record AppointmentResponse(
		Long id,
		String appointmentCode,
		Integer tokenNumber,
		String tokenDisplay,
		AppointmentStatus status,
		BookingSource bookingSource,
		SessionType sessionType,
		LocalDate appointmentDate,
		LocalTime appointmentTime,
		String visitType,
		String reason,
		Long doctorId,
		String doctorName,
		String roomNumber,
		Long departmentId,
		String departmentName,
		String departmentCode,
		Long patientId,
		String patientCode,
		String patientName,
		LocalDateTime checkedInAt,
		LocalDateTime calledAt,
		LocalDateTime consultationStartedAt,
		LocalDateTime consultationCompletedAt,
		Integer estimatedWaitMinutes,
		Integer actualWaitMinutes
) {
	public static AppointmentResponse from(Appointment apt) {
		String tokenDisplay = apt.getQueueToken() != null
				? apt.getQueueToken().getTokenDisplay()
				: apt.getDepartment().getCode() + "-" + String.format("%03d", apt.getTokenNumber());

		return new AppointmentResponse(
				apt.getId(),
				apt.getAppointmentCode(),
				apt.getTokenNumber(),
				tokenDisplay,
				apt.getStatus(),
				apt.getBookingSource(),
				apt.getSessionType(),
				apt.getAppointmentDate(),
				apt.getAppointmentTime(),
				apt.getVisitType(),
				apt.getReason(),
				apt.getDoctor().getId(),
				apt.getDoctor().getUser().getFullName(),
				apt.getDoctor().getRoomNumber(),
				apt.getDepartment().getId(),
				apt.getDepartment().getName(),
				apt.getDepartment().getCode(),
				apt.getPatient().getId(),
				apt.getPatient().getPatientCode(),
				apt.getPatient().getFullName(),
				apt.getCheckedInAt(),
				apt.getCalledAt(),
				apt.getConsultationStartedAt(),
				apt.getConsultationCompletedAt(),
				apt.getEstimatedWaitMinutes(),
				apt.getActualWaitMinutes()
		);
	}
}
