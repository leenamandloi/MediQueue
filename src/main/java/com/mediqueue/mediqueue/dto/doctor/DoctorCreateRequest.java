package com.mediqueue.mediqueue.dto.doctor;

import com.mediqueue.mediqueue.enums.AvailabilityStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record DoctorCreateRequest(
		@NotBlank(message = "Full name is required.")
		@Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
		String fullName,

		@NotBlank(message = "Email address is required.")
		@Email(message = "Please provide a valid email address.")
		@Size(max = 150, message = "Email must not exceed 150 characters.")
		String email,

		@NotBlank(message = "Mobile number is required.")
		@Pattern(
				regexp = "^[6-9][0-9]{9}$",
				message = "Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9."
		)
		String phone,

		@NotBlank(message = "Password is required.")
		@Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters.")
		@Pattern(
				regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$",
				message = "Password must include at least one uppercase letter, one lowercase letter, and one digit."
		)
		String password,

		@NotNull(message = "Department ID is required.")
		Long departmentId,

		@Size(max = 100, message = "Title must not exceed 100 characters.")
		String title,

		@Size(max = 100, message = "Specialization must not exceed 100 characters.")
		String specialization,

		@Size(max = 30, message = "Room number must not exceed 30 characters.")
		String roomNumber,

		@Min(value = 0, message = "Experience years cannot be negative.")
		@Max(value = 70, message = "Experience years seems invalid.")
		Integer experienceYears,

		@DecimalMin(value = "0.00", message = "Consultation fee cannot be negative.")
		BigDecimal consultationFee,

		@Min(value = 5, message = "Average consultation duration must be at least 5 minutes.")
		@Max(value = 120, message = "Average consultation duration must not exceed 120 minutes.")
		Integer averageConsultationMinutes,

		AvailabilityStatus availabilityStatus,

		Boolean acceptingAppointments,

		@Size(max = 500, message = "Bio must not exceed 500 characters.")
		String bio,

		@Valid
		List<DoctorScheduleSlotRequest> weeklySchedule
) {
}
