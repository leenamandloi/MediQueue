package com.mediqueue.mediqueue.service;

import com.mediqueue.mediqueue.dto.appointment.AppointmentResponse;
import com.mediqueue.mediqueue.dto.appointment.ConsultationCompleteRequest;
import com.mediqueue.mediqueue.dto.appointment.ConsultationRecordResponse;
import com.mediqueue.mediqueue.dto.queue.DoctorQueueSummaryResponse;
import com.mediqueue.mediqueue.entity.Appointment;
import com.mediqueue.mediqueue.entity.ConsultationRecord;
import com.mediqueue.mediqueue.entity.Doctor;
import com.mediqueue.mediqueue.entity.QueueToken;
import com.mediqueue.mediqueue.entity.SystemSetting;
import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.AppointmentStatus;
import com.mediqueue.mediqueue.enums.AuditCategory;
import com.mediqueue.mediqueue.enums.NotificationType;
import com.mediqueue.mediqueue.exception.BadRequestException;
import com.mediqueue.mediqueue.exception.ConflictException;
import com.mediqueue.mediqueue.exception.ResourceNotFoundException;
import com.mediqueue.mediqueue.repository.AppointmentRepository;
import com.mediqueue.mediqueue.repository.ConsultationRecordRepository;
import com.mediqueue.mediqueue.repository.DoctorRepository;
import com.mediqueue.mediqueue.repository.QueueTokenRepository;
import com.mediqueue.mediqueue.repository.SystemSettingRepository;
import com.mediqueue.mediqueue.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class DoctorQueueService {

	private final DoctorRepository doctorRepository;
	private final UserRepository userRepository;
	private final AppointmentRepository appointmentRepository;
	private final QueueTokenRepository queueTokenRepository;
	private final ConsultationRecordRepository consultationRecordRepository;
	private final SystemSettingRepository systemSettingRepository;
	private final QueueTokenService queueTokenService;
	private final NotificationService notificationService;
	private final AuditService auditService;

	public DoctorQueueService(
			DoctorRepository doctorRepository,
			UserRepository userRepository,
			AppointmentRepository appointmentRepository,
			QueueTokenRepository queueTokenRepository,
			ConsultationRecordRepository consultationRecordRepository,
			SystemSettingRepository systemSettingRepository,
			QueueTokenService queueTokenService,
			NotificationService notificationService,
			AuditService auditService
	) {
		this.doctorRepository = doctorRepository;
		this.userRepository = userRepository;
		this.appointmentRepository = appointmentRepository;
		this.queueTokenRepository = queueTokenRepository;
		this.consultationRecordRepository = consultationRecordRepository;
		this.systemSettingRepository = systemSettingRepository;
		this.queueTokenService = queueTokenService;
		this.notificationService = notificationService;
		this.auditService = auditService;
	}

	@Transactional(readOnly = true)
	public List<AppointmentResponse> getDoctorQueue(String doctorEmail, LocalDate date) {
		Doctor doctor = resolveDoctorByEmail(doctorEmail);
		LocalDate targetDate = date != null ? date : LocalDate.now();
		return appointmentRepository.findDoctorQueueWithDetails(doctor.getId(), targetDate).stream()
				.map(AppointmentResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public DoctorQueueSummaryResponse getDoctorQueueSummary(String doctorEmail, LocalDate date) {
		Doctor doctor = resolveDoctorByEmail(doctorEmail);
		LocalDate targetDate = date != null ? date : LocalDate.now();
		List<Appointment> dayApts = appointmentRepository.findDoctorQueueWithDetails(doctor.getId(), targetDate);

		long scheduled = countStatus(dayApts, AppointmentStatus.SCHEDULED);
		long waiting = dayApts.stream()
				.filter(a -> QueueTokenService.WAITING_STATUSES.contains(a.getStatus()))
				.count();
		long completed = countStatus(dayApts, AppointmentStatus.COMPLETED);
		long cancelled = countStatus(dayApts, AppointmentStatus.CANCELLED);
		long noShow = countStatus(dayApts, AppointmentStatus.NO_SHOW);

		String currentServing = dayApts.stream()
				.filter(a -> a.getStatus() == AppointmentStatus.IN_CONSULTATION
						|| a.getStatus() == AppointmentStatus.CALLED)
				.map(a -> formatToken(a))
				.findFirst()
				.orElse(null);

		String nextEligible = dayApts.stream()
				.filter(a -> QueueTokenService.WAITING_STATUSES.contains(a.getStatus()))
				.map(a -> formatToken(a))
				.findFirst()
				.orElse(null);

		int avgMinutes = doctor.getAverageConsultationMinutes() != null
				? doctor.getAverageConsultationMinutes()
				: 10;

		return new DoctorQueueSummaryResponse(
				doctor.getId(),
				doctor.getUser().getFullName(),
				doctor.getDepartment().getName(),
				doctor.getRoomNumber(),
				dayApts.size(),
				scheduled,
				waiting,
				currentServing,
				nextEligible,
				completed,
				cancelled,
				noShow,
				avgMinutes,
				(int) waiting * avgMinutes
		);
	}

	@Transactional
	public ConsultationCompleteRequest.QueueActionResponse callNextPatient(String doctorEmail, Long appointmentId) {
		Doctor doctor = resolveDoctorByEmail(doctorEmail);
		Appointment target = loadAndVerifyOwnership(doctor, appointmentId);

		// Serialize concurrent queue actions for this doctor and date
		queueTokenService.lockDoctorQueueCounter(doctor.getId(), target.getAppointmentDate());

		List<Appointment> dayApts = appointmentRepository.findDoctorQueueWithDetails(
				doctor.getId(),
				target.getAppointmentDate()
		);

		Appointment active = dayApts.stream()
				.filter(a -> a.getStatus() == AppointmentStatus.CALLED
						|| a.getStatus() == AppointmentStatus.IN_CONSULTATION)
				.findFirst()
				.orElse(null);
		if (active != null) {
			throw new ConflictException(
					"Another appointment (" + formatToken(active) + ") is currently " + active.getStatus() + "."
			);
		}

		if (!QueueTokenService.WAITING_STATUSES.contains(target.getStatus())) {
			throw new BadRequestException(
					"Only CHECKED_IN or WAITING appointments can be called (current: " + target.getStatus() + ")."
			);
		}

		Appointment nextEligible = dayApts.stream()
				.filter(a -> QueueTokenService.WAITING_STATUSES.contains(a.getStatus()))
				.findFirst()
				.orElseThrow(() -> new BadRequestException("No eligible waiting patients in queue."));

		if (!nextEligible.getId().equals(target.getId())) {
			throw new ConflictException(
					"Out-of-order call blocked. Next eligible appointment is " + formatToken(nextEligible) + "."
			);
		}

		LocalDateTime now = LocalDateTime.now();
		target.setStatus(AppointmentStatus.CALLED);
		target.setCalledAt(now);
		appointmentRepository.save(target);

		if (target.getQueueToken() != null) {
			QueueToken token = target.getQueueToken();
			token.setCalledAt(now);
			queueTokenRepository.save(token);
		}

		String tokenDisplay = formatToken(target);
		notificationService.notifyUser(
				target.getPatient().getUser(),
				target,
				NotificationType.QUEUE,
				"It's your turn! · " + tokenDisplay,
				"Please proceed to " + doctor.getRoomNumber() + " for " + doctor.getUser().getFullName() + "."
		);
		auditService.log(
				doctor.getUser(),
				AuditCategory.QUEUE,
				"Patient Called",
				"APPOINTMENT",
				String.valueOf(target.getId()),
				"Called token " + tokenDisplay + " to " + doctor.getRoomNumber() + "."
		);

		return new ConsultationCompleteRequest.QueueActionResponse(
				target.getId(),
				tokenDisplay,
				target.getStatus(),
				null,
				null,
				"Patient called to " + doctor.getRoomNumber()
		);
	}

	@Transactional
	public ConsultationCompleteRequest.QueueActionResponse startConsultation(String doctorEmail, Long appointmentId) {
		Doctor doctor = resolveDoctorByEmail(doctorEmail);
		Appointment target = loadAndVerifyOwnership(doctor, appointmentId);

		queueTokenService.lockDoctorQueueCounter(doctor.getId(), target.getAppointmentDate());

		if (target.getStatus() != AppointmentStatus.CALLED) {
			throw new BadRequestException(
					"Appointment must be CALLED before starting consultation (current: " + target.getStatus() + ")."
			);
		}

		LocalDateTime now = LocalDateTime.now();
		target.setStatus(AppointmentStatus.IN_CONSULTATION);
		target.setConsultationStartedAt(now);
		if (target.getCheckedInAt() != null) {
			int waited = (int) Math.max(0, Duration.between(target.getCheckedInAt(), now).toMinutes());
			target.setActualWaitMinutes(waited);
		}
		appointmentRepository.save(target);

		ConsultationRecord record = consultationRecordRepository.findByAppointmentId(target.getId())
				.orElseGet(() -> {
					ConsultationRecord fresh = new ConsultationRecord();
					fresh.setAppointment(target);
					fresh.setDoctor(doctor);
					fresh.setPatient(target.getPatient());
					fresh.setChiefComplaint(target.getReason());
					fresh.setDraft(true);
					return consultationRecordRepository.save(fresh);
				});

		return new ConsultationCompleteRequest.QueueActionResponse(
				target.getId(),
				formatToken(target),
				target.getStatus(),
				record.getId(),
				null,
				"Consultation started."
		);
	}

	@Transactional
	public ConsultationCompleteRequest.QueueActionResponse completeConsultation(
			String doctorEmail,
			Long appointmentId,
			ConsultationCompleteRequest notesRequest
	) {
		Doctor doctor = resolveDoctorByEmail(doctorEmail);
		Appointment target = loadAndVerifyOwnership(doctor, appointmentId);

		queueTokenService.lockDoctorQueueCounter(doctor.getId(), target.getAppointmentDate());

		if (target.getStatus() != AppointmentStatus.IN_CONSULTATION) {
			throw new BadRequestException(
					"Appointment must be IN_CONSULTATION to complete (current: " + target.getStatus() + ")."
			);
		}

		LocalDateTime now = LocalDateTime.now();
		target.setStatus(AppointmentStatus.COMPLETED);
		target.setConsultationCompletedAt(now);
		appointmentRepository.save(target);

		if (target.getQueueToken() != null) {
			QueueToken token = target.getQueueToken();
			token.setCompletedAt(now);
			queueTokenRepository.save(token);
		}

		int duration = target.getConsultationStartedAt() != null
				? (int) Math.max(1, Duration.between(target.getConsultationStartedAt(), now).toMinutes())
				: (doctor.getAverageConsultationMinutes() != null ? doctor.getAverageConsultationMinutes() : 10);

		ConsultationRecord record = consultationRecordRepository.findByAppointmentId(target.getId())
				.orElseGet(() -> {
					ConsultationRecord fresh = new ConsultationRecord();
					fresh.setAppointment(target);
					fresh.setDoctor(doctor);
					fresh.setPatient(target.getPatient());
					return fresh;
				});

		if (notesRequest != null) {
			if (notesRequest.chiefComplaint() != null) {
				record.setChiefComplaint(notesRequest.chiefComplaint().trim());
			}
			if (notesRequest.observations() != null) {
				record.setObservations(notesRequest.observations().trim());
			}
			if (notesRequest.diagnosis() != null) {
				record.setDiagnosis(notesRequest.diagnosis().trim());
			}
			if (notesRequest.prescriptionNotes() != null) {
				record.setPrescriptionNotes(notesRequest.prescriptionNotes().trim());
			}
			if (notesRequest.followUpRecommendation() != null) {
				record.setFollowUpRecommendation(notesRequest.followUpRecommendation().trim());
			}
		}
		record.setDurationMinutes(duration);
		record.setDraft(false);
		ConsultationRecord savedRecord = consultationRecordRepository.save(record);
		String tokenDisplay = formatToken(target);

		notificationService.notifyUser(
				target.getPatient().getUser(),
				target,
				NotificationType.COMPLETED,
				"Consultation completed · " + tokenDisplay,
				"Your consultation with " + doctor.getUser().getFullName() + " is complete."
		);
		auditService.log(
				doctor.getUser(),
				AuditCategory.APPOINTMENT,
				"Consultation Completed",
				"APPOINTMENT",
				String.valueOf(target.getId()),
				"Completed token " + tokenDisplay + " (" + duration + " min)."
		);

		return new ConsultationCompleteRequest.QueueActionResponse(
				target.getId(),
				tokenDisplay,
				target.getStatus(),
				savedRecord.getId(),
				duration,
				"Consultation completed."
		);
	}

	@Transactional
	public ConsultationCompleteRequest.QueueActionResponse markNoShow(String doctorEmail, Long appointmentId) {
		Doctor doctor = resolveDoctorByEmail(doctorEmail);
		Appointment target = loadAndVerifyOwnership(doctor, appointmentId);

		queueTokenService.lockDoctorQueueCounter(doctor.getId(), target.getAppointmentDate());

		List<AppointmentStatus> allowed = List.of(
				AppointmentStatus.SCHEDULED,
				AppointmentStatus.CHECKED_IN,
				AppointmentStatus.WAITING,
				AppointmentStatus.CALLED
		);
		if (!allowed.contains(target.getStatus())) {
			throw new BadRequestException(
					"Cannot mark appointment as NO_SHOW from status: " + target.getStatus()
			);
		}

		target.setStatus(AppointmentStatus.NO_SHOW);
		appointmentRepository.save(target);
		String tokenDisplay = formatToken(target);
		auditService.log(
				doctor.getUser(),
				AuditCategory.QUEUE,
				"Marked No Show",
				"APPOINTMENT",
				String.valueOf(target.getId()),
				"Marked token " + tokenDisplay + " as NO_SHOW."
		);

		return new ConsultationCompleteRequest.QueueActionResponse(
				target.getId(),
				tokenDisplay,
				target.getStatus(),
				null,
				null,
				"Appointment marked as NO_SHOW."
		);
	}

	@Transactional(readOnly = true)
	public ConsultationRecordResponse getConsultationRecord(String doctorEmail, Long appointmentId) {
		Doctor doctor = resolveDoctorByEmail(doctorEmail);
		Appointment apt = loadAndVerifyOwnership(doctor, appointmentId);
		ConsultationRecord record = consultationRecordRepository.findByAppointmentId(apt.getId())
				.orElseThrow(() -> new ResourceNotFoundException(
						"No consultation record found for appointment id: " + appointmentId
				));
		return toConsultationResponse(apt, doctor, record);
	}

	@Transactional
	public ConsultationRecordResponse updateConsultationRecord(
			String doctorEmail,
			Long appointmentId,
			ConsultationCompleteRequest notesRequest
	) {
		Doctor doctor = resolveDoctorByEmail(doctorEmail);
		Appointment apt = loadAndVerifyOwnership(doctor, appointmentId);
		ConsultationRecord record = consultationRecordRepository.findByAppointmentId(apt.getId())
				.orElseThrow(() -> new ResourceNotFoundException(
						"No consultation record found for appointment id: " + appointmentId
				));

		if (notesRequest != null) {
			if (notesRequest.chiefComplaint() != null) {
				record.setChiefComplaint(notesRequest.chiefComplaint().trim());
			}
			if (notesRequest.observations() != null) {
				record.setObservations(notesRequest.observations().trim());
			}
			if (notesRequest.diagnosis() != null) {
				record.setDiagnosis(notesRequest.diagnosis().trim());
			}
			if (notesRequest.prescriptionNotes() != null) {
				record.setPrescriptionNotes(notesRequest.prescriptionNotes().trim());
			}
			if (notesRequest.followUpRecommendation() != null) {
				record.setFollowUpRecommendation(notesRequest.followUpRecommendation().trim());
			}
		}
		ConsultationRecord saved = consultationRecordRepository.save(record);
		auditService.log(
				doctor.getUser(),
				AuditCategory.APPOINTMENT,
				"Consultation Notes Updated",
				"APPOINTMENT",
				String.valueOf(apt.getId()),
				"Updated consultation notes for token " + formatToken(apt) + "."
		);
		return toConsultationResponse(apt, doctor, saved);
	}

	private ConsultationRecordResponse toConsultationResponse(
			Appointment apt,
			Doctor doctor,
			ConsultationRecord record
	) {
		SystemSetting settings = systemSettingRepository.findById(1L).orElse(null);
		return new ConsultationRecordResponse(
				record.getId(),
				apt.getId(),
				apt.getAppointmentCode(),
				apt.getAppointmentDate(),
				apt.getAppointmentTime(),
				formatToken(apt),
				apt.getPatient().getFullName(),
				apt.getPatient().getPatientCode(),
				doctor.getUser().getFullName(),
				apt.getDepartment().getName(),
				doctor.getRoomNumber(),
				record.getChiefComplaint(),
				record.getObservations(),
				record.getDiagnosis(),
				record.getPrescriptionNotes(),
				record.getFollowUpRecommendation(),
				record.getDurationMinutes(),
				settings != null ? settings.getHospitalName() : null,
				settings != null ? settings.getContactPhone() : null,
				settings != null ? settings.getAddress() : null,
				apt.getConsultationCompletedAt(),
				record.getUpdatedAt()
		);
	}

	private Doctor resolveDoctorByEmail(String email) {
		User user = userRepository.findByEmailIgnoreCase(email)
				.orElseThrow(() -> new ResourceNotFoundException("Authenticated doctor account not found."));
		return doctorRepository.findByUserId(user.getId())
				.orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found for this account."));
	}

	private Appointment loadAndVerifyOwnership(Doctor doctor, Long appointmentId) {
		Appointment apt = appointmentRepository.findByIdWithDetails(appointmentId)
				.orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));
		if (!apt.getDoctor().getId().equals(doctor.getId())) {
			throw new AccessDeniedException("You cannot manage another doctor's queue.");
		}
		return apt;
	}

	private long countStatus(List<Appointment> list, AppointmentStatus status) {
		return list.stream().filter(a -> a.getStatus() == status).count();
	}

	private String formatToken(Appointment apt) {
		return apt.getQueueToken() != null
				? apt.getQueueToken().getTokenDisplay()
				: queueTokenService.formatTokenDisplay(apt.getDepartment().getCode(), apt.getTokenNumber());
	}
}
