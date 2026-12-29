package com.mediqueue.mediqueue.dto.doctor;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record DoctorWeeklyScheduleRequest(
		@NotNull(message = "Weekly schedule list is required.")
		@Valid
		List<DoctorScheduleSlotRequest> weeklySchedule
) {
}
