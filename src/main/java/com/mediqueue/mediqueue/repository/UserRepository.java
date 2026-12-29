package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.security.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
	Optional<User> findByEmailIgnoreCase(String email);

	boolean existsByEmailIgnoreCase(String email);

	List<User> findByRole(Role role);

	List<User> findByRoleAndStatus(Role role, UserStatus status);

	long countByRole(Role role);

	@Query("""
			SELECT u FROM User u
			WHERE (:role IS NULL OR u.role = :role)
			  AND (:status IS NULL OR u.status = :status)
			  AND (:search IS NULL OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
			       OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')))
			ORDER BY u.createdAt DESC, u.id DESC
			""")
	Page<User> findAdminUsers(
			@Param("role") Role role,
			@Param("status") UserStatus status,
			@Param("search") String search,
			Pageable pageable
	);
}
