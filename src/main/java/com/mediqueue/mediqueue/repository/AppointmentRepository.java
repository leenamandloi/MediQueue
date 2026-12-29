package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.Appointment;
import com.mediqueue.mediqueue.enums.AppointmentStatus;
import com.mediqueue.mediqueue.enums.BookingSource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
	Optional<Appointment> findByAppointmentCode(String appointmentCode);

	@Query("""
			SELECT a FROM Appointment a
			JOIN FETCH a.patient p
			JOIN FETCH a.doctor d
			JOIN FETCH d.user du
			JOIN FETCH a.department dept
			LEFT JOIN FETCH a.queueToken qt
			WHERE a.id = :id
			""")
	Optional<Appointment> findByIdWithDetails(@Param("id") Long id);

	@Query("""
			SELECT a FROM Appointment a
			JOIN FETCH a.patient p
			JOIN FETCH a.doctor d
			JOIN FETCH d.user du
			JOIN FETCH a.department dept
			LEFT JOIN FETCH a.queueToken qt
			WHERE p.id = :patientId
			ORDER BY a.appointmentDate DESC, a.appointmentTime DESC
			""")
	List<Appointment> findByPatientIdWithDetails(@Param("patientId") Long patientId);

	@Query("""
			SELECT a FROM Appointment a
			JOIN FETCH a.patient p
			JOIN FETCH a.doctor d
			JOIN FETCH d.user du
			JOIN FETCH a.department dept
			LEFT JOIN FETCH a.queueToken qt
			WHERE a.appointmentDate = :date
			ORDER BY dept.name ASC, a.tokenNumber ASC
			""")
	List<Appointment> findByAppointmentDateWithDetails(@Param("date") LocalDate date);

	@Query("""
			SELECT a FROM Appointment a
			JOIN FETCH a.patient p
			JOIN FETCH a.doctor d
			JOIN FETCH d.user du
			JOIN FETCH a.department dept
			LEFT JOIN FETCH a.queueToken qt
			WHERE d.id = :doctorId AND a.appointmentDate = :date
			ORDER BY a.tokenNumber ASC
			""")
	List<Appointment> findDoctorQueueWithDetails(
			@Param("doctorId") Long doctorId,
			@Param("date") LocalDate date
	);

	@Query(
			value = """
					SELECT a FROM Appointment a
					JOIN FETCH a.patient p
					JOIN FETCH a.doctor d
					JOIN FETCH d.user du
					JOIN FETCH a.department dept
					LEFT JOIN FETCH a.queueToken qt
					WHERE (:date IS NULL OR a.appointmentDate = :date)
					  AND (:status IS NULL OR a.status = :status)
					  AND (:departmentId IS NULL OR dept.id = :departmentId)
					  AND (:doctorId IS NULL OR d.id = :doctorId)
					  AND (:source IS NULL OR a.bookingSource = :source)
					ORDER BY a.appointmentDate DESC, a.appointmentTime DESC, a.tokenNumber ASC
					""",
			countQuery = """
					SELECT COUNT(a) FROM Appointment a
					WHERE (:date IS NULL OR a.appointmentDate = :date)
					  AND (:status IS NULL OR a.status = :status)
					  AND (:departmentId IS NULL OR a.department.id = :departmentId)
					  AND (:doctorId IS NULL OR a.doctor.id = :doctorId)
					  AND (:source IS NULL OR a.bookingSource = :source)
					"""
	)
	Page<Appointment> findAdminAppointments(
			@Param("date") LocalDate date,
			@Param("status") AppointmentStatus status,
			@Param("departmentId") Long departmentId,
			@Param("doctorId") Long doctorId,
			@Param("source") BookingSource source,
			Pageable pageable
	);

	// DB-level aggregate queries for Admin Analytics (no full table loads in Java memory)
	long countByStatus(AppointmentStatus status);

	long countByStatusIn(Collection<AppointmentStatus> statuses);

	long countByAppointmentDate(LocalDate appointmentDate);

	@Query("""
			SELECT a.appointmentDate,
			       COUNT(a),
			       SUM(CASE WHEN a.status = com.mediqueue.mediqueue.enums.AppointmentStatus.COMPLETED THEN 1 ELSE 0 END),
			       SUM(CASE WHEN a.status = com.mediqueue.mediqueue.enums.AppointmentStatus.CANCELLED THEN 1 ELSE 0 END),
			       SUM(CASE WHEN a.status = com.mediqueue.mediqueue.enums.AppointmentStatus.NO_SHOW THEN 1 ELSE 0 END)
			FROM Appointment a
			WHERE a.appointmentDate BETWEEN :startDate AND :endDate
			GROUP BY a.appointmentDate
			ORDER BY a.appointmentDate ASC
			""")
	List<Object[]> aggregateDailyTrends(
			@Param("startDate") LocalDate startDate,
			@Param("endDate") LocalDate endDate
	);

	@Query("""
			SELECT dept.id, dept.name, dept.code,
			       COUNT(a),
			       SUM(CASE WHEN a.status = com.mediqueue.mediqueue.enums.AppointmentStatus.COMPLETED THEN 1 ELSE 0 END),
			       SUM(CASE WHEN a.status = com.mediqueue.mediqueue.enums.AppointmentStatus.CANCELLED THEN 1 ELSE 0 END),
			       SUM(CASE WHEN a.status = com.mediqueue.mediqueue.enums.AppointmentStatus.NO_SHOW THEN 1 ELSE 0 END),
			       SUM(CASE WHEN a.status IN (com.mediqueue.mediqueue.enums.AppointmentStatus.CHECKED_IN, com.mediqueue.mediqueue.enums.AppointmentStatus.WAITING) THEN 1 ELSE 0 END)
			FROM Department dept
			LEFT JOIN Appointment a ON a.department.id = dept.id
			     AND (:startDate IS NULL OR a.appointmentDate >= :startDate)
			     AND (:endDate IS NULL OR a.appointmentDate <= :endDate)
			GROUP BY dept.id, dept.name, dept.code
			ORDER BY COUNT(a) DESC, dept.name ASC
			""")
	List<Object[]> aggregateDepartmentStats(
			@Param("startDate") LocalDate startDate,
			@Param("endDate") LocalDate endDate
	);

	@Query("""
			SELECT d.id, du.fullName, dept.name,
			       COUNT(a),
			       SUM(CASE WHEN a.status = com.mediqueue.mediqueue.enums.AppointmentStatus.COMPLETED THEN 1 ELSE 0 END),
			       SUM(CASE WHEN a.status = com.mediqueue.mediqueue.enums.AppointmentStatus.NO_SHOW THEN 1 ELSE 0 END),
			       SUM(CASE WHEN a.status = com.mediqueue.mediqueue.enums.AppointmentStatus.CANCELLED THEN 1 ELSE 0 END)
			FROM Doctor d
			JOIN d.user du
			JOIN d.department dept
			LEFT JOIN Appointment a ON a.doctor.id = d.id
			     AND (:startDate IS NULL OR a.appointmentDate >= :startDate)
			     AND (:endDate IS NULL OR a.appointmentDate <= :endDate)
			GROUP BY d.id, du.fullName, dept.name
			ORDER BY COUNT(a) DESC, du.fullName ASC
			""")
	List<Object[]> aggregateDoctorStats(
			@Param("startDate") LocalDate startDate,
			@Param("endDate") LocalDate endDate
	);

	List<Appointment> findByPatientIdOrderByAppointmentDateDescAppointmentTimeDesc(Long patientId);

	List<Appointment> findByDoctorIdAndAppointmentDateOrderByTokenNumberAsc(Long doctorId, LocalDate appointmentDate);

	List<Appointment> findByDoctorIdAndAppointmentDateAndStatusInOrderByTokenNumberAsc(
			Long doctorId,
			LocalDate appointmentDate,
			Collection<AppointmentStatus> statuses
	);

	List<Appointment> findByDepartmentIdAndAppointmentDateOrderByAppointmentTimeAsc(Long departmentId, LocalDate appointmentDate);

	List<Appointment> findByAppointmentDateBetweenOrderByAppointmentDateDescAppointmentTimeDesc(
			LocalDate start,
			LocalDate end
	);

	long countByDoctorIdAndAppointmentDateAndStatusIn(
			Long doctorId,
			LocalDate appointmentDate,
			Collection<AppointmentStatus> statuses
	);

	long countByDoctorIdAndAppointmentDateAndStatusInAndTokenNumberLessThan(
			Long doctorId,
			LocalDate appointmentDate,
			Collection<AppointmentStatus> statuses,
			Integer tokenNumber
	);

	long countByDepartmentIdAndStatusIn(Long departmentId, Collection<AppointmentStatus> statuses);

	long countByDepartmentId(Long departmentId);

	boolean existsByDoctorIdAndAppointmentDateAndTokenNumber(
			Long doctorId,
			LocalDate appointmentDate,
			Integer tokenNumber
	);

	boolean existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndStatusIn(
			Long doctorId,
			LocalDate appointmentDate,
			LocalTime appointmentTime,
			Collection<AppointmentStatus> statuses
	);

	boolean existsByPatientIdAndDoctorIdAndAppointmentDateAndAppointmentTimeAndStatusIn(
			Long patientId,
			Long doctorId,
			LocalDate appointmentDate,
			LocalTime appointmentTime,
			Collection<AppointmentStatus> statuses
	);

	@Query("""
			SELECT a.appointmentTime FROM Appointment a
			WHERE a.doctor.id = :doctorId
			  AND a.appointmentDate = :date
			  AND a.status IN :statuses
			ORDER BY a.appointmentTime ASC
			""")
	List<LocalTime> findBookedTimesByDoctorAndDate(
			@Param("doctorId") Long doctorId,
			@Param("date") LocalDate date,
			@Param("statuses") Collection<AppointmentStatus> statuses
	);
}
