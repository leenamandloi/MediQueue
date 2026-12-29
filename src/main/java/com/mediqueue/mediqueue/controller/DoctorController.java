package com.mediqueue.mediqueue.controller;

import com.mediqueue.mediqueue.dto.doctor.DoctorAvailabilityResponse;
import com.mediqueue.mediqueue.dto.doctor.DoctorResponse;
import com.mediqueue.mediqueue.service.DoctorService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@RestController
@RequestMapping("/api/doctors")
public class DoctorController {

	private final DoctorService doctorService;

	public DoctorController(DoctorService doctorService) {
		this.doctorService = doctorService;
	}

	@GetMapping
	public ResponseEntity<List<DoctorResponse>> getActiveDoctors() {
		return ResponseEntity.ok(doctorService.getActiveDoctors());
	}

	@GetMapping("/{id}")
	public ResponseEntity<DoctorResponse> getDoctorById(@PathVariable Long id) {
		return ResponseEntity.ok(doctorService.getPublicDoctorById(id));
	}

	@GetMapping("/department/{departmentId}")
	public ResponseEntity<List<DoctorResponse>> getDoctorsByDepartment(@PathVariable Long departmentId) {
		return ResponseEntity.ok(doctorService.getActiveDoctorsByDepartment(departmentId));
	}

	@GetMapping("/{id}/availability")
	public ResponseEntity<DoctorAvailabilityResponse> getDoctorAvailability(@PathVariable Long id) {
		return ResponseEntity.ok(doctorService.getDoctorAvailability(id));
	}

	@GetMapping("/{id}/booked-slots")
	public ResponseEntity<List<LocalTime>> getBookedSlots(
			@PathVariable Long id,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
	) {
		return ResponseEntity.ok(doctorService.getBookedSlots(id, date));
	}
}
