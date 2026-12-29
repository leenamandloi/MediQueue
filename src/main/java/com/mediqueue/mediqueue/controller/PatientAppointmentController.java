package com.mediqueue.mediqueue.controller;

import com.mediqueue.mediqueue.dto.appointment.AppointmentResponse;
import com.mediqueue.mediqueue.dto.appointment.BookAppointmentRequest;
import com.mediqueue.mediqueue.dto.queue.PatientQueueStatusResponse;
import com.mediqueue.mediqueue.service.AppointmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/patient")
public class PatientAppointmentController {

	private final AppointmentService appointmentService;

	public PatientAppointmentController(AppointmentService appointmentService) {
		this.appointmentService = appointmentService;
	}

	@PostMapping("/appointments")
	public ResponseEntity<AppointmentResponse> bookAppointment(
			Authentication authentication,
			@Valid @RequestBody BookAppointmentRequest request
	) {
		AppointmentResponse created = appointmentService.bookPatientAppointment(
				authentication.getName(),
				request
		);
		return ResponseEntity.status(HttpStatus.CREATED).body(created);
	}

	@GetMapping("/appointments")
	public ResponseEntity<List<AppointmentResponse>> getMyAppointments(Authentication authentication) {
		return ResponseEntity.ok(appointmentService.getPatientAppointments(authentication.getName()));
	}

	@GetMapping("/appointments/{id}")
	public ResponseEntity<AppointmentResponse> getMyAppointmentById(
			Authentication authentication,
			@PathVariable Long id
	) {
		return ResponseEntity.ok(appointmentService.getPatientAppointmentById(authentication.getName(), id));
	}

	@PatchMapping("/appointments/{id}/cancel")
	public ResponseEntity<AppointmentResponse> cancelMyAppointment(
			Authentication authentication,
			@PathVariable Long id
	) {
		return ResponseEntity.ok(appointmentService.cancelPatientAppointment(authentication.getName(), id));
	}

	@GetMapping("/queue/{appointmentId}")
	public ResponseEntity<PatientQueueStatusResponse> getMyQueueStatus(
			Authentication authentication,
			@PathVariable Long appointmentId
	) {
		return ResponseEntity.ok(appointmentService.getPatientQueueStatus(authentication.getName(), appointmentId));
	}
}
