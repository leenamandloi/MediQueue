package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.Doctor;
import com.mediqueue.mediqueue.enums.AvailabilityStatus;
import com.mediqueue.mediqueue.enums.UserStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
	Optional<Doctor> findByUserId(Long userId);

	List<Doctor> findByDepartmentId(Long departmentId);

	List<Doctor> findByDepartmentIdAndAvailabilityStatus(Long departmentId, AvailabilityStatus status);

	List<Doctor> findByAvailabilityStatus(AvailabilityStatus status);

	long countByDepartmentId(Long departmentId);

	long countByDepartmentIdAndUserStatus(Long departmentId, UserStatus status);

	@Query("""
			SELECT d FROM Doctor d
			JOIN FETCH d.user u
			JOIN FETCH d.department dept
			ORDER BY u.fullName ASC
			""")
	List<Doctor> findAllWithDetails();

	@Query("""
			SELECT d FROM Doctor d
			JOIN FETCH d.user u
			JOIN FETCH d.department dept
			WHERE u.status = :status AND dept.active = true
			ORDER BY u.fullName ASC
			""")
	List<Doctor> findAllActiveWithDetails(@Param("status") UserStatus status);

	@Query("""
			SELECT d FROM Doctor d
			JOIN FETCH d.user u
			JOIN FETCH d.department dept
			WHERE dept.id = :departmentId AND u.status = :status AND dept.active = true
			ORDER BY u.fullName ASC
			""")
	List<Doctor> findActiveByDepartmentWithDetails(
			@Param("departmentId") Long departmentId,
			@Param("status") UserStatus status
	);

	@Query("""
			SELECT d FROM Doctor d
			JOIN FETCH d.user u
			JOIN FETCH d.department dept
			WHERE d.id = :id
			""")
	Optional<Doctor> findByIdWithDetails(@Param("id") Long id);
}
