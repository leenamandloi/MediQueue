package com.mediqueue.mediqueue.dto.appointment;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

public record BookAppointmentRequest(
		@NotNull(message = "Doctor ID is required.")
		Long doctorId,

		@NotNull(message = "Department ID is required.")
		Long departmentId,

		@NotNull(message = "Appointment date is required.")
		LocalDate appointmentDate,

		@NotNull(message = "Appointment time is required.")
		LocalTime appointmentTime,

		@Size(max = 60, message = "Visit type must not exceed 60 characters.")
		String visitType,

		@Size(max = 500, message = "Reason must not exceed 500 characters.")
		String reason
) {
}
