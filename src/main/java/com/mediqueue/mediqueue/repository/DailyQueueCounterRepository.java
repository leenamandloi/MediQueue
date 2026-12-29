package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.DailyQueueCounter;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface DailyQueueCounterRepository extends JpaRepository<DailyQueueCounter, Long> {

	Optional<DailyQueueCounter> findByDoctorIdAndQueueDate(Long doctorId, LocalDate queueDate);

	@Modifying
	@Query(
			value = """
					INSERT INTO daily_queue_counters (doctor_id, queue_date, last_token)
					VALUES (:doctorId, :queueDate, 0)
					ON DUPLICATE KEY UPDATE last_token = last_token
					""",
			nativeQuery = true
	)
	void initCounterIfAbsent(
			@Param("doctorId") Long doctorId,
			@Param("queueDate") LocalDate queueDate
	);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("SELECT c FROM DailyQueueCounter c WHERE c.doctor.id = :doctorId AND c.queueDate = :queueDate")
	Optional<DailyQueueCounter> findByDoctorIdAndQueueDateForUpdate(
			@Param("doctorId") Long doctorId,
			@Param("queueDate") LocalDate queueDate
	);
}
