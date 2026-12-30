package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.DailyQueueCounter;
import org.springframework.data.jpa.repository.JpaRepository;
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

	@Query(
			value = """
					SELECT *
					FROM daily_queue_counters
					WHERE doctor_id = :doctorId
					  AND queue_date = :queueDate
					FOR UPDATE
					""",
			nativeQuery = true
	)
	Optional<DailyQueueCounter> findByDoctorIdAndQueueDateForUpdate(
			@Param("doctorId") Long doctorId,
			@Param("queueDate") LocalDate queueDate
	);
}
