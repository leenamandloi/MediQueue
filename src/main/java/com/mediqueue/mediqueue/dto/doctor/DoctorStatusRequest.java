package com.mediqueue.mediqueue.dto.doctor;

import com.mediqueue.mediqueue.enums.UserStatus;
import jakarta.validation.constraints.NotNull;

public record DoctorStatusRequest(
		@NotNull(message = "Status is required.")
		UserStatus status
) {
}
