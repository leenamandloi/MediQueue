package com.mediqueue.mediqueue.service;

import com.mediqueue.mediqueue.dto.doctor.DoctorAvailabilityResponse;
import com.mediqueue.mediqueue.dto.doctor.DoctorCreateRequest;
import com.mediqueue.mediqueue.dto.doctor.DoctorResponse;
import com.mediqueue.mediqueue.dto.doctor.DoctorScheduleSlotRequest;
import com.mediqueue.mediqueue.dto.doctor.DoctorUpdateRequest;
import com.mediqueue.mediqueue.entity.Department;
import com.mediqueue.mediqueue.entity.Doctor;
import com.mediqueue.mediqueue.entity.DoctorAvailability;
import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.AuditCategory;
import com.mediqueue.mediqueue.enums.AvailabilityStatus;
import com.mediqueue.mediqueue.enums.DayOfWeekCode;
import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.event.AdminUserEvent;
import com.mediqueue.mediqueue.exception.BadRequestException;
import com.mediqueue.mediqueue.exception.ConflictException;
import com.mediqueue.mediqueue.exception.ResourceNotFoundException;
import com.mediqueue.mediqueue.repository.AppointmentRepository;
import com.mediqueue.mediqueue.repository.DepartmentRepository;
import com.mediqueue.mediqueue.repository.DoctorAvailabilityRepository;
import com.mediqueue.mediqueue.repository.DoctorRepository;
import com.mediqueue.mediqueue.repository.UserRepository;
import com.mediqueue.mediqueue.security.Role;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class DoctorService {

	private final DoctorRepository doctorRepository;
	private final DoctorAvailabilityRepository availabilityRepository;
	private final DepartmentRepository departmentRepository;
	private final UserRepository userRepository;
	private final AppointmentRepository appointmentRepository;
	private final PasswordEncoder passwordEncoder;
	private final AuditService auditService;
	private final ApplicationEventPublisher eventPublisher;

	public DoctorService(
			DoctorRepository doctorRepository,
			DoctorAvailabilityRepository availabilityRepository,
			DepartmentRepository departmentRepository,
			UserRepository userRepository,
			AppointmentRepository appointmentRepository,
			PasswordEncoder passwordEncoder,
			AuditService auditService,
			ApplicationEventPublisher eventPublisher
	) {
		this.doctorRepository = doctorRepository;
		this.availabilityRepository = availabilityRepository;
		this.departmentRepository = departmentRepository;
		this.userRepository = userRepository;
		this.appointmentRepository = appointmentRepository;
		this.passwordEncoder = passwordEncoder;
		this.auditService = auditService;
		this.eventPublisher = eventPublisher;
	}

	@Transactional(readOnly = true)
	public List<DoctorResponse> getActiveDoctors() {
		return doctorRepository.findAllActiveWithDetails(UserStatus.ACTIVE).stream()
				.map(DoctorResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public List<DoctorResponse> getAllDoctorsForAdmin() {
		return doctorRepository.findAllWithDetails().stream()
				.map(DoctorResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public DoctorResponse getPublicDoctorById(Long id) {
		Doctor doctor = doctorRepository.findByIdWithDetails(id)
				.orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + id));
		if (doctor.getUser().getStatus() != UserStatus.ACTIVE) {
			throw new ResourceNotFoundException("Doctor not found with id: " + id);
		}
		return DoctorResponse.from(doctor);
	}

	@Transactional(readOnly = true)
	public List<DoctorResponse> getActiveDoctorsByDepartment(Long departmentId) {
		if (!departmentRepository.existsById(departmentId)) {
			throw new ResourceNotFoundException("Department not found with id: " + departmentId);
		}
		return doctorRepository.findActiveByDepartmentWithDetails(departmentId, UserStatus.ACTIVE).stream()
				.map(DoctorResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public DoctorAvailabilityResponse getDoctorAvailability(Long id) {
		Doctor doctor = doctorRepository.findByIdWithDetails(id)
				.orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + id));
		if (doctor.getUser().getStatus() != UserStatus.ACTIVE) {
			throw new ResourceNotFoundException("Doctor not found with id: " + id);
		}
		return buildAvailabilityResponse(doctor);
	}

	@Transactional(readOnly = true)
	public DoctorAvailabilityResponse getDoctorAvailabilityForAdmin(Long id) {
		Doctor doctor = doctorRepository.findByIdWithDetails(id)
				.orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + id));
		return buildAvailabilityResponse(doctor);
	}

	@Transactional(readOnly = true)
	public List<LocalTime> getBookedSlots(Long id, LocalDate date) {
		Doctor doctor = doctorRepository.findByIdWithDetails(id)
				.orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + id));
		if (doctor.getUser().getStatus() != UserStatus.ACTIVE) {
			throw new ResourceNotFoundException("Doctor not found with id: " + id);
		}
		return appointmentRepository.findBookedTimesByDoctorAndDate(
				doctor.getId(),
				date,
				QueueTokenService.ACTIVE_BOOKING_STATUSES
		);
	}

	@Transactional
	public DoctorAvailabilityResponse updateDoctorAvailability(
			Long id,
			List<DoctorScheduleSlotRequest> weeklySchedule
	) {
		Doctor doctor = doctorRepository.findByIdWithDetails(id)
				.orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + id));

		applyWeeklySchedule(doctor, weeklySchedule);

		auditService.logCurrentActor(
				AuditCategory.USER,
				"Doctor Schedule Updated",
				"DOCTOR",
				String.valueOf(doctor.getId()),
				"Updated weekly schedule for " + doctor.getUser().getFullName() + "."
		);
		return buildAvailabilityResponse(doctor);
	}

	@Transactional
	public DoctorResponse createDoctor(DoctorCreateRequest request) {
		String normalizedEmail = request.email().trim().toLowerCase();
		if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
			throw new ConflictException("An account with this email address already exists.");
		}

		Department dept = departmentRepository.findById(request.departmentId())
				.orElseThrow(() -> new ResourceNotFoundException(
						"Department not found with id: " + request.departmentId()
				));

		User user = new User();
		user.setFullName(request.fullName().trim());
		user.setEmail(normalizedEmail);
		user.setPhone(request.phone().trim());
		user.setPassword(passwordEncoder.encode(request.password()));
		user.setRole(Role.DOCTOR);
		user.setStatus(UserStatus.ACTIVE);
		User savedUser = userRepository.save(user);

		Doctor doctor = new Doctor();
		doctor.setUser(savedUser);
		doctor.setDepartment(dept);
		doctor.setTitle(trimToNull(request.title()));
		doctor.setSpecialization(trimToNull(request.specialization()));
		doctor.setRoomNumber(trimToNull(request.roomNumber()));
		doctor.setExperienceYears(request.experienceYears());
		doctor.setConsultationFee(
				request.consultationFee() != null ? request.consultationFee() : BigDecimal.ZERO
		);
		doctor.setAverageConsultationMinutes(
				request.averageConsultationMinutes() != null ? request.averageConsultationMinutes() : 10
		);
		doctor.setAvailabilityStatus(
				request.availabilityStatus() != null ? request.availabilityStatus() : AvailabilityStatus.AVAILABLE
		);
		doctor.setAcceptingAppointments(
				request.acceptingAppointments() != null ? request.acceptingAppointments() : true
		);
		doctor.setBio(trimToNull(request.bio()));

		Doctor savedDoctor = doctorRepository.save(doctor);
		if (request.weeklySchedule() != null && !request.weeklySchedule().isEmpty()) {
			applyWeeklySchedule(savedDoctor, request.weeklySchedule());
		}
		auditService.logCurrentActor(
				AuditCategory.USER,
				"Doctor Created",
				"DOCTOR",
				String.valueOf(savedDoctor.getId()),
				"Created doctor " + savedUser.getFullName() + " in " + dept.getName() + "."
		);
		eventPublisher.publishEvent(AdminUserEvent.userCreated(
				savedUser.getId(),
				savedUser.getFullName(),
				savedUser.getRole(),
				savedUser.getStatus()
		));
		return DoctorResponse.from(savedDoctor);
	}

	@Transactional
	public DoctorResponse updateDoctor(Long id, DoctorUpdateRequest request) {
		Doctor doctor = doctorRepository.findByIdWithDetails(id)
				.orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + id));
		Department dept = departmentRepository.findById(request.departmentId())
				.orElseThrow(() -> new ResourceNotFoundException(
						"Department not found with id: " + request.departmentId()
				));

		User user = doctor.getUser();
		user.setFullName(request.fullName().trim());
		user.setPhone(request.phone().trim());
		userRepository.save(user);

		doctor.setDepartment(dept);
		doctor.setTitle(trimToNull(request.title()));
		doctor.setSpecialization(trimToNull(request.specialization()));
		doctor.setRoomNumber(trimToNull(request.roomNumber()));
		doctor.setExperienceYears(request.experienceYears());
		if (request.consultationFee() != null) {
			doctor.setConsultationFee(request.consultationFee());
		}
		if (request.averageConsultationMinutes() != null) {
			doctor.setAverageConsultationMinutes(request.averageConsultationMinutes());
		}
		if (request.availabilityStatus() != null) {
			doctor.setAvailabilityStatus(request.availabilityStatus());
		}
		if (request.acceptingAppointments() != null) {
			doctor.setAcceptingAppointments(request.acceptingAppointments());
		}
		doctor.setBio(trimToNull(request.bio()));

		Doctor savedDoctor = doctorRepository.save(doctor);
		auditService.logCurrentActor(
				AuditCategory.USER,
				"Doctor Updated",
				"DOCTOR",
				String.valueOf(savedDoctor.getId()),
				"Updated doctor profile for " + user.getFullName() + "."
		);
		return DoctorResponse.from(savedDoctor);
	}

	@Transactional
	public DoctorResponse updateDoctorStatus(Long id, UserStatus status) {
		Doctor doctor = doctorRepository.findByIdWithDetails(id)
				.orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + id));
		User user = doctor.getUser();
		boolean changed = user.getStatus() != status;
		user.setStatus(status);
		userRepository.save(user);

		auditService.logCurrentActor(
				AuditCategory.USER,
				status == UserStatus.ACTIVE ? "Doctor Activated" : "Doctor Deactivated",
				"DOCTOR",
				String.valueOf(doctor.getId()),
				"Set doctor " + user.getFullName() + " status to " + status + "."
		);
		if (changed) {
			eventPublisher.publishEvent(AdminUserEvent.statusUpdated(
					user.getId(),
					user.getFullName(),
					user.getRole(),
					user.getStatus()
			));
		}
		return DoctorResponse.from(doctor);
	}

	private DoctorAvailabilityResponse buildAvailabilityResponse(Doctor doctor) {
		List<DoctorAvailabilityResponse.ScheduleSlot> slots = availabilityRepository.findByDoctorId(doctor.getId()).stream()
				.sorted(Comparator.comparingInt(slot -> slot.getDayOfWeek().ordinal()))
				.map(DoctorAvailabilityResponse.ScheduleSlot::from)
				.toList();

		return new DoctorAvailabilityResponse(
				doctor.getId(),
				doctor.getUser().getFullName(),
				doctor.getAvailabilityStatus(),
				doctor.getAcceptingAppointments(),
				doctor.getAverageConsultationMinutes(),
				slots
		);
	}

	private void applyWeeklySchedule(Doctor doctor, List<DoctorScheduleSlotRequest> entries) {
		if (entries == null) {
			throw new BadRequestException("Weekly schedule list is required.");
		}

		Set<DayOfWeekCode> seenDays = EnumSet.noneOf(DayOfWeekCode.class);
		Map<DayOfWeekCode, DoctorScheduleSlotRequest> enabledDays = new EnumMap<>(DayOfWeekCode.class);

		for (DoctorScheduleSlotRequest entry : entries) {
			if (entry == null || entry.dayOfWeek() == null) {
				throw new BadRequestException("Each schedule entry must specify a day of week.");
			}
			DayOfWeekCode day = entry.dayOfWeek();
			if (!seenDays.add(day)) {
				throw new BadRequestException("Duplicate schedule entry for " + day + ".");
			}
			boolean isWorking = entry.workingDay() == null || Boolean.TRUE.equals(entry.workingDay());
			if (!isWorking) {
				continue;
			}
			validateWorkingDayEntry(day, entry);
			enabledDays.put(day, entry);
		}

		List<DoctorAvailability> existingRows = availabilityRepository.findByDoctorId(doctor.getId());
		Map<DayOfWeekCode, DoctorAvailability> existingByDay = new EnumMap<>(DayOfWeekCode.class);
		for (DoctorAvailability row : existingRows) {
			if (!enabledDays.containsKey(row.getDayOfWeek())) {
				availabilityRepository.delete(row);
			} else {
				existingByDay.put(row.getDayOfWeek(), row);
			}
		}
		availabilityRepository.flush();

		int defaultDuration = doctor.getAverageConsultationMinutes() != null
				? doctor.getAverageConsultationMinutes()
				: 10;

		for (Map.Entry<DayOfWeekCode, DoctorScheduleSlotRequest> item : enabledDays.entrySet()) {
			DayOfWeekCode day = item.getKey();
			DoctorScheduleSlotRequest req = item.getValue();
			DoctorAvailability entity = existingByDay.getOrDefault(day, new DoctorAvailability());
			entity.setDoctor(doctor);
			entity.setDayOfWeek(day);
			entity.setMorningStart(req.morningStart());
			entity.setMorningEnd(req.morningEnd());
			entity.setAfternoonStart(req.afternoonStart());
			entity.setAfternoonEnd(req.afternoonEnd());
			entity.setSlotDurationMinutes(
					req.slotDurationMinutes() != null ? req.slotDurationMinutes() : defaultDuration
			);
			entity.setWorkingDay(true);
			availabilityRepository.save(entity);
		}
		availabilityRepository.flush();
	}

	private void validateWorkingDayEntry(DayOfWeekCode day, DoctorScheduleSlotRequest entry) {
		LocalTime mStart = entry.morningStart();
		LocalTime mEnd = entry.morningEnd();
		LocalTime aStart = entry.afternoonStart();
		LocalTime aEnd = entry.afternoonEnd();

		boolean hasMorning = mStart != null || mEnd != null;
		boolean hasAfternoon = aStart != null || aEnd != null;

		if (!hasMorning && !hasAfternoon) {
			throw new BadRequestException(
					"Please configure at least one working session (morning or afternoon) for " + day + "."
			);
		}
		if (hasMorning) {
			if (mStart == null || mEnd == null) {
				throw new BadRequestException(
						"Both start and end times are required for the morning session on " + day + "."
				);
			}
			if (!mStart.isBefore(mEnd)) {
				throw new BadRequestException(
						"Morning start time must be before end time on " + day + "."
				);
			}
		}
		if (hasAfternoon) {
			if (aStart == null || aEnd == null) {
				throw new BadRequestException(
						"Both start and end times are required for the afternoon session on " + day + "."
				);
			}
			if (!aStart.isBefore(aEnd)) {
				throw new BadRequestException(
						"Afternoon start time must be before end time on " + day + "."
				);
			}
		}
		if (hasMorning && hasAfternoon && aStart.isBefore(mEnd)) {
			throw new BadRequestException(
					"Morning and afternoon sessions must not overlap on " + day + "."
			);
		}
	}

	private String trimToNull(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}
}
