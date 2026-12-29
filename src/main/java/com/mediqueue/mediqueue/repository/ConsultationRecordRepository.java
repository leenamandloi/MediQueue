package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.ConsultationRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ConsultationRecordRepository extends JpaRepository<ConsultationRecord, Long> {
	Optional<ConsultationRecord> findByAppointmentId(Long appointmentId);

	List<ConsultationRecord> findByDoctorIdOrderByCreatedAtDesc(Long doctorId);

	List<ConsultationRecord> findByPatientIdOrderByCreatedAtDesc(Long patientId);
}
