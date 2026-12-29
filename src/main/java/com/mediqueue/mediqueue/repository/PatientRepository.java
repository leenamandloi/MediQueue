package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {
	Optional<Patient> findByPatientCode(String patientCode);

	Optional<Patient> findByUserId(Long userId);

	List<Patient> findByPhone(String phone);

	List<Patient> findByFullNameContainingIgnoreCase(String fullName);
}
