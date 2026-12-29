package com.mediqueue.mediqueue.controller;

import com.mediqueue.mediqueue.dto.doctor.DoctorAvailabilityResponse;
import com.mediqueue.mediqueue.dto.doctor.DoctorCreateRequest;
import com.mediqueue.mediqueue.dto.doctor.DoctorResponse;
import com.mediqueue.mediqueue.dto.doctor.DoctorStatusRequest;
import com.mediqueue.mediqueue.dto.doctor.DoctorUpdateRequest;
import com.mediqueue.mediqueue.dto.doctor.DoctorWeeklyScheduleRequest;
import com.mediqueue.mediqueue.service.DoctorService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/doctors")
public class AdminDoctorController {

	private final DoctorService doctorService;

	public AdminDoctorController(DoctorService doctorService) {
		this.doctorService = doctorService;
	}

	@GetMapping
	public ResponseEntity<List<DoctorResponse>> getAllDoctors() {
		return ResponseEntity.ok(doctorService.getAllDoctorsForAdmin());
	}

	@PostMapping
	public ResponseEntity<DoctorResponse> createDoctor(@Valid @RequestBody DoctorCreateRequest request) {
		DoctorResponse created = doctorService.createDoctor(request);
		return ResponseEntity.status(HttpStatus.CREATED).body(created);
	}

	@PutMapping("/{id}")
	public ResponseEntity<DoctorResponse> updateDoctor(
			@PathVariable Long id,
			@Valid @RequestBody DoctorUpdateRequest request
	) {
		return ResponseEntity.ok(doctorService.updateDoctor(id, request));
	}

	@PatchMapping("/{id}/status")
	public ResponseEntity<DoctorResponse> updateDoctorStatus(
			@PathVariable Long id,
			@Valid @RequestBody DoctorStatusRequest request
	) {
		return ResponseEntity.ok(doctorService.updateDoctorStatus(id, request.status()));
	}

	@GetMapping("/{id}/availability")
	public ResponseEntity<DoctorAvailabilityResponse> getDoctorAvailability(@PathVariable Long id) {
		return ResponseEntity.ok(doctorService.getDoctorAvailabilityForAdmin(id));
	}

	@PutMapping("/{id}/availability")
	public ResponseEntity<DoctorAvailabilityResponse> updateDoctorAvailability(
			@PathVariable Long id,
			@Valid @RequestBody DoctorWeeklyScheduleRequest request
	) {
		return ResponseEntity.ok(doctorService.updateDoctorAvailability(id, request.weeklySchedule()));
	}
}
