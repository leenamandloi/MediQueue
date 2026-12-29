package com.mediqueue.mediqueue.controller;

import com.mediqueue.mediqueue.dto.appointment.AppointmentResponse;
import com.mediqueue.mediqueue.dto.appointment.ConsultationCompleteRequest;
import com.mediqueue.mediqueue.dto.appointment.ConsultationRecordResponse;
import com.mediqueue.mediqueue.dto.queue.DoctorQueueSummaryResponse;
import com.mediqueue.mediqueue.service.DoctorQueueService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/doctor/queue")
public class DoctorQueueController {

	private final DoctorQueueService doctorQueueService;

	public DoctorQueueController(DoctorQueueService doctorQueueService) {
		this.doctorQueueService = doctorQueueService;
	}

	@GetMapping
	public ResponseEntity<List<AppointmentResponse>> getMyQueue(
			Authentication authentication,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
	) {
		return ResponseEntity.ok(doctorQueueService.getDoctorQueue(authentication.getName(), date));
	}

	@GetMapping("/summary")
	public ResponseEntity<DoctorQueueSummaryResponse> getMyQueueSummary(
			Authentication authentication,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
	) {
		return ResponseEntity.ok(doctorQueueService.getDoctorQueueSummary(authentication.getName(), date));
	}

	@PostMapping("/{appointmentId}/call-next")
	public ResponseEntity<ConsultationCompleteRequest.QueueActionResponse> callNext(
			Authentication authentication,
			@PathVariable Long appointmentId
	) {
		return ResponseEntity.ok(doctorQueueService.callNextPatient(authentication.getName(), appointmentId));
	}

	@PostMapping("/{appointmentId}/start")
	public ResponseEntity<ConsultationCompleteRequest.QueueActionResponse> startConsultation(
			Authentication authentication,
			@PathVariable Long appointmentId
	) {
		return ResponseEntity.ok(doctorQueueService.startConsultation(authentication.getName(), appointmentId));
	}

	@PostMapping("/{appointmentId}/complete")
	public ResponseEntity<ConsultationCompleteRequest.QueueActionResponse> completeConsultation(
			Authentication authentication,
			@PathVariable Long appointmentId,
			@Valid @RequestBody(required = false) ConsultationCompleteRequest request
	) {
		return ResponseEntity.ok(doctorQueueService.completeConsultation(
				authentication.getName(),
				appointmentId,
				request
		));
	}

	@PostMapping("/{appointmentId}/no-show")
	public ResponseEntity<ConsultationCompleteRequest.QueueActionResponse> markNoShow(
			Authentication authentication,
			@PathVariable Long appointmentId
	) {
		return ResponseEntity.ok(doctorQueueService.markNoShow(authentication.getName(), appointmentId));
	}

	@GetMapping("/{appointmentId}/consultation")
	public ResponseEntity<ConsultationRecordResponse> getConsultationRecord(
			Authentication authentication,
			@PathVariable Long appointmentId
	) {
		return ResponseEntity.ok(doctorQueueService.getConsultationRecord(
				authentication.getName(),
				appointmentId
		));
	}

	@PutMapping("/{appointmentId}/consultation")
	public ResponseEntity<ConsultationRecordResponse> updateConsultationRecord(
			Authentication authentication,
			@PathVariable Long appointmentId,
			@Valid @RequestBody ConsultationCompleteRequest request
	) {
		return ResponseEntity.ok(doctorQueueService.updateConsultationRecord(
				authentication.getName(),
				appointmentId,
				request
		));
	}
}
