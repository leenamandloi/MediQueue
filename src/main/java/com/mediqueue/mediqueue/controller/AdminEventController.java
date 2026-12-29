package com.mediqueue.mediqueue.controller;

import com.mediqueue.mediqueue.event.AdminEventService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/admin")
public class AdminEventController {

	private final AdminEventService adminEventService;

	public AdminEventController(AdminEventService adminEventService) {
		this.adminEventService = adminEventService;
	}

	@GetMapping(value = "/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
	public SseEmitter streamAdminEvents(HttpServletResponse response) {
		response.setHeader("Cache-Control", "no-cache");
		response.setHeader("X-Accel-Buffering", "no");
		return adminEventService.subscribe();
	}
}
