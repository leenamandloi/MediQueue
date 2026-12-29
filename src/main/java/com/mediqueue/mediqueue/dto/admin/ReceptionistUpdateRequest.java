package com.mediqueue.mediqueue.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ReceptionistUpdateRequest(
		@NotBlank(message = "Full name is required.")
		@Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
		String fullName,

		@NotBlank(message = "Mobile number is required.")
		@Pattern(
				regexp = "^[6-9][0-9]{9}$",
				message = "Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9."
		)
		String phone,

		@NotNull(message = "Department ID is required.")
		Long departmentId,

		@NotBlank(message = "Desk location is required.")
		@Size(max = 100, message = "Desk location must not exceed 100 characters.")
		String deskLocation,

		@Size(max = 100, message = "Shift label must not exceed 100 characters.")
		String shiftLabel
) {
}
