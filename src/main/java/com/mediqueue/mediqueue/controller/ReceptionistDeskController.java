package com.mediqueue.mediqueue.controller;

import com.mediqueue.mediqueue.dto.appointment.AppointmentResponse;
import com.mediqueue.mediqueue.dto.appointment.WalkInRequest;
import com.mediqueue.mediqueue.dto.queue.DepartmentQueueSummaryResponse;
import com.mediqueue.mediqueue.service.AppointmentService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/receptionist")
public class ReceptionistDeskController {

	private final AppointmentService appointmentService;

	public ReceptionistDeskController(AppointmentService appointmentService) {
		this.appointmentService = appointmentService;
	}

	@PostMapping("/walk-ins")
	public ResponseEntity<AppointmentResponse> registerWalkIn(
			Authentication authentication,
			@Valid @RequestBody WalkInRequest request
	) {
		AppointmentResponse created = appointmentService.registerWalkIn(authentication.getName(), request);
		return ResponseEntity.status(HttpStatus.CREATED).body(created);
	}

	@GetMapping("/appointments")
	public ResponseEntity<List<AppointmentResponse>> getAppointments(
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
	) {
		return ResponseEntity.ok(appointmentService.getReceptionistAppointments(date));
	}

	@PatchMapping("/appointments/{id}/check-in")
	public ResponseEntity<AppointmentResponse> checkIn(@PathVariable Long id) {
		return ResponseEntity.ok(appointmentService.checkInAppointment(id));
	}

	@GetMapping("/queues")
	public ResponseEntity<List<DepartmentQueueSummaryResponse>> getDepartmentQueues(
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
	) {
		return ResponseEntity.ok(appointmentService.getDepartmentQueues(date));
	}
}
