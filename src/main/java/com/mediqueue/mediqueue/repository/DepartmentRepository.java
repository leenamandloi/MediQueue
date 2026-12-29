package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
	Optional<Department> findByNameIgnoreCase(String name);

	Optional<Department> findByCodeIgnoreCase(String code);

	boolean existsByNameIgnoreCase(String name);

	boolean existsByCodeIgnoreCase(String code);

	List<Department> findByActiveTrueOrderByNameAsc();

	List<Department> findAllByOrderByNameAsc();
}
