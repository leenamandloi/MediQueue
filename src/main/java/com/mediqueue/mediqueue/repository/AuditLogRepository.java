package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.AuditLog;
import com.mediqueue.mediqueue.enums.AuditCategory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
	List<AuditLog> findTop100ByOrderByCreatedAtDesc();

	List<AuditLog> findByCategoryOrderByCreatedAtDesc(AuditCategory category);

	List<AuditLog> findByActorUserIdOrderByCreatedAtDesc(Long actorUserId);

	@Query("""
			SELECT a FROM AuditLog a
			WHERE (:category IS NULL OR a.category = :category)
			  AND (:actor IS NULL OR LOWER(a.actorName) LIKE LOWER(CONCAT('%', :actor, '%')))
			  AND (:fromInstant IS NULL OR a.createdAt >= :fromInstant)
			  AND (:toInstant IS NULL OR a.createdAt <= :toInstant)
			ORDER BY a.createdAt DESC, a.id DESC
			""")
	Page<AuditLog> findAdminAuditLogs(
			@Param("category") AuditCategory category,
			@Param("actor") String actor,
			@Param("fromInstant") Instant fromInstant,
			@Param("toInstant") Instant toInstant,
			Pageable pageable
	);
}
