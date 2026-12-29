package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.QueueToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface QueueTokenRepository extends JpaRepository<QueueToken, Long> {
	Optional<QueueToken> findByAppointmentId(Long appointmentId);

	Optional<QueueToken> findByDoctorIdAndQueueDateAndTokenDisplay(
			Long doctorId,
			LocalDate queueDate,
			String tokenDisplay
	);

	List<QueueToken> findByDoctorIdAndQueueDateOrderByTokenNumberAsc(Long doctorId, LocalDate queueDate);

	List<QueueToken> findByDepartmentIdAndQueueDateOrderByTokenNumberAsc(Long departmentId, LocalDate queueDate);

	List<QueueToken> findByPatientIdOrderByQueueDateDescTokenNumberDesc(Long patientId);
}
