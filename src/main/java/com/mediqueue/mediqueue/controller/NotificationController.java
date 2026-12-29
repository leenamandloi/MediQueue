package com.mediqueue.mediqueue.controller;

import com.mediqueue.mediqueue.dto.common.PagedResponse;
import com.mediqueue.mediqueue.dto.notification.NotificationResponse;
import com.mediqueue.mediqueue.dto.notification.UnreadCountResponse;
import com.mediqueue.mediqueue.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

	private final NotificationService notificationService;

	public NotificationController(NotificationService notificationService) {
		this.notificationService = notificationService;
	}

	@GetMapping
	public ResponseEntity<PagedResponse<NotificationResponse>> getMyNotifications(
			Authentication authentication,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size
	) {
		return ResponseEntity.ok(
				notificationService.getMyNotifications(authentication.getName(), page, size)
		);
	}

	@GetMapping("/unread-count")
	public ResponseEntity<UnreadCountResponse> getUnreadCount(Authentication authentication) {
		return ResponseEntity.ok(notificationService.getUnreadCount(authentication.getName()));
	}

	@PatchMapping("/{id}/read")
	public ResponseEntity<NotificationResponse> markAsRead(
			Authentication authentication,
			@PathVariable Long id
	) {
		return ResponseEntity.ok(notificationService.markAsRead(authentication.getName(), id));
	}

	@PatchMapping("/read-all")
	public ResponseEntity<Map<String, Integer>> markAllAsRead(Authentication authentication) {
		int updated = notificationService.markAllAsRead(authentication.getName());
		return ResponseEntity.ok(Map.of("updatedCount", updated));
	}
}
