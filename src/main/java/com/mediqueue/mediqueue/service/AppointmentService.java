package com.mediqueue.mediqueue.service;

import com.mediqueue.mediqueue.dto.appointment.AppointmentResponse;
import com.mediqueue.mediqueue.dto.appointment.BookAppointmentRequest;
import com.mediqueue.mediqueue.dto.appointment.WalkInRequest;
import com.mediqueue.mediqueue.dto.queue.DepartmentQueueSummaryResponse;
import com.mediqueue.mediqueue.dto.queue.PatientQueueStatusResponse;
import com.mediqueue.mediqueue.entity.Appointment;
import com.mediqueue.mediqueue.entity.Department;
import com.mediqueue.mediqueue.entity.Doctor;
import com.mediqueue.mediqueue.entity.DoctorAvailability;
import com.mediqueue.mediqueue.entity.DoctorSchedule;
import com.mediqueue.mediqueue.entity.Patient;
import com.mediqueue.mediqueue.entity.QueueToken;
import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.AppointmentStatus;
import com.mediqueue.mediqueue.enums.AuditCategory;
import com.mediqueue.mediqueue.enums.AvailabilityStatus;
import com.mediqueue.mediqueue.enums.BookingSource;
import com.mediqueue.mediqueue.enums.DayOfWeekCode;
import com.mediqueue.mediqueue.enums.NotificationType;
import com.mediqueue.mediqueue.enums.SessionType;
import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.exception.BadRequestException;
import com.mediqueue.mediqueue.exception.ConflictException;
import com.mediqueue.mediqueue.exception.ResourceNotFoundException;
import com.mediqueue.mediqueue.repository.AppointmentRepository;
import com.mediqueue.mediqueue.repository.DepartmentRepository;
import com.mediqueue.mediqueue.repository.DoctorAvailabilityRepository;
import com.mediqueue.mediqueue.repository.DoctorRepository;
import com.mediqueue.mediqueue.repository.DoctorScheduleRepository;
import com.mediqueue.mediqueue.repository.PatientRepository;
import com.mediqueue.mediqueue.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class AppointmentService {

	private final AppointmentRepository appointmentRepository;
	private final PatientRepository patientRepository;
	private final DoctorRepository doctorRepository;
	private final DepartmentRepository departmentRepository;
	private final UserRepository userRepository;
	private final DoctorAvailabilityRepository availabilityRepository;
	private final DoctorScheduleRepository scheduleRepository;
	private final QueueTokenService queueTokenService;
	private final NotificationService notificationService;
	private final AuditService auditService;

	public AppointmentService(
			AppointmentRepository appointmentRepository,
			PatientRepository patientRepository,
			DoctorRepository doctorRepository,
			DepartmentRepository departmentRepository,
			UserRepository userRepository,
			DoctorAvailabilityRepository availabilityRepository,
			DoctorScheduleRepository scheduleRepository,
			QueueTokenService queueTokenService,
			NotificationService notificationService,
			AuditService auditService
	) {
		this.appointmentRepository = appointmentRepository;
		this.patientRepository = patientRepository;
		this.doctorRepository = doctorRepository;
		this.departmentRepository = departmentRepository;
		this.userRepository = userRepository;
		this.availabilityRepository = availabilityRepository;
		this.scheduleRepository = scheduleRepository;
		this.queueTokenService = queueTokenService;
		this.notificationService = notificationService;
		this.auditService = auditService;
	}

	@Transactional
	public AppointmentResponse bookPatientAppointment(String authenticatedEmail, BookAppointmentRequest request) {
		User user = userRepository.findByEmailIgnoreCase(authenticatedEmail)
				.orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
		Patient patient = patientRepository.findByUserId(user.getId())
				.orElseThrow(() -> new ResourceNotFoundException("Patient profile not found for this account."));

		if (request.appointmentDate().isBefore(LocalDate.now())) {
			throw new BadRequestException("Appointment date cannot be in the past.");
		}

		Doctor doctor = validateDoctorAndDepartmentForBooking(request.doctorId(), request.departmentId());
		Department dept = doctor.getDepartment();

		validateDoctorScheduleRules(doctor, request.appointmentDate(), request.appointmentTime());

		boolean duplicatePatientBooking = appointmentRepository
				.existsByPatientIdAndDoctorIdAndAppointmentDateAndAppointmentTimeAndStatusIn(
						patient.getId(),
						doctor.getId(),
						request.appointmentDate(),
						request.appointmentTime(),
						QueueTokenService.ACTIVE_BOOKING_STATUSES
				);
		if (duplicatePatientBooking) {
			throw new ConflictException("You already have an active appointment with this doctor at this time.");
		}

		boolean slotTaken = appointmentRepository
				.existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndStatusIn(
						doctor.getId(),
						request.appointmentDate(),
						request.appointmentTime(),
						QueueTokenService.ACTIVE_BOOKING_STATUSES
				);
		if (slotTaken) {
			throw new ConflictException("This appointment time slot is already booked.");
		}

		// Atomic token allocation under pessimistic row lock
		int tokenNumber = queueTokenService.allocateNextTokenNumber(doctor, request.appointmentDate());

		long waitingAhead = appointmentRepository.countByDoctorIdAndAppointmentDateAndStatusIn(
				doctor.getId(),
				request.appointmentDate(),
				QueueTokenService.WAITING_STATUSES
		);
		int avgMinutes = doctor.getAverageConsultationMinutes() != null
				? doctor.getAverageConsultationMinutes()
				: 10;

		Appointment appointment = new Appointment();
		appointment.setAppointmentCode(generateAppointmentCode());
		appointment.setPatient(patient);
		appointment.setDoctor(doctor);
		appointment.setDepartment(dept);
		appointment.setAppointmentDate(request.appointmentDate());
		appointment.setAppointmentTime(request.appointmentTime());
		appointment.setSessionType(deriveSessionType(request.appointmentTime()));
		appointment.setVisitType(
				request.visitType() != null && !request.visitType().isBlank()
						? request.visitType().trim()
						: "New Consultation"
		);
		appointment.setReason(trimToNull(request.reason()));
		appointment.setBookingSource(BookingSource.PATIENT_PORTAL);
		appointment.setTokenNumber(tokenNumber);
		appointment.setStatus(AppointmentStatus.SCHEDULED);
		appointment.setEstimatedWaitMinutes((int) waitingAhead * avgMinutes);
		appointment.setCreatedBy(user);

		Appointment saved = appointmentRepository.save(appointment);
		QueueToken token = queueTokenService.issueTokenForAppointment(saved, doctor, dept, tokenNumber);
		saved.setQueueToken(token);

		notificationService.notifyUser(
				user,
				saved,
				NotificationType.BOOKING,
				"Appointment confirmed · " + token.getTokenDisplay(),
				"Booked with " + doctor.getUser().getFullName() + " (" + dept.getName() + ") on " + saved.getAppointmentDate() + "."
		);
		notificationService.notifyUser(
				doctor.getUser(),
				saved,
				NotificationType.BOOKING,
				"New appointment · " + token.getTokenDisplay(),
				patient.getFullName() + " booked for " + saved.getAppointmentDate() + " at " + saved.getAppointmentTime() + "."
		);
		auditService.log(
				user,
				AuditCategory.APPOINTMENT,
				"Appointment Booked",
				"APPOINTMENT",
				String.valueOf(saved.getId()),
				"Booked " + token.getTokenDisplay() + " with " + doctor.getUser().getFullName() + "."
		);

		return AppointmentResponse.from(saved);
	}

	@Transactional(readOnly = true)
	public List<AppointmentResponse> getPatientAppointments(String authenticatedEmail) {
		Patient patient = resolvePatientByEmail(authenticatedEmail);
		return appointmentRepository.findByPatientIdWithDetails(patient.getId()).stream()
				.map(AppointmentResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public AppointmentResponse getPatientAppointmentById(String authenticatedEmail, Long appointmentId) {
		Patient patient = resolvePatientByEmail(authenticatedEmail);
		Appointment apt = appointmentRepository.findByIdWithDetails(appointmentId)
				.orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));
		if (!apt.getPatient().getId().equals(patient.getId())) {
			throw new AccessDeniedException("You do not have permission to view this appointment.");
		}
		return AppointmentResponse.from(apt);
	}

	@Transactional
	public AppointmentResponse cancelPatientAppointment(String authenticatedEmail, Long appointmentId) {
		Patient patient = resolvePatientByEmail(authenticatedEmail);
		Appointment apt = appointmentRepository.findByIdWithDetails(appointmentId)
				.orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));
		if (!apt.getPatient().getId().equals(patient.getId())) {
			throw new AccessDeniedException("You do not have permission to cancel this appointment.");
		}

		if (apt.getStatus() == AppointmentStatus.COMPLETED
				|| apt.getStatus() == AppointmentStatus.CANCELLED
				|| apt.getStatus() == AppointmentStatus.NO_SHOW
				|| apt.getStatus() == AppointmentStatus.IN_CONSULTATION) {
			throw new BadRequestException("Cannot cancel an appointment in status: " + apt.getStatus());
		}

		apt.setStatus(AppointmentStatus.CANCELLED);
		Appointment saved = appointmentRepository.save(apt);
		String tokenDisplay = saved.getQueueToken() != null
				? saved.getQueueToken().getTokenDisplay()
				: queueTokenService.formatTokenDisplay(saved.getDepartment().getCode(), saved.getTokenNumber());

		notificationService.notifyUser(
				patient.getUser(),
				saved,
				NotificationType.CANCEL,
				"Appointment cancelled · " + tokenDisplay,
				"Your appointment with " + saved.getDoctor().getUser().getFullName() + " has been cancelled."
		);
		auditService.logCurrentActor(
				AuditCategory.APPOINTMENT,
				"Appointment Cancelled",
				"APPOINTMENT",
				String.valueOf(saved.getId()),
				"Cancelled appointment " + tokenDisplay + "."
		);
		return AppointmentResponse.from(saved);
	}

	@Transactional(readOnly = true)
	public PatientQueueStatusResponse getPatientQueueStatus(String authenticatedEmail, Long appointmentId) {
		Patient patient = resolvePatientByEmail(authenticatedEmail);
		Appointment apt = appointmentRepository.findByIdWithDetails(appointmentId)
				.orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));
		if (!apt.getPatient().getId().equals(patient.getId())) {
			throw new AccessDeniedException("You do not have permission to view this queue status.");
		}

		Doctor doctor = apt.getDoctor();
		LocalDate date = apt.getAppointmentDate();
		List<Appointment> dayQueue = appointmentRepository.findDoctorQueueWithDetails(doctor.getId(), date);

		String nowServingToken = dayQueue.stream()
				.filter(a -> a.getStatus() == AppointmentStatus.IN_CONSULTATION || a.getStatus() == AppointmentStatus.CALLED)
				.map(a -> a.getQueueToken() != null
						? a.getQueueToken().getTokenDisplay()
						: queueTokenService.formatTokenDisplay(apt.getDepartment().getCode(), a.getTokenNumber()))
				.findFirst()
				.orElse(null);

		long peopleAhead = dayQueue.stream()
				.filter(a -> QueueTokenService.WAITING_STATUSES.contains(a.getStatus()))
				.filter(a -> a.getTokenNumber() < apt.getTokenNumber())
				.count();

		long completedCount = dayQueue.stream()
				.filter(a -> a.getStatus() == AppointmentStatus.COMPLETED)
				.count();

		int avgMinutes = doctor.getAverageConsultationMinutes() != null
				? doctor.getAverageConsultationMinutes()
				: 10;

		int estimatedWait = (apt.getStatus() == AppointmentStatus.CALLED
				|| apt.getStatus() == AppointmentStatus.IN_CONSULTATION
				|| apt.getStatus() == AppointmentStatus.COMPLETED
				|| apt.getStatus() == AppointmentStatus.CANCELLED
				|| apt.getStatus() == AppointmentStatus.NO_SHOW)
				? 0
				: (int) peopleAhead * avgMinutes;

		String tokenDisplay = apt.getQueueToken() != null
				? apt.getQueueToken().getTokenDisplay()
				: queueTokenService.formatTokenDisplay(apt.getDepartment().getCode(), apt.getTokenNumber());

		return new PatientQueueStatusResponse(
				apt.getId(),
				tokenDisplay,
				apt.getTokenNumber(),
				apt.getStatus(),
				date,
				apt.getAppointmentTime(),
				doctor.getUser().getFullName(),
				apt.getDepartment().getName(),
				doctor.getRoomNumber(),
				nowServingToken,
				peopleAhead,
				completedCount,
				estimatedWait
		);
	}

	@Transactional
	public AppointmentResponse registerWalkIn(String receptionistEmail, WalkInRequest request) {
		User receptionist = userRepository.findByEmailIgnoreCase(receptionistEmail)
				.orElseThrow(() -> new ResourceNotFoundException("Receptionist user not found."));

		LocalDate date = request.appointmentDate() != null ? request.appointmentDate() : LocalDate.now();
		if (date.isBefore(LocalDate.now())) {
			throw new BadRequestException("Walk-in date cannot be in the past.");
		}
		LocalTime time = request.appointmentTime() != null
				? request.appointmentTime()
				: LocalTime.now().withSecond(0).withNano(0);

		Doctor doctor = validateDoctorAndDepartmentForBooking(request.doctorId(), request.departmentId());
		Department dept = doctor.getDepartment();

		// Create walk-in patient without portal User account (reuses matching phone if desired or creates new)
		Patient patient = findOrCreateWalkInPatient(request);

		int tokenNumber = queueTokenService.allocateNextTokenNumber(doctor, date);

		long waitingAhead = appointmentRepository.countByDoctorIdAndAppointmentDateAndStatusIn(
				doctor.getId(),
				date,
				QueueTokenService.WAITING_STATUSES
		);
		int avgMinutes = doctor.getAverageConsultationMinutes() != null
				? doctor.getAverageConsultationMinutes()
				: 10;

		Appointment appointment = new Appointment();
		appointment.setAppointmentCode(generateAppointmentCode());
		appointment.setPatient(patient);
		appointment.setDoctor(doctor);
		appointment.setDepartment(dept);
		appointment.setAppointmentDate(date);
		appointment.setAppointmentTime(time);
		appointment.setSessionType(deriveSessionType(time));
		appointment.setVisitType(
				request.visitType() != null && !request.visitType().isBlank()
						? request.visitType().trim()
						: "Walk-in Consultation"
		);
		appointment.setReason(request.reason().trim());
		appointment.setBookingSource(BookingSource.WALK_IN);
		appointment.setTokenNumber(tokenNumber);
		appointment.setStatus(AppointmentStatus.WAITING);
		appointment.setCheckedInAt(LocalDateTime.now());
		appointment.setEstimatedWaitMinutes((int) waitingAhead * avgMinutes);
		appointment.setCreatedBy(receptionist);

		Appointment saved = appointmentRepository.save(appointment);
		QueueToken token = queueTokenService.issueTokenForAppointment(saved, doctor, dept, tokenNumber);
		saved.setQueueToken(token);

		notificationService.notifyUser(
				doctor.getUser(),
				saved,
				NotificationType.CHECKIN,
				"Walk-in waiting · " + token.getTokenDisplay(),
				patient.getFullName() + " registered as walk-in and added to your queue."
		);
		auditService.log(
				receptionist,
				AuditCategory.WALK_IN,
				"Walk-in Registered",
				"APPOINTMENT",
				String.valueOf(saved.getId()),
				"Registered walk-in " + patient.getFullName() + " with token " + token.getTokenDisplay() + "."
		);

		return AppointmentResponse.from(saved);
	}

	@Transactional(readOnly = true)
	public List<AppointmentResponse> getReceptionistAppointments(LocalDate date) {
		LocalDate targetDate = date != null ? date : LocalDate.now();
		return appointmentRepository.findByAppointmentDateWithDetails(targetDate).stream()
				.map(AppointmentResponse::from)
				.toList();
	}

	@Transactional
	public AppointmentResponse checkInAppointment(Long appointmentId) {
		Appointment apt = appointmentRepository.findByIdWithDetails(appointmentId)
				.orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));

		if (apt.getStatus() == AppointmentStatus.CHECKED_IN
				|| apt.getStatus() == AppointmentStatus.WAITING
				|| apt.getStatus() == AppointmentStatus.CALLED
				|| apt.getStatus() == AppointmentStatus.IN_CONSULTATION) {
			throw new ConflictException("Appointment is already checked in (status: " + apt.getStatus() + ").");
		}
		if (apt.getStatus() != AppointmentStatus.SCHEDULED) {
			throw new BadRequestException("Cannot check in an appointment in status: " + apt.getStatus());
		}

		apt.setStatus(AppointmentStatus.CHECKED_IN);
		apt.setCheckedInAt(LocalDateTime.now());
		Appointment saved = appointmentRepository.save(apt);
		String tokenDisplay = saved.getQueueToken() != null
				? saved.getQueueToken().getTokenDisplay()
				: queueTokenService.formatTokenDisplay(saved.getDepartment().getCode(), saved.getTokenNumber());

		notificationService.notifyUser(
				saved.getPatient().getUser(),
				saved,
				NotificationType.CHECKIN,
				"Check-in confirmed · " + tokenDisplay,
				"You are checked in for " + saved.getDoctor().getUser().getFullName() + "."
		);
		notificationService.notifyUser(
				saved.getDoctor().getUser(),
				saved,
				NotificationType.CHECKIN,
				"Patient checked in · " + tokenDisplay,
				saved.getPatient().getFullName() + " checked in for " + saved.getAppointmentTime() + "."
		);
		auditService.logCurrentActor(
				AuditCategory.CHECK_IN,
				"Patient Checked In",
				"APPOINTMENT",
				String.valueOf(saved.getId()),
				"Checked in token " + tokenDisplay + "."
		);
		return AppointmentResponse.from(saved);
	}

	@Transactional(readOnly = true)
	public List<DepartmentQueueSummaryResponse> getDepartmentQueues(LocalDate date) {
		LocalDate targetDate = date != null ? date : LocalDate.now();
		List<Department> activeDepartments = departmentRepository.findByActiveTrueOrderByNameAsc();
		List<Appointment> dayAppointments = appointmentRepository.findByAppointmentDateWithDetails(targetDate);

		return activeDepartments.stream().map(dept -> {
			List<Doctor> deptDoctors = doctorRepository.findActiveByDepartmentWithDetails(
					dept.getId(),
					UserStatus.ACTIVE
			);
			List<Appointment> deptApts = dayAppointments.stream()
					.filter(a -> a.getDepartment().getId().equals(dept.getId()))
					.toList();

			String currentServing = deptApts.stream()
					.filter(a -> a.getStatus() == AppointmentStatus.IN_CONSULTATION
							|| a.getStatus() == AppointmentStatus.CALLED)
					.map(a -> a.getQueueToken() != null
							? a.getQueueToken().getTokenDisplay()
							: queueTokenService.formatTokenDisplay(dept.getCode(), a.getTokenNumber()))
					.findFirst()
					.orElse(null);

			List<Appointment> waiting = deptApts.stream()
					.filter(a -> QueueTokenService.WAITING_STATUSES.contains(a.getStatus()))
					.toList();

			String nextEligible = waiting.stream()
					.map(a -> a.getQueueToken() != null
							? a.getQueueToken().getTokenDisplay()
							: queueTokenService.formatTokenDisplay(dept.getCode(), a.getTokenNumber()))
					.findFirst()
					.orElse(null);

			long completed = deptApts.stream()
					.filter(a -> a.getStatus() == AppointmentStatus.COMPLETED)
					.count();

			int avgMinutes = deptDoctors.isEmpty() || deptDoctors.get(0).getAverageConsultationMinutes() == null
					? 10
					: deptDoctors.get(0).getAverageConsultationMinutes();

			return new DepartmentQueueSummaryResponse(
					dept.getId(),
					dept.getName(),
					dept.getCode(),
					dept.getQueuePaused(),
					currentServing,
					waiting.size(),
					completed,
					deptApts.size(),
					nextEligible,
					waiting.size() * avgMinutes,
					deptDoctors.stream().map(d -> d.getUser().getFullName()).toList()
			);
		}).toList();
	}

	private Doctor validateDoctorAndDepartmentForBooking(Long doctorId, Long departmentId) {
		Doctor doctor = doctorRepository.findByIdWithDetails(doctorId)
				.orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + doctorId));

		Department dept = departmentRepository.findById(departmentId)
				.orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + departmentId));

		if (!doctor.getDepartment().getId().equals(dept.getId())) {
			throw new BadRequestException("Doctor does not belong to the selected department.");
		}
		if (Boolean.FALSE.equals(dept.getActive())) {
			throw new BadRequestException("Selected department is currently inactive.");
		}
		if (Boolean.TRUE.equals(dept.getQueuePaused())) {
			throw new ConflictException("Queue for this department is currently paused.");
		}
		if (doctor.getUser().getStatus() != UserStatus.ACTIVE) {
			throw new BadRequestException("Selected doctor account is inactive.");
		}
		if (doctor.getAvailabilityStatus() != AvailabilityStatus.AVAILABLE) {
			throw new BadRequestException("Selected doctor is currently unavailable.");
		}
		if (Boolean.FALSE.equals(doctor.getAcceptingAppointments())) {
			throw new BadRequestException("Selected doctor is not accepting new appointments.");
		}
		return doctor;
	}

	private void validateDoctorScheduleRules(Doctor doctor, LocalDate date, LocalTime time) {
		DayOfWeekCode dayCode = mapDayOfWeek(date.getDayOfWeek());
		List<DoctorAvailability> allRows = availabilityRepository.findByDoctorId(doctor.getId());
		if (allRows.isEmpty()) {
			throw new BadRequestException("Doctor has no scheduled working hours configured.");
		}
		DoctorAvailability avail = allRows.stream()
				.filter(row -> row.getDayOfWeek() == dayCode)
				.findFirst()
				.orElseThrow(() -> new BadRequestException("Doctor does not work on " + dayCode + "."));
		if (Boolean.FALSE.equals(avail.getWorkingDay())) {
			throw new BadRequestException("Doctor does not work on " + dayCode + ".");
		}
		boolean inMorning = avail.getMorningStart() != null && avail.getMorningEnd() != null
				&& !time.isBefore(avail.getMorningStart()) && time.isBefore(avail.getMorningEnd());
		boolean inAfternoon = avail.getAfternoonStart() != null && avail.getAfternoonEnd() != null
				&& !time.isBefore(avail.getAfternoonStart()) && time.isBefore(avail.getAfternoonEnd());
		if ((avail.getMorningStart() != null || avail.getAfternoonStart() != null)
				&& !inMorning && !inAfternoon) {
			throw new BadRequestException("Selected time is outside the doctor's working hours.");
		}

		List<DoctorSchedule> blocks = scheduleRepository.findByDoctorIdAndScheduleDate(doctor.getId(), date);
		for (DoctorSchedule block : blocks) {
			if (Boolean.FALSE.equals(block.getAvailable())
					&& !time.isBefore(block.getStartTime())
					&& time.isBefore(block.getEndTime())) {
				throw new ConflictException("Selected time slot is blocked by the doctor.");
			}
		}
	}

	private Patient findOrCreateWalkInPatient(WalkInRequest request) {
		String trimmedPhone = request.phone().trim();
		String trimmedName = request.fullName().trim();

		Optional<Patient> exactMatch = patientRepository.findByPhone(trimmedPhone).stream()
				.filter(p -> p.getFullName().equalsIgnoreCase(trimmedName))
				.findFirst();
		if (exactMatch.isPresent()) {
			return exactMatch.get();
		}

		Patient patient = new Patient();
		patient.setPatientCode("WI-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
		patient.setUser(null); // Walk-in patient without portal account
		patient.setFullName(trimmedName);
		patient.setPhone(trimmedPhone);
		patient.setAge(request.age());
		patient.setGender(request.gender());
		return patientRepository.save(patient);
	}

	private Patient resolvePatientByEmail(String email) {
		User user = userRepository.findByEmailIgnoreCase(email)
				.orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
		return patientRepository.findByUserId(user.getId())
				.orElseThrow(() -> new ResourceNotFoundException("Patient profile not found."));
	}

	private DayOfWeekCode mapDayOfWeek(DayOfWeek dayOfWeek) {
		return switch (dayOfWeek) {
			case MONDAY -> DayOfWeekCode.MON;
			case TUESDAY -> DayOfWeekCode.TUE;
			case WEDNESDAY -> DayOfWeekCode.WED;
			case THURSDAY -> DayOfWeekCode.THU;
			case FRIDAY -> DayOfWeekCode.FRI;
			case SATURDAY -> DayOfWeekCode.SAT;
			case SUNDAY -> DayOfWeekCode.SUN;
		};
	}

	private SessionType deriveSessionType(LocalTime time) {
		if (time.isBefore(LocalTime.NOON)) {
			return SessionType.MORNING;
		}
		if (time.isBefore(LocalTime.of(16, 30))) {
			return SessionType.AFTERNOON;
		}
		return SessionType.EVENING;
	}

	private String generateAppointmentCode() {
		return "APT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
	}

	private String trimToNull(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}
}
