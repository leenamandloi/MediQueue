package com.mediqueue.mediqueue.controller;

import com.mediqueue.mediqueue.dto.department.DepartmentResponse;
import com.mediqueue.mediqueue.service.DepartmentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/departments")
public class DepartmentController {

	private final DepartmentService departmentService;

	public DepartmentController(DepartmentService departmentService) {
		this.departmentService = departmentService;
	}

	@GetMapping
	public ResponseEntity<List<DepartmentResponse>> getActiveDepartments() {
		return ResponseEntity.ok(departmentService.getActiveDepartments());
	}

	@GetMapping("/{id}")
	public ResponseEntity<DepartmentResponse> getDepartmentById(@PathVariable Long id) {
		return ResponseEntity.ok(departmentService.getDepartmentById(id));
	}
}
