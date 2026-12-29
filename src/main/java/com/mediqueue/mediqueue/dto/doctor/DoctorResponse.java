package com.mediqueue.mediqueue.dto.doctor;

import com.mediqueue.mediqueue.entity.Department;
import com.mediqueue.mediqueue.entity.Doctor;
import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.AvailabilityStatus;
import com.mediqueue.mediqueue.enums.UserStatus;

import java.math.BigDecimal;

public record DoctorResponse(
		Long id,
		Long userId,
		String fullName,
		String email,
		String phone,
		UserStatus accountStatus,
		Long departmentId,
		String departmentName,
		String departmentCode,
		String departmentFloor,
		String title,
		String specialization,
		String roomNumber,
		Integer experienceYears,
		BigDecimal consultationFee,
		Integer averageConsultationMinutes,
		AvailabilityStatus availabilityStatus,
		Boolean acceptingAppointments,
		String bio
) {
	public static DoctorResponse from(Doctor doctor) {
		User user = doctor.getUser();
		Department dept = doctor.getDepartment();
		return new DoctorResponse(
				doctor.getId(),
				user.getId(),
				user.getFullName(),
				user.getEmail(),
				user.getPhone(),
				user.getStatus(),
				dept.getId(),
				dept.getName(),
				dept.getCode(),
				dept.getFloor(),
				doctor.getTitle(),
				doctor.getSpecialization(),
				doctor.getRoomNumber(),
				doctor.getExperienceYears(),
				doctor.getConsultationFee(),
				doctor.getAverageConsultationMinutes(),
				doctor.getAvailabilityStatus(),
				doctor.getAcceptingAppointments(),
				doctor.getBio()
		);
	}
}
