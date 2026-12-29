package com.mediqueue.mediqueue.dto.doctor;

import com.mediqueue.mediqueue.enums.DayOfWeekCode;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;

public record DoctorScheduleSlotRequest(
		@NotNull(message = "Day of week is required.")
		DayOfWeekCode dayOfWeek,

		LocalTime morningStart,

		LocalTime morningEnd,

		LocalTime afternoonStart,

		LocalTime afternoonEnd,

		@Min(value = 5, message = "Slot duration must be at least 5 minutes.")
		@Max(value = 120, message = "Slot duration must not exceed 120 minutes.")
		Integer slotDurationMinutes,

		Boolean workingDay
) {
}
