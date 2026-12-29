package com.mediqueue.mediqueue.dto.auth;

import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.security.Role;

public record UserProfileResponse(
		Long id,
		String fullName,
		String email,
		String phone,
		Role role,
		UserStatus status
) {
	public static UserProfileResponse from(User user) {
		return new UserProfileResponse(
				user.getId(),
				user.getFullName(),
				user.getEmail(),
				user.getPhone(),
				user.getRole(),
				user.getStatus()
		);
	}
}
