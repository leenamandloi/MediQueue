package com.mediqueue.mediqueue.dto.queue;

import com.mediqueue.mediqueue.enums.AppointmentStatus;

import java.time.LocalDate;
import java.time.LocalTime;

public record PatientQueueStatusResponse(
		Long appointmentId,
		String tokenDisplay,
		Integer tokenNumber,
		AppointmentStatus status,
		LocalDate appointmentDate,
		LocalTime appointmentTime,
		String doctorName,
		String departmentName,
		String roomNumber,
		String nowServingToken,
		long peopleAhead,
		long completedCount,
		int estimatedWaitMinutes
) {
}
