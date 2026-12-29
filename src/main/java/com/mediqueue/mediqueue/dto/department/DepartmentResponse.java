package com.mediqueue.mediqueue.dto.department;

import com.mediqueue.mediqueue.entity.Department;

public record DepartmentResponse(
		Long id,
		String name,
		String code,
		String description,
		String floor,
		Integer dailyCapacity,
		Boolean active,
		Boolean queuePaused,
		long doctorCount
) {
	public static DepartmentResponse from(Department dept, long doctorCount) {
		return new DepartmentResponse(
				dept.getId(),
				dept.getName(),
				dept.getCode(),
				dept.getDescription(),
				dept.getFloor(),
				dept.getDailyCapacity(),
				dept.getActive(),
				dept.getQueuePaused(),
				doctorCount
		);
	}
}
