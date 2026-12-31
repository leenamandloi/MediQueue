package com.mediqueue.mediqueue.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

/**
 * Lightweight public readiness endpoint used for container wake-up probes
 * without performing database queries or exposing internal configuration.
 */
@RestController
@RequestMapping("/api")
public class HealthController {

	@GetMapping("/health")
	public ResponseEntity<Map<String, String>> health() {
		return ResponseEntity.ok(Map.of(
				"status", "UP",
				"service", "mediqueue",
				"timestamp", Instant.now().toString()
		));
	}
}
