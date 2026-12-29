package com.mediqueue.mediqueue.dto.queue;

import java.util.List;

public record DepartmentQueueSummaryResponse(
		Long departmentId,
		String departmentName,
		String departmentCode,
		Boolean queuePaused,
		String currentServingToken,
		long waitingCount,
		long completedCount,
		long totalToday,
		String nextEligibleToken,
		int estimatedWaitMinutes,
		List<String> assignedDoctors
) {
}
