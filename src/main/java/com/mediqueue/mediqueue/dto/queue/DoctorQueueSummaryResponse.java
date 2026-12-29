package com.mediqueue.mediqueue.dto.queue;

public record DoctorQueueSummaryResponse(
		Long doctorId,
		String doctorName,
		String departmentName,
		String roomNumber,
		long totalToday,
		long scheduledCount,
		long waitingCount,
		String currentServingToken,
		String nextEligibleToken,
		long completedCount,
		long cancelledCount,
		long noShowCount,
		int averageConsultationMinutes,
		int estimatedNextWaitMinutes
) {
}
