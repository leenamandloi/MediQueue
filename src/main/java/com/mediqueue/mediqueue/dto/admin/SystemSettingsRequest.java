package com.mediqueue.mediqueue.dto.admin;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalTime;

public record SystemSettingsRequest(
		@NotBlank(message = "Hospital name is required.")
		@Size(min = 2, max = 150, message = "Hospital name must be between 2 and 150 characters.")
		String hospitalName,

		@Email(message = "Please provide a valid contact email.")
		@Size(max = 150, message = "Contact email must not exceed 150 characters.")
		String contactEmail,

		@Pattern(regexp = "^$|^[+]?[0-9\\s\\-()]{7,25}$", message = "Please provide a valid contact phone.")
		String contactPhone,

		@Size(max = 300, message = "Address must not exceed 300 characters.")
		String address,

		@NotBlank(message = "Working days are required.")
		@Pattern(
				regexp = "^(MON|TUE|WED|THU|FRI|SAT|SUN)(,(MON|TUE|WED|THU|FRI|SAT|SUN))*$",
				message = "Working days must be comma-separated day codes (MON..SUN)."
		)
		String workingDays,

		@NotNull(message = "Opening time is required.")
		LocalTime openingTime,

		@NotNull(message = "Closing time is required.")
		LocalTime closingTime,

		@NotNull(message = "Default consultation duration is required.")
		@Min(value = 5, message = "Default consultation duration must be at least 5 minutes.")
		@Max(value = 120, message = "Default consultation duration must not exceed 120 minutes.")
		Integer defaultConsultationMinutes,

		@NotNull(message = "Max wait alert threshold is required.")
		@Min(value = 5, message = "Max wait alert threshold must be at least 5 minutes.")
		@Max(value = 240, message = "Max wait alert threshold must not exceed 240 minutes.")
		Integer maxWaitAlertMinutes,

		@NotNull(message = "Auto assign tokens flag is required.")
		Boolean autoAssignTokens,

		@NotNull(message = "Enable email alerts flag is required.")
		Boolean enableEmailAlerts,

		@NotNull(message = "Enable SMS alerts flag is required.")
		Boolean enableSmsAlerts
) {
}
