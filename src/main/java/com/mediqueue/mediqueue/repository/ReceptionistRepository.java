package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.Receptionist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReceptionistRepository extends JpaRepository<Receptionist, Long> {
	Optional<Receptionist> findByUserId(Long userId);

	List<Receptionist> findByDepartmentId(Long departmentId);

	@Query("""
			SELECT r FROM Receptionist r
			JOIN FETCH r.user u
			JOIN FETCH r.department d
			ORDER BY u.fullName ASC
			""")
	List<Receptionist> findAllWithDetails();

	@Query("""
			SELECT r FROM Receptionist r
			JOIN FETCH r.user u
			JOIN FETCH r.department d
			WHERE r.id = :id
			""")
	Optional<Receptionist> findByIdWithDetails(@Param("id") Long id);
}
