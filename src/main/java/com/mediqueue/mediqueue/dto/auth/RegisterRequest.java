package com.mediqueue.mediqueue.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
		@NotBlank(message = "Full name is required.")
		@Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
		String fullName,

		@NotBlank(message = "Email address is required.")
		@Email(message = "Please provide a valid email address.")
		@Size(max = 150, message = "Email address must not exceed 150 characters.")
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
		String password
) {
}
