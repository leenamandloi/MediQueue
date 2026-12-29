package com.mediqueue.mediqueue.controller;

import com.mediqueue.mediqueue.dto.department.DepartmentRequest;
import com.mediqueue.mediqueue.dto.department.DepartmentResponse;
import com.mediqueue.mediqueue.dto.department.DepartmentStatusRequest;
import com.mediqueue.mediqueue.service.DepartmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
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
@RequestMapping("/api/admin/departments")
public class AdminDepartmentController {

	private final DepartmentService departmentService;

	public AdminDepartmentController(DepartmentService departmentService) {
		this.departmentService = departmentService;
	}

	@GetMapping
	public ResponseEntity<List<DepartmentResponse>> getAllDepartments() {
		return ResponseEntity.ok(departmentService.getAllDepartmentsForAdmin());
	}

	@PostMapping
	public ResponseEntity<DepartmentResponse> createDepartment(@Valid @RequestBody DepartmentRequest request) {
		DepartmentResponse created = departmentService.createDepartment(request);
		return ResponseEntity.status(HttpStatus.CREATED).body(created);
	}

	@PutMapping("/{id}")
	public ResponseEntity<DepartmentResponse> updateDepartment(
			@PathVariable Long id,
			@Valid @RequestBody DepartmentRequest request
	) {
		return ResponseEntity.ok(departmentService.updateDepartment(id, request));
	}

	@PatchMapping("/{id}/status")
	public ResponseEntity<DepartmentResponse> updateDepartmentStatus(
			@PathVariable Long id,
			@Valid @RequestBody DepartmentStatusRequest request
	) {
		return ResponseEntity.ok(departmentService.updateDepartmentStatus(id, request.active()));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> deleteDepartment(@PathVariable Long id) {
		departmentService.deleteDepartment(id);
		return ResponseEntity.noContent().build();
	}
}
