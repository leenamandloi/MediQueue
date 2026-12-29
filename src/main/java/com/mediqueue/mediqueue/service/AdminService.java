package com.mediqueue.mediqueue.service;

import com.mediqueue.mediqueue.dto.admin.AdminQueueSummaryResponse;
import com.mediqueue.mediqueue.dto.admin.AuditLogResponse;
import com.mediqueue.mediqueue.dto.admin.ReceptionistCreateRequest;
import com.mediqueue.mediqueue.dto.admin.ReceptionistResponse;
import com.mediqueue.mediqueue.dto.admin.ReceptionistUpdateRequest;
import com.mediqueue.mediqueue.dto.admin.SystemSettingsRequest;
import com.mediqueue.mediqueue.dto.admin.SystemSettingsResponse;
import com.mediqueue.mediqueue.dto.appointment.AppointmentResponse;
import com.mediqueue.mediqueue.dto.auth.UserProfileResponse;
import com.mediqueue.mediqueue.dto.common.PagedResponse;
import com.mediqueue.mediqueue.entity.Appointment;
import com.mediqueue.mediqueue.entity.Department;
import com.mediqueue.mediqueue.entity.Doctor;
import com.mediqueue.mediqueue.entity.Receptionist;
import com.mediqueue.mediqueue.entity.SystemSetting;
import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.AppointmentStatus;
import com.mediqueue.mediqueue.enums.AuditCategory;
import com.mediqueue.mediqueue.enums.BookingSource;
import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.event.AdminUserEvent;
import com.mediqueue.mediqueue.exception.BadRequestException;
import com.mediqueue.mediqueue.exception.ConflictException;
import com.mediqueue.mediqueue.exception.ResourceNotFoundException;
import com.mediqueue.mediqueue.repository.AppointmentRepository;
import com.mediqueue.mediqueue.repository.AuditLogRepository;
import com.mediqueue.mediqueue.repository.DepartmentRepository;
import com.mediqueue.mediqueue.repository.DoctorRepository;
import com.mediqueue.mediqueue.repository.ReceptionistRepository;
import com.mediqueue.mediqueue.repository.SystemSettingRepository;
import com.mediqueue.mediqueue.repository.UserRepository;
import com.mediqueue.mediqueue.security.Role;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.List;

@Service
public class AdminService {

	private static final Long SETTINGS_SINGLETON_ID = 1L;

	private final UserRepository userRepository;
	private final ReceptionistRepository receptionistRepository;
	private final DepartmentRepository departmentRepository;
	private final DoctorRepository doctorRepository;
	private final AppointmentRepository appointmentRepository;
	private final AuditLogRepository auditLogRepository;
	private final SystemSettingRepository settingRepository;
	private final PasswordEncoder passwordEncoder;
	private final AuditService auditService;
	private final QueueTokenService queueTokenService;
	private final ApplicationEventPublisher eventPublisher;

	public AdminService(
			UserRepository userRepository,
			ReceptionistRepository receptionistRepository,
			DepartmentRepository departmentRepository,
			DoctorRepository doctorRepository,
			AppointmentRepository appointmentRepository,
			AuditLogRepository auditLogRepository,
			SystemSettingRepository settingRepository,
			PasswordEncoder passwordEncoder,
			AuditService auditService,
			QueueTokenService queueTokenService,
			ApplicationEventPublisher eventPublisher
	) {
		this.userRepository = userRepository;
		this.receptionistRepository = receptionistRepository;
		this.departmentRepository = departmentRepository;
		this.doctorRepository = doctorRepository;
		this.appointmentRepository = appointmentRepository;
		this.auditLogRepository = auditLogRepository;
		this.settingRepository = settingRepository;
		this.passwordEncoder = passwordEncoder;
		this.auditService = auditService;
		this.queueTokenService = queueTokenService;
		this.eventPublisher = eventPublisher;
	}

	// =========================================================================
	// 1. User Management
	// =========================================================================
	@Transactional(readOnly = true)
	public PagedResponse<UserProfileResponse> getUsers(
			Role role,
			UserStatus status,
			String search,
			int page,
			int size
	) {
		String cleanSearch = (search == null || search.isBlank()) ? null : search.trim();
		Pageable pageable = PagedResponse.safePageable(page, size);
		Page<UserProfileResponse> result = userRepository
				.findAdminUsers(role, status, cleanSearch, pageable)
				.map(UserProfileResponse::from);
		return PagedResponse.from(result);
	}

	@Transactional(readOnly = true)
	public UserProfileResponse getUserById(Long id) {
		User user = userRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
		return UserProfileResponse.from(user);
	}

	@Transactional
	public UserProfileResponse updateUserStatus(String adminEmail, Long id, UserStatus nextStatus) {
		User target = userRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
		if (target.getEmail().equalsIgnoreCase(adminEmail) && nextStatus == UserStatus.INACTIVE) {
			throw new BadRequestException("Administrators cannot deactivate their own account.");
		}
		if (target.getStatus() == nextStatus) {
			throw new ConflictException("User account is already " + nextStatus + ".");
		}

		target.setStatus(nextStatus);
		User saved = userRepository.save(target);
		auditService.logCurrentActor(
				AuditCategory.USER,
				nextStatus == UserStatus.ACTIVE ? "User Activated" : "User Deactivated",
				"USER",
				String.valueOf(saved.getId()),
				"Changed account status for " + saved.getFullName() + " to " + nextStatus + "."
		);
		eventPublisher.publishEvent(AdminUserEvent.statusUpdated(
				saved.getId(),
				saved.getFullName(),
				saved.getRole(),
				saved.getStatus()
		));
		return UserProfileResponse.from(saved);
	}

	@Transactional
	public UserProfileResponse updateUserRole(String adminEmail, Long id, Role nextRole) {
		User target = userRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
		if (target.getEmail().equalsIgnoreCase(adminEmail) && nextRole != Role.ADMIN) {
			throw new BadRequestException("Administrators cannot remove their own ADMIN role.");
		}
		if (target.getRole() == nextRole) {
			throw new ConflictException("User already has role " + nextRole + ".");
		}
		Role previous = target.getRole();
		target.setRole(nextRole);
		User saved = userRepository.save(target);
		auditService.logCurrentActor(
				AuditCategory.USER,
				"User Role Changed",
				"USER",
				String.valueOf(saved.getId()),
				"Changed role for " + saved.getFullName() + " from " + previous + " to " + nextRole + "."
		);
		eventPublisher.publishEvent(AdminUserEvent.roleUpdated(
				saved.getId(),
				saved.getFullName(),
				saved.getRole(),
				saved.getStatus()
		));
		return UserProfileResponse.from(saved);
	}

	// =========================================================================
	// 2. Receptionist Management
	// =========================================================================
	@Transactional(readOnly = true)
	public List<ReceptionistResponse> getReceptionists() {
		return receptionistRepository.findAllWithDetails().stream()
				.map(ReceptionistResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public ReceptionistResponse getReceptionistById(Long id) {
		Receptionist rec = receptionistRepository.findByIdWithDetails(id)
				.orElseThrow(() -> new ResourceNotFoundException("Receptionist not found with id: " + id));
		return ReceptionistResponse.from(rec);
	}

	@Transactional
	public ReceptionistResponse createReceptionist(ReceptionistCreateRequest request) {
		String email = request.email().trim().toLowerCase();
		if (userRepository.existsByEmailIgnoreCase(email)) {
			throw new ConflictException("An account with this email address already exists.");
		}
		Department dept = departmentRepository.findById(request.departmentId())
				.orElseThrow(() -> new ResourceNotFoundException(
						"Department not found with id: " + request.departmentId()
				));

		User user = new User();
		user.setFullName(request.fullName().trim());
		user.setEmail(email);
		user.setPhone(request.phone().trim());
		user.setPassword(passwordEncoder.encode(request.password()));
		user.setRole(Role.RECEPTIONIST);
		user.setStatus(UserStatus.ACTIVE);
		User savedUser = userRepository.save(user);

		Receptionist receptionist = new Receptionist();
		receptionist.setUser(savedUser);
		receptionist.setDepartment(dept);
		receptionist.setDeskLocation(request.deskLocation().trim());
		receptionist.setShiftLabel(trimToNull(request.shiftLabel()));
		Receptionist saved = receptionistRepository.save(receptionist);

		auditService.logCurrentActor(
				AuditCategory.USER,
				"Receptionist Created",
				"RECEPTIONIST",
				String.valueOf(saved.getId()),
				"Created receptionist account for " + savedUser.getFullName() + " assigned to " + dept.getName() + "."
		);
		eventPublisher.publishEvent(AdminUserEvent.userCreated(
				savedUser.getId(),
				savedUser.getFullName(),
				savedUser.getRole(),
				savedUser.getStatus()
		));
		return ReceptionistResponse.from(saved);
	}

	@Transactional
	public ReceptionistResponse updateReceptionist(Long id, ReceptionistUpdateRequest request) {
		Receptionist receptionist = receptionistRepository.findByIdWithDetails(id)
				.orElseThrow(() -> new ResourceNotFoundException("Receptionist not found with id: " + id));
		Department dept = departmentRepository.findById(request.departmentId())
				.orElseThrow(() -> new ResourceNotFoundException(
						"Department not found with id: " + request.departmentId()
				));

		User user = receptionist.getUser();
		user.setFullName(request.fullName().trim());
		user.setPhone(request.phone().trim());
		userRepository.save(user);

		receptionist.setDepartment(dept);
		receptionist.setDeskLocation(request.deskLocation().trim());
		receptionist.setShiftLabel(trimToNull(request.shiftLabel()));
		Receptionist saved = receptionistRepository.save(receptionist);

		auditService.logCurrentActor(
				AuditCategory.USER,
				"Receptionist Updated",
				"RECEPTIONIST",
				String.valueOf(saved.getId()),
				"Updated receptionist profile for " + user.getFullName() + "."
		);
		return ReceptionistResponse.from(saved);
	}

	@Transactional
	public ReceptionistResponse updateReceptionistStatus(Long id, UserStatus nextStatus) {
		Receptionist receptionist = receptionistRepository.findByIdWithDetails(id)
				.orElseThrow(() -> new ResourceNotFoundException("Receptionist not found with id: " + id));
		User user = receptionist.getUser();
		if (user.getStatus() == nextStatus) {
			throw new ConflictException("Receptionist account is already " + nextStatus + ".");
		}
		user.setStatus(nextStatus);
		userRepository.save(user);

		auditService.logCurrentActor(
				AuditCategory.USER,
				nextStatus == UserStatus.ACTIVE ? "Receptionist Activated" : "Receptionist Deactivated",
				"RECEPTIONIST",
				String.valueOf(receptionist.getId()),
				"Changed receptionist " + user.getFullName() + " status to " + nextStatus + "."
		);
		eventPublisher.publishEvent(AdminUserEvent.statusUpdated(
				user.getId(),
				user.getFullName(),
				user.getRole(),
				user.getStatus()
		));
		return ReceptionistResponse.from(receptionist);
	}

	// =========================================================================
	// 3. Admin Appointments (Read-only overview with filters)
	// =========================================================================
	@Transactional(readOnly = true)
	public PagedResponse<AppointmentResponse> getAppointments(
			LocalDate date,
			AppointmentStatus status,
			Long departmentId,
			Long doctorId,
			BookingSource bookingSource,
			int page,
			int size
	) {
		Pageable pageable = PagedResponse.safePageable(page, size);
		Page<AppointmentResponse> mapped = appointmentRepository
				.findAdminAppointments(date, status, departmentId, doctorId, bookingSource, pageable)
				.map(AppointmentResponse::from);
		return PagedResponse.from(mapped);
	}

	@Transactional(readOnly = true)
	public AppointmentResponse getAppointmentById(Long id) {
		Appointment apt = appointmentRepository.findByIdWithDetails(id)
				.orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + id));
		return AppointmentResponse.from(apt);
	}

	// =========================================================================
	// 4. Admin Queue Monitoring
	// =========================================================================
	@Transactional(readOnly = true)
	public AdminQueueSummaryResponse getQueueMonitor(LocalDate date) {
		LocalDate targetDate = date != null ? date : LocalDate.now();
		List<Department> departments = departmentRepository.findByActiveTrueOrderByNameAsc();
		List<Doctor> doctors = doctorRepository.findAllActiveWithDetails(UserStatus.ACTIVE);
		List<Appointment> dayApts = appointmentRepository.findByAppointmentDateWithDetails(targetDate);

		List<AdminQueueSummaryResponse.DepartmentQueueView> deptViews = departments.stream()
				.map(dept -> {
					List<Appointment> list = dayApts.stream()
							.filter(a -> a.getDepartment().getId().equals(dept.getId()))
							.toList();
					int avgMins = doctors.stream()
							.filter(d -> d.getDepartment().getId().equals(dept.getId()))
							.mapToInt(Doctor::getAverageConsultationMinutes)
							.findFirst()
							.orElse(10);
					return buildDeptView(dept, list, avgMins);
				})
				.toList();

		List<AdminQueueSummaryResponse.DoctorQueueView> docViews = doctors.stream()
				.map(doc -> {
					List<Appointment> list = dayApts.stream()
							.filter(a -> a.getDoctor().getId().equals(doc.getId()))
							.toList();
					return buildDoctorView(doc, list);
				})
				.toList();

		return new AdminQueueSummaryResponse(targetDate, deptViews, docViews);
	}

	@Transactional(readOnly = true)
	public AdminQueueSummaryResponse.DoctorQueueView getDoctorQueueMonitor(Long doctorId, LocalDate date) {
		LocalDate targetDate = date != null ? date : LocalDate.now();
		Doctor doctor = doctorRepository.findByIdWithDetails(doctorId)
				.orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + doctorId));
		List<Appointment> list = appointmentRepository.findDoctorQueueWithDetails(doctorId, targetDate);
		return buildDoctorView(doctor, list);
	}

	// =========================================================================
	// 5. Audit Logs
	// =========================================================================
	@Transactional(readOnly = true)
	public PagedResponse<AuditLogResponse> getAuditLogs(
			AuditCategory category,
			String actor,
			LocalDate fromDate,
			LocalDate toDate,
			int page,
			int size
	) {
		String cleanActor = (actor == null || actor.isBlank()) ? null : actor.trim();
		Instant fromInstant = fromDate != null ? fromDate.atStartOfDay(ZoneOffset.UTC).toInstant() : null;
		Instant toInstant = toDate != null ? toDate.atTime(LocalTime.MAX).toInstant(ZoneOffset.UTC) : null;
		Pageable pageable = PagedResponse.safePageable(page, size);

		Page<AuditLogResponse> mapped = auditLogRepository
				.findAdminAuditLogs(category, cleanActor, fromInstant, toInstant, pageable)
				.map(AuditLogResponse::from);
		return PagedResponse.from(mapped);
	}

	// =========================================================================
	// 6. System Settings
	// =========================================================================
	@Transactional(readOnly = true)
	public SystemSettingsResponse getSettings() {
		SystemSetting setting = settingRepository.findById(SETTINGS_SINGLETON_ID)
				.orElseThrow(() -> new ResourceNotFoundException("System settings record not found."));
		return SystemSettingsResponse.from(setting);
	}

	@Transactional
	public SystemSettingsResponse updateSettings(String adminEmail, SystemSettingsRequest request) {
		if (!request.closingTime().isAfter(request.openingTime())) {
			throw new BadRequestException("Closing time must be later than opening time.");
		}
		SystemSetting setting = settingRepository.findById(SETTINGS_SINGLETON_ID)
				.orElseGet(() -> {
					SystemSetting fresh = new SystemSetting();
					fresh.setId(SETTINGS_SINGLETON_ID);
					return fresh;
				});

		User admin = userRepository.findByEmailIgnoreCase(adminEmail).orElse(null);

		setting.setHospitalName(request.hospitalName().trim());
		setting.setContactEmail(trimToNull(request.contactEmail()));
		setting.setContactPhone(trimToNull(request.contactPhone()));
		setting.setAddress(trimToNull(request.address()));
		setting.setWorkingDays(request.workingDays().trim());
		setting.setOpeningTime(request.openingTime());
		setting.setClosingTime(request.closingTime());
		setting.setDefaultConsultationMinutes(request.defaultConsultationMinutes());
		setting.setMaxWaitAlertMinutes(request.maxWaitAlertMinutes());
		setting.setAutoAssignTokens(request.autoAssignTokens());
		setting.setEnableEmailAlerts(request.enableEmailAlerts());
		setting.setEnableSmsAlerts(request.enableSmsAlerts());
		setting.setUpdatedBy(admin);

		SystemSetting saved = settingRepository.save(setting);
		auditService.log(
				admin,
				AuditCategory.SETTINGS,
				"System Settings Updated",
				"SYSTEM_SETTINGS",
				String.valueOf(SETTINGS_SINGLETON_ID),
				"Updated system settings for " + saved.getHospitalName()
						+ " (default duration: " + saved.getDefaultConsultationMinutes() + " min)."
		);
		return SystemSettingsResponse.from(saved);
	}

	private AdminQueueSummaryResponse.DepartmentQueueView buildDeptView(
			Department dept,
			List<Appointment> list,
			int avgMins
	) {
		long waiting = list.stream().filter(a -> QueueTokenService.WAITING_STATUSES.contains(a.getStatus())).count();
		long called = list.stream().filter(a -> a.getStatus() == AppointmentStatus.CALLED).count();
		long inConsult = list.stream().filter(a -> a.getStatus() == AppointmentStatus.IN_CONSULTATION).count();
		long completed = list.stream().filter(a -> a.getStatus() == AppointmentStatus.COMPLETED).count();
		long noShow = list.stream().filter(a -> a.getStatus() == AppointmentStatus.NO_SHOW).count();

		String currentToken = list.stream()
				.filter(a -> a.getStatus() == AppointmentStatus.IN_CONSULTATION
						|| a.getStatus() == AppointmentStatus.CALLED)
				.map(this::formatToken)
				.findFirst()
				.orElse(null);

		return new AdminQueueSummaryResponse.DepartmentQueueView(
				dept.getId(),
				dept.getName(),
				dept.getCode(),
				dept.getQueuePaused(),
				list.size(),
				waiting,
				called,
				inConsult,
				completed,
				noShow,
				currentToken,
				(int) waiting * avgMins
		);
	}

	private AdminQueueSummaryResponse.DoctorQueueView buildDoctorView(Doctor doctor, List<Appointment> list) {
		long waiting = list.stream().filter(a -> QueueTokenService.WAITING_STATUSES.contains(a.getStatus())).count();
		long called = list.stream().filter(a -> a.getStatus() == AppointmentStatus.CALLED).count();
		long inConsult = list.stream().filter(a -> a.getStatus() == AppointmentStatus.IN_CONSULTATION).count();
		long completed = list.stream().filter(a -> a.getStatus() == AppointmentStatus.COMPLETED).count();
		long noShow = list.stream().filter(a -> a.getStatus() == AppointmentStatus.NO_SHOW).count();
		int avgMins = doctor.getAverageConsultationMinutes() != null ? doctor.getAverageConsultationMinutes() : 10;

		String currentToken = list.stream()
				.filter(a -> a.getStatus() == AppointmentStatus.IN_CONSULTATION
						|| a.getStatus() == AppointmentStatus.CALLED)
				.map(this::formatToken)
				.findFirst()
				.orElse(null);

		return new AdminQueueSummaryResponse.DoctorQueueView(
				doctor.getId(),
				doctor.getUser().getFullName(),
				doctor.getDepartment().getId(),
				doctor.getDepartment().getName(),
				doctor.getRoomNumber(),
				list.size(),
				waiting,
				called,
				inConsult,
				completed,
				noShow,
				currentToken,
				avgMins,
				(int) waiting * avgMins
		);
	}

	private String formatToken(Appointment apt) {
		return apt.getQueueToken() != null
				? apt.getQueueToken().getTokenDisplay()
				: queueTokenService.formatTokenDisplay(apt.getDepartment().getCode(), apt.getTokenNumber());
	}

	private String trimToNull(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}
}
