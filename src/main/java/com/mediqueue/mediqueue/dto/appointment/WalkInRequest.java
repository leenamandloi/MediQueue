package com.mediqueue.mediqueue.dto.appointment;

import com.mediqueue.mediqueue.enums.Gender;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

public record WalkInRequest(
		@NotBlank(message = "Patient full name is required.")
		@Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
		String fullName,

		@NotBlank(message = "Mobile number is required.")
		@Pattern(
				regexp = "^[6-9][0-9]{9}$",
				message = "Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9."
		)
		String phone,

		@Min(value = 0, message = "Age cannot be negative.")
		@Max(value = 120, message = "Age seems invalid.")
		Integer age,

		Gender gender,

		@NotNull(message = "Doctor ID is required.")
		Long doctorId,

		@NotNull(message = "Department ID is required.")
		Long departmentId,

		LocalDate appointmentDate,

		LocalTime appointmentTime,

		@Size(max = 60, message = "Visit type must not exceed 60 characters.")
		String visitType,

		@NotBlank(message = "Reason for visit is required.")
		@Size(max = 500, message = "Reason must not exceed 500 characters.")
		String reason
) {
}
