package com.mediqueue.mediqueue.dto.admin;

import com.mediqueue.mediqueue.entity.AuditLog;
import com.mediqueue.mediqueue.enums.AuditCategory;

import java.time.Instant;

public record AuditLogResponse(
		Long id,
		Long actorUserId,
		String actorName,
		AuditCategory category,
		String action,
		String entityType,
		String entityId,
		String description,
		Instant createdAt
) {
	public static AuditLogResponse from(AuditLog log) {
		return new AuditLogResponse(
				log.getId(),
				log.getActorUser() != null ? log.getActorUser().getId() : null,
				log.getActorName(),
				log.getCategory(),
				log.getAction(),
				log.getEntityType(),
				log.getEntityId(),
				log.getDescription(),
				log.getCreatedAt()
		);
	}
}
