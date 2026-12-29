package com.mediqueue.mediqueue.service;

import com.mediqueue.mediqueue.entity.AuditLog;
import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.AuditCategory;
import com.mediqueue.mediqueue.repository.AuditLogRepository;
import com.mediqueue.mediqueue.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

	private final AuditLogRepository auditLogRepository;
	private final UserRepository userRepository;

	public AuditService(AuditLogRepository auditLogRepository, UserRepository userRepository) {
		this.auditLogRepository = auditLogRepository;
		this.userRepository = userRepository;
	}

	/**
	 * Records an audit entry inside the caller's transaction so audit history
	 * stays consistent with the business operation and never recurses.
	 */
	@Transactional(propagation = Propagation.REQUIRED)
	public void log(
			User actor,
			AuditCategory category,
			String action,
			String entityType,
			String entityId,
			String description
	) {
		AuditLog entry = new AuditLog();
		entry.setActorUser(actor);
		entry.setActorName(actor != null ? actor.getFullName() : "System");
		entry.setCategory(category);
		entry.setAction(truncate(action, 100));
		entry.setEntityType(truncate(entityType, 50));
		entry.setEntityId(truncate(entityId, 50));
		entry.setDescription(truncate(description, 500));
		auditLogRepository.save(entry);
	}

	@Transactional(propagation = Propagation.REQUIRED)
	public void logCurrentActor(
			AuditCategory category,
			String action,
			String entityType,
			String entityId,
			String description
	) {
		User actor = resolveAuthenticatedUserOrNull();
		log(actor, category, action, entityType, entityId, description);
	}

	private User resolveAuthenticatedUserOrNull() {
		Authentication auth = SecurityContextHolder.getContext().getAuthentication();
		if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
			return null;
		}
		return userRepository.findByEmailIgnoreCase(auth.getName()).orElse(null);
	}

	private String truncate(String value, int maxLen) {
		if (value == null) {
			return null;
		}
		return value.length() <= maxLen ? value : value.substring(0, maxLen);
	}
}
