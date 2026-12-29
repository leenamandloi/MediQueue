package com.mediqueue.mediqueue.dto.admin;

import java.time.LocalDate;
import java.util.List;

public record AdminQueueSummaryResponse(
		LocalDate date,
		List<DepartmentQueueView> departments,
		List<DoctorQueueView> doctors
) {
	public record DepartmentQueueView(
			Long departmentId,
			String departmentName,
			String departmentCode,
			Boolean queuePaused,
			long totalAppointments,
			long waitingCount,
			long calledCount,
			long inConsultationCount,
			long completedCount,
			long noShowCount,
			String currentServingToken,
			int estimatedWaitMinutes
	) {
	}

	public record DoctorQueueView(
			Long doctorId,
			String doctorName,
			Long departmentId,
			String departmentName,
			String roomNumber,
			long totalAppointments,
			long waitingCount,
			long calledCount,
			long inConsultationCount,
			long completedCount,
			long noShowCount,
			String currentServingToken,
			int averageConsultationMinutes,
			int estimatedWaitMinutes
	) {
	}
}
