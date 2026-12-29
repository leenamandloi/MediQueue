package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.DoctorSchedule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface DoctorScheduleRepository extends JpaRepository<DoctorSchedule, Long> {
	List<DoctorSchedule> findByDoctorIdAndScheduleDate(Long doctorId, LocalDate scheduleDate);

	List<DoctorSchedule> findByDoctorIdAndScheduleDateBetween(Long doctorId, LocalDate start, LocalDate end);
}
