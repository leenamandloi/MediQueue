package com.mediqueue.mediqueue.dto.doctor;

import com.mediqueue.mediqueue.entity.DoctorAvailability;
import com.mediqueue.mediqueue.enums.AvailabilityStatus;
import com.mediqueue.mediqueue.enums.DayOfWeekCode;

import java.time.LocalTime;
import java.util.List;

public record DoctorAvailabilityResponse(
		Long doctorId,
		String doctorName,
		AvailabilityStatus availabilityStatus,
		Boolean acceptingAppointments,
		Integer averageConsultationMinutes,
		List<ScheduleSlot> weeklySchedule
) {
	public record ScheduleSlot(
			Long id,
			DayOfWeekCode dayOfWeek,
			LocalTime morningStart,
			LocalTime morningEnd,
			LocalTime afternoonStart,
			LocalTime afternoonEnd,
			Integer slotDurationMinutes,
			Boolean workingDay
	) {
		public static ScheduleSlot from(DoctorAvailability availability) {
			return new ScheduleSlot(
					availability.getId(),
					availability.getDayOfWeek(),
					availability.getMorningStart(),
					availability.getMorningEnd(),
					availability.getAfternoonStart(),
					availability.getAfternoonEnd(),
					availability.getSlotDurationMinutes(),
					availability.getWorkingDay()
			);
		}
	}
}
