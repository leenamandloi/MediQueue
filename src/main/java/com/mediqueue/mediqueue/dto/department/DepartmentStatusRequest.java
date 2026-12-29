package com.mediqueue.mediqueue.dto.department;

import jakarta.validation.constraints.NotNull;

public record DepartmentStatusRequest(
		@NotNull(message = "Active flag is required.")
		Boolean active
) {
}
