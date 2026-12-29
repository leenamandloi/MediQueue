package com.mediqueue.mediqueue.dto.admin;

import com.mediqueue.mediqueue.enums.UserStatus;
import jakarta.validation.constraints.NotNull;

public record UserStatusUpdateRequest(
		@NotNull(message = "Status is required.")
		UserStatus status
) {
}
