package com.mediqueue.mediqueue.event;

import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.security.Role;

import java.time.Instant;

/**
 * Safe, minimal payload broadcast to connected ADMIN SSE clients after DB commit.
 * Never includes passwords, hashes, emails, phone numbers, or JWT tokens.
 */
public record AdminUserEvent(
		String type,
		Long userId,
		String displayName,
		Role role,
		UserStatus status,
		Instant timestamp
) {
	public static final String USER_CREATED = "USER_CREATED";
	public static final String USER_STATUS_UPDATED = "USER_STATUS_UPDATED";
	public static final String USER_ROLE_UPDATED = "USER_ROLE_UPDATED";

	public static AdminUserEvent userCreated(Long userId, String displayName, Role role, UserStatus status) {
		return new AdminUserEvent(USER_CREATED, userId, displayName, role, status, Instant.now());
	}

	public static AdminUserEvent statusUpdated(Long userId, String displayName, Role role, UserStatus status) {
		return new AdminUserEvent(USER_STATUS_UPDATED, userId, displayName, role, status, Instant.now());
	}

	public static AdminUserEvent roleUpdated(Long userId, String displayName, Role role, UserStatus status) {
		return new AdminUserEvent(USER_ROLE_UPDATED, userId, displayName, role, status, Instant.now());
	}
}
