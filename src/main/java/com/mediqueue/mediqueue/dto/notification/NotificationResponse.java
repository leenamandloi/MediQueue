package com.mediqueue.mediqueue.dto.notification;

import com.mediqueue.mediqueue.entity.Notification;
import com.mediqueue.mediqueue.enums.NotificationType;

import java.time.Instant;

public record NotificationResponse(
		Long id,
		NotificationType type,
		String title,
		String message,
		Long appointmentId,
		Boolean read,
		Instant createdAt
) {
	public static NotificationResponse from(Notification notification) {
		return new NotificationResponse(
				notification.getId(),
				notification.getType(),
				notification.getTitle(),
				notification.getMessage(),
				notification.getAppointment() != null ? notification.getAppointment().getId() : null,
				notification.getRead(),
				notification.getCreatedAt()
		);
	}
}
