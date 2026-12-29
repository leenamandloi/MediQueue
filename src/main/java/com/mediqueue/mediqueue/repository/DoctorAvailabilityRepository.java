package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.DoctorAvailability;
import com.mediqueue.mediqueue.enums.DayOfWeekCode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DoctorAvailabilityRepository extends JpaRepository<DoctorAvailability, Long> {
	List<DoctorAvailability> findByDoctorId(Long doctorId);

	Optional<DoctorAvailability> findByDoctorIdAndDayOfWeek(Long doctorId, DayOfWeekCode dayOfWeek);
}
