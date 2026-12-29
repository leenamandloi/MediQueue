package com.mediqueue.mediqueue.service;

import com.mediqueue.mediqueue.entity.Appointment;
import com.mediqueue.mediqueue.entity.DailyQueueCounter;
import com.mediqueue.mediqueue.entity.Department;
import com.mediqueue.mediqueue.entity.Doctor;
import com.mediqueue.mediqueue.entity.QueueToken;
import com.mediqueue.mediqueue.enums.AppointmentStatus;
import com.mediqueue.mediqueue.repository.AppointmentRepository;
import com.mediqueue.mediqueue.repository.DailyQueueCounterRepository;
import com.mediqueue.mediqueue.repository.QueueTokenRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class QueueTokenService {

	public static final List<AppointmentStatus> WAITING_STATUSES =
			List.of(AppointmentStatus.CHECKED_IN, AppointmentStatus.WAITING);

	public static final List<AppointmentStatus> ACTIVE_BOOKING_STATUSES = List.of(
			AppointmentStatus.SCHEDULED,
			AppointmentStatus.CHECKED_IN,
			AppointmentStatus.WAITING,
			AppointmentStatus.CALLED,
			AppointmentStatus.IN_CONSULTATION
	);

	private final DailyQueueCounterRepository counterRepository;
	private final QueueTokenRepository queueTokenRepository;
	private final AppointmentRepository appointmentRepository;

	public QueueTokenService(
			DailyQueueCounterRepository counterRepository,
			QueueTokenRepository queueTokenRepository,
			AppointmentRepository appointmentRepository
	) {
		this.counterRepository = counterRepository;
		this.queueTokenRepository = queueTokenRepository;
		this.appointmentRepository = appointmentRepository;
	}

	/**
	 * Acquires a row-level pessimistic write lock on the doctor's daily counter row,
	 * creating the row atomically first if missing.
	 */
	@Transactional(propagation = Propagation.MANDATORY)
	public DailyQueueCounter lockDoctorQueueCounter(Long doctorId, LocalDate queueDate) {
		counterRepository.initCounterIfAbsent(doctorId, queueDate);
		return counterRepository.findByDoctorIdAndQueueDateForUpdate(doctorId, queueDate)
				.orElseThrow(() -> new IllegalStateException("Unable to lock daily queue counter."));
	}

	@Transactional(propagation = Propagation.MANDATORY)
	public int allocateNextTokenNumber(Doctor doctor, LocalDate queueDate) {
		DailyQueueCounter counter = lockDoctorQueueCounter(doctor.getId(), queueDate);
		int nextToken = counter.getLastToken() + 1;
		counter.setLastToken(nextToken);
		counterRepository.save(counter);
		return nextToken;
	}

	@Transactional(propagation = Propagation.MANDATORY)
	public QueueToken issueTokenForAppointment(
			Appointment appointment,
			Doctor doctor,
			Department department,
			int tokenNumber
	) {
		String prefix = department.getCode();
		String tokenDisplay = formatTokenDisplay(prefix, tokenNumber);

		long waitingAhead = appointmentRepository.countByDoctorIdAndAppointmentDateAndStatusInAndTokenNumberLessThan(
				doctor.getId(),
				appointment.getAppointmentDate(),
				WAITING_STATUSES,
				tokenNumber
		);
		int avgMinutes = doctor.getAverageConsultationMinutes() != null
				? doctor.getAverageConsultationMinutes()
				: 10;

		QueueToken queueToken = new QueueToken();
		queueToken.setAppointment(appointment);
		queueToken.setPatient(appointment.getPatient());
		queueToken.setDoctor(doctor);
		queueToken.setDepartment(department);
		queueToken.setQueueDate(appointment.getAppointmentDate());
		queueToken.setPrefix(prefix);
		queueToken.setTokenNumber(tokenNumber);
		queueToken.setTokenDisplay(tokenDisplay);
		queueToken.setQueuePosition((int) waitingAhead + 1);
		queueToken.setEstimatedWaitMinutes((int) waitingAhead * avgMinutes);

		return queueTokenRepository.save(queueToken);
	}

	public String formatTokenDisplay(String prefix, int tokenNumber) {
		return prefix + "-" + String.format("%03d", tokenNumber);
	}
}
