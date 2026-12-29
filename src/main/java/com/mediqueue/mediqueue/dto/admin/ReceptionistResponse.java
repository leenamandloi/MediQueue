package com.mediqueue.mediqueue.dto.admin;

import com.mediqueue.mediqueue.entity.Department;
import com.mediqueue.mediqueue.entity.Receptionist;
import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.UserStatus;

public record ReceptionistResponse(
		Long id,
		Long userId,
		String fullName,
		String email,
		String phone,
		UserStatus status,
		Long departmentId,
		String departmentName,
		String deskLocation,
		String shiftLabel
) {
	public static ReceptionistResponse from(Receptionist receptionist) {
		User user = receptionist.getUser();
		Department dept = receptionist.getDepartment();
		return new ReceptionistResponse(
				receptionist.getId(),
				user.getId(),
				user.getFullName(),
				user.getEmail(),
				user.getPhone(),
				user.getStatus(),
				dept.getId(),
				dept.getName(),
				receptionist.getDeskLocation(),
				receptionist.getShiftLabel()
		);
	}
}
