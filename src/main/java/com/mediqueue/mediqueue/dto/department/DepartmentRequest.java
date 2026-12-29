package com.mediqueue.mediqueue.dto.department;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record DepartmentRequest(
		@NotBlank(message = "Department name is required.")
		@Size(min = 2, max = 100, message = "Department name must be between 2 and 100 characters.")
		String name,

		@NotBlank(message = "Department code is required.")
		@Pattern(regexp = "^[A-Za-z0-9]{1,5}$", message = "Department code must be 1 to 5 alphanumeric characters.")
		String code,

		@Size(max = 1000, message = "Description must not exceed 1000 characters.")
		String description,

		@Size(max = 80, message = "Floor must not exceed 80 characters.")
		String floor,

		@NotNull(message = "Daily capacity is required.")
		@Min(value = 1, message = "Daily capacity must be at least 1.")
		@Max(value = 500, message = "Daily capacity must not exceed 500.")
		Integer dailyCapacity
) {
}
