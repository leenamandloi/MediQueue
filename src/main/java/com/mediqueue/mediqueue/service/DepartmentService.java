package com.mediqueue.mediqueue.service;

import com.mediqueue.mediqueue.dto.department.DepartmentRequest;
import com.mediqueue.mediqueue.dto.department.DepartmentResponse;
import com.mediqueue.mediqueue.entity.Department;
import com.mediqueue.mediqueue.enums.AuditCategory;
import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.exception.ConflictException;
import com.mediqueue.mediqueue.exception.ResourceNotFoundException;
import com.mediqueue.mediqueue.repository.AppointmentRepository;
import com.mediqueue.mediqueue.repository.DepartmentRepository;
import com.mediqueue.mediqueue.repository.DoctorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DepartmentService {

	private final DepartmentRepository departmentRepository;
	private final DoctorRepository doctorRepository;
	private final AppointmentRepository appointmentRepository;
	private final AuditService auditService;

	public DepartmentService(
			DepartmentRepository departmentRepository,
			DoctorRepository doctorRepository,
			AppointmentRepository appointmentRepository,
			AuditService auditService
	) {
		this.departmentRepository = departmentRepository;
		this.doctorRepository = doctorRepository;
		this.appointmentRepository = appointmentRepository;
		this.auditService = auditService;
	}

	@Transactional(readOnly = true)
	public List<DepartmentResponse> getActiveDepartments() {
		return departmentRepository.findByActiveTrueOrderByNameAsc().stream()
				.map(dept -> DepartmentResponse.from(
						dept,
						doctorRepository.countByDepartmentIdAndUserStatus(dept.getId(), UserStatus.ACTIVE)
				))
				.toList();
	}

	@Transactional(readOnly = true)
	public List<DepartmentResponse> getAllDepartmentsForAdmin() {
		return departmentRepository.findAllByOrderByNameAsc().stream()
				.map(dept -> DepartmentResponse.from(
						dept,
						doctorRepository.countByDepartmentIdAndUserStatus(dept.getId(), UserStatus.ACTIVE)
				))
				.toList();
	}

	@Transactional(readOnly = true)
	public DepartmentResponse getDepartmentById(Long id) {
		Department dept = departmentRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));
		long activeDoctorCount = doctorRepository.countByDepartmentIdAndUserStatus(dept.getId(), UserStatus.ACTIVE);
		return DepartmentResponse.from(dept, activeDoctorCount);
	}

	@Transactional
	public DepartmentResponse createDepartment(DepartmentRequest request) {
		String name = request.name().trim();
		String code = request.code().trim().toUpperCase();

		if (departmentRepository.existsByNameIgnoreCase(name)) {
			throw new ConflictException("A department with this name already exists.");
		}
		if (departmentRepository.existsByCodeIgnoreCase(code)) {
			throw new ConflictException("A department with this code already exists.");
		}

		Department dept = new Department();
		dept.setName(name);
		dept.setCode(code);
		dept.setDescription(trimToNull(request.description()));
		dept.setFloor(trimToNull(request.floor()));
		dept.setDailyCapacity(request.dailyCapacity());
		dept.setActive(true);
		dept.setQueuePaused(false);

		Department saved = departmentRepository.save(dept);
		auditService.logCurrentActor(
				AuditCategory.DEPARTMENT,
				"Department Created",
				"DEPARTMENT",
				String.valueOf(saved.getId()),
				"Created department " + saved.getName() + " (code " + saved.getCode() + ")."
		);
		return DepartmentResponse.from(saved, 0L);
	}

	@Transactional
	public DepartmentResponse updateDepartment(Long id, DepartmentRequest request) {
		Department dept = departmentRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));

		String name = request.name().trim();
		String code = request.code().trim().toUpperCase();

		departmentRepository.findByNameIgnoreCase(name)
				.filter(existing -> !existing.getId().equals(id))
				.ifPresent(existing -> {
					throw new ConflictException("Another department with this name already exists.");
				});
		departmentRepository.findByCodeIgnoreCase(code)
				.filter(existing -> !existing.getId().equals(id))
				.ifPresent(existing -> {
					throw new ConflictException("Another department with this code already exists.");
				});

		dept.setName(name);
		dept.setCode(code);
		dept.setDescription(trimToNull(request.description()));
		dept.setFloor(trimToNull(request.floor()));
		dept.setDailyCapacity(request.dailyCapacity());

		Department saved = departmentRepository.save(dept);
		auditService.logCurrentActor(
				AuditCategory.DEPARTMENT,
				"Department Updated",
				"DEPARTMENT",
				String.valueOf(saved.getId()),
				"Updated department " + saved.getName() + " (code " + saved.getCode() + ")."
		);
		long doctorCount = doctorRepository.countByDepartmentIdAndUserStatus(saved.getId(), UserStatus.ACTIVE);
		return DepartmentResponse.from(saved, doctorCount);
	}

	@Transactional
	public DepartmentResponse updateDepartmentStatus(Long id, boolean active) {
		Department dept = departmentRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));
		dept.setActive(active);
		Department saved = departmentRepository.save(dept);
		auditService.logCurrentActor(
				AuditCategory.DEPARTMENT,
				active ? "Department Activated" : "Department Deactivated",
				"DEPARTMENT",
				String.valueOf(saved.getId()),
				"Set department " + saved.getName() + " active=" + active + "."
		);
		long doctorCount = doctorRepository.countByDepartmentIdAndUserStatus(saved.getId(), UserStatus.ACTIVE);
		return DepartmentResponse.from(saved, doctorCount);
	}

	@Transactional
	public void deleteDepartment(Long id) {
		Department dept = departmentRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));

		long doctorCount = doctorRepository.countByDepartmentId(id);
		if (doctorCount > 0) {
			throw new ConflictException(
					"Cannot delete department with " + doctorCount + " assigned doctor(s). Reassign them first."
			);
		}
		long appointmentCount = appointmentRepository.countByDepartmentId(id);
		if (appointmentCount > 0) {
			throw new ConflictException(
					"Cannot delete department with " + appointmentCount + " associated appointment(s)."
			);
		}
		Long deptId = dept.getId();
		String deptName = dept.getName();
		String deptCode = dept.getCode();
		departmentRepository.delete(dept);
		auditService.logCurrentActor(
				AuditCategory.DEPARTMENT,
				"Department Deleted",
				"DEPARTMENT",
				String.valueOf(deptId),
				"Deleted department " + deptName + " (code " + deptCode + ")."
		);
	}

	private String trimToNull(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}
}
