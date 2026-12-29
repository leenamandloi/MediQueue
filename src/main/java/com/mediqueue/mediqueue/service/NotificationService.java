package com.mediqueue.mediqueue.service;

import com.mediqueue.mediqueue.dto.common.PagedResponse;
import com.mediqueue.mediqueue.dto.notification.NotificationResponse;
import com.mediqueue.mediqueue.dto.notification.UnreadCountResponse;
import com.mediqueue.mediqueue.entity.Appointment;
import com.mediqueue.mediqueue.entity.Notification;
import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.NotificationType;
import com.mediqueue.mediqueue.exception.ResourceNotFoundException;
import com.mediqueue.mediqueue.repository.NotificationRepository;
import com.mediqueue.mediqueue.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

	private final NotificationRepository notificationRepository;
	private final UserRepository userRepository;

	public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
		this.notificationRepository = notificationRepository;
		this.userRepository = userRepository;
	}

	/**
	 * Creates a notification if an identical (user, appointment, type) alert does not already exist,
	 * avoiding duplicates during retries.
	 */
	@Transactional(propagation = Propagation.REQUIRED)
	public void notifyUser(
			User recipient,
			Appointment appointment,
			NotificationType type,
			String title,
			String message
	) {
		if (recipient == null) {
			return;
		}
		if (appointment != null && notificationRepository.existsByUserIdAndAppointmentIdAndType(
				recipient.getId(),
				appointment.getId(),
				type
		)) {
			return;
		}

		Notification notification = new Notification();
		notification.setUser(recipient);
		notification.setAppointment(appointment);
		notification.setType(type);
		notification.setTitle(title.length() > 150 ? title.substring(0, 150) : title);
		notification.setMessage(message.length() > 500 ? message.substring(0, 500) : message);
		notification.setRead(false);
		notificationRepository.save(notification);
	}

	@Transactional(readOnly = true)
	public PagedResponse<NotificationResponse> getMyNotifications(String email, int page, int size) {
		User user = resolveUser(email);
		Pageable pageable = PagedResponse.safePageable(page, size);
		Page<NotificationResponse> mapped = notificationRepository
				.findByUserIdOrderByCreatedAtDesc(user.getId(), pageable)
				.map(NotificationResponse::from);
		return PagedResponse.from(mapped);
	}

	@Transactional(readOnly = true)
	public UnreadCountResponse getUnreadCount(String email) {
		User user = resolveUser(email);
		return new UnreadCountResponse(notificationRepository.countByUserIdAndReadFalse(user.getId()));
	}

	@Transactional
	public NotificationResponse markAsRead(String email, Long notificationId) {
		User user = resolveUser(email);
		Notification notification = notificationRepository.findById(notificationId)
				.orElseThrow(() -> new ResourceNotFoundException("Notification not found with id: " + notificationId));
		if (!notification.getUser().getId().equals(user.getId())) {
			throw new AccessDeniedException("You cannot modify another user's notification.");
		}
		notification.setRead(true);
		return NotificationResponse.from(notificationRepository.save(notification));
	}

	@Transactional
	public int markAllAsRead(String email) {
		User user = resolveUser(email);
		return notificationRepository.markAllAsReadForUser(user.getId());
	}

	private User resolveUser(String email) {
		return userRepository.findByEmailIgnoreCase(email)
				.orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
	}
}
