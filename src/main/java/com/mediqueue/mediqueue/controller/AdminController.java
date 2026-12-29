package com.mediqueue.mediqueue.controller;

import com.mediqueue.mediqueue.dto.admin.AdminQueueSummaryResponse;
import com.mediqueue.mediqueue.dto.admin.AnalyticsDtos;
import com.mediqueue.mediqueue.dto.admin.AuditLogResponse;
import com.mediqueue.mediqueue.dto.admin.ReceptionistCreateRequest;
import com.mediqueue.mediqueue.dto.admin.ReceptionistResponse;
import com.mediqueue.mediqueue.dto.admin.ReceptionistUpdateRequest;
import com.mediqueue.mediqueue.dto.admin.SystemSettingsRequest;
import com.mediqueue.mediqueue.dto.admin.SystemSettingsResponse;
import com.mediqueue.mediqueue.dto.admin.UserRoleUpdateRequest;
import com.mediqueue.mediqueue.dto.admin.UserStatusUpdateRequest;
import com.mediqueue.mediqueue.dto.appointment.AppointmentResponse;
import com.mediqueue.mediqueue.dto.auth.UserProfileResponse;
import com.mediqueue.mediqueue.dto.common.PagedResponse;
import com.mediqueue.mediqueue.enums.AppointmentStatus;
import com.mediqueue.mediqueue.enums.AuditCategory;
import com.mediqueue.mediqueue.enums.BookingSource;
import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.security.Role;
import com.mediqueue.mediqueue.service.AdminService;
import com.mediqueue.mediqueue.service.AnalyticsService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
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
@RequestMapping("/api/admin")
public class AdminController {

	private final AdminService adminService;
	private final AnalyticsService analyticsService;

	public AdminController(AdminService adminService, AnalyticsService analyticsService) {
		this.adminService = adminService;
		this.analyticsService = analyticsService;
	}

	// ---- Users ----
	@GetMapping("/users")
	public ResponseEntity<PagedResponse<UserProfileResponse>> getUsers(
			@RequestParam(required = false) Role role,
			@RequestParam(required = false) UserStatus status,
			@RequestParam(required = false) String search,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size
	) {
		return ResponseEntity.ok(adminService.getUsers(role, status, search, page, size));
	}

	@GetMapping("/users/{id}")
	public ResponseEntity<UserProfileResponse> getUserById(@PathVariable Long id) {
		return ResponseEntity.ok(adminService.getUserById(id));
	}

	@PatchMapping("/users/{id}/status")
	public ResponseEntity<UserProfileResponse> updateUserStatus(
			Authentication authentication,
			@PathVariable Long id,
			@Valid @RequestBody UserStatusUpdateRequest request
	) {
		return ResponseEntity.ok(adminService.updateUserStatus(authentication.getName(), id, request.status()));
	}

	@PatchMapping("/users/{id}/role")
	public ResponseEntity<UserProfileResponse> updateUserRole(
			Authentication authentication,
			@PathVariable Long id,
			@Valid @RequestBody UserRoleUpdateRequest request
	) {
		return ResponseEntity.ok(adminService.updateUserRole(authentication.getName(), id, request.role()));
	}

	// ---- Receptionists ----
	@GetMapping("/receptionists")
	public ResponseEntity<List<ReceptionistResponse>> getReceptionists() {
		return ResponseEntity.ok(adminService.getReceptionists());
	}

	@GetMapping("/receptionists/{id}")
	public ResponseEntity<ReceptionistResponse> getReceptionistById(@PathVariable Long id) {
		return ResponseEntity.ok(adminService.getReceptionistById(id));
	}

	@PostMapping("/receptionists")
	public ResponseEntity<ReceptionistResponse> createReceptionist(
			@Valid @RequestBody ReceptionistCreateRequest request
	) {
		return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createReceptionist(request));
	}

	@PutMapping("/receptionists/{id}")
	public ResponseEntity<ReceptionistResponse> updateReceptionist(
			@PathVariable Long id,
			@Valid @RequestBody ReceptionistUpdateRequest request
	) {
		return ResponseEntity.ok(adminService.updateReceptionist(id, request));
	}

	@PatchMapping("/receptionists/{id}/status")
	public ResponseEntity<ReceptionistResponse> updateReceptionistStatus(
			@PathVariable Long id,
			@Valid @RequestBody UserStatusUpdateRequest request
	) {
		return ResponseEntity.ok(adminService.updateReceptionistStatus(id, request.status()));
	}

	// ---- Appointments (read-only oversight) ----
	@GetMapping("/appointments")
	public ResponseEntity<PagedResponse<AppointmentResponse>> getAppointments(
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
			@RequestParam(required = false) AppointmentStatus status,
			@RequestParam(required = false) Long departmentId,
			@RequestParam(required = false) Long doctorId,
			@RequestParam(required = false) BookingSource bookingSource,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size
	) {
		return ResponseEntity.ok(adminService.getAppointments(
				date, status, departmentId, doctorId, bookingSource, page, size
		));
	}

	@GetMapping("/appointments/{id}")
	public ResponseEntity<AppointmentResponse> getAppointmentById(@PathVariable Long id) {
		return ResponseEntity.ok(adminService.getAppointmentById(id));
	}

	// ---- Queue Monitor ----
	@GetMapping("/queues")
	public ResponseEntity<AdminQueueSummaryResponse> getQueueMonitor(
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
	) {
		return ResponseEntity.ok(adminService.getQueueMonitor(date));
	}

	@GetMapping("/queues/{doctorId}")
	public ResponseEntity<AdminQueueSummaryResponse.DoctorQueueView> getDoctorQueueMonitor(
			@PathVariable Long doctorId,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
	) {
		return ResponseEntity.ok(adminService.getDoctorQueueMonitor(doctorId, date));
	}

	// ---- Analytics ----
	@GetMapping("/analytics/overview")
	public ResponseEntity<AnalyticsDtos.OverviewMetrics> getOverviewAnalytics() {
		return ResponseEntity.ok(analyticsService.getOverview());
	}

	@GetMapping("/analytics/appointments")
	public ResponseEntity<AnalyticsDtos.AppointmentsAnalytics> getAppointmentsAnalytics(
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
	) {
		return ResponseEntity.ok(analyticsService.getAppointmentsAnalytics(startDate, endDate));
	}

	@GetMapping("/analytics/departments")
	public ResponseEntity<List<AnalyticsDtos.DepartmentMetric>> getDepartmentAnalytics(
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
	) {
		return ResponseEntity.ok(analyticsService.getDepartmentAnalytics(startDate, endDate));
	}

	@GetMapping("/analytics/doctors")
	public ResponseEntity<List<AnalyticsDtos.DoctorMetric>> getDoctorAnalytics(
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
	) {
		return ResponseEntity.ok(analyticsService.getDoctorAnalytics(startDate, endDate));
	}

	// ---- Audit Logs ----
	@GetMapping("/audit-logs")
	public ResponseEntity<PagedResponse<AuditLogResponse>> getAuditLogs(
			@RequestParam(required = false) AuditCategory category,
			@RequestParam(required = false) String actor,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size
	) {
		return ResponseEntity.ok(adminService.getAuditLogs(category, actor, fromDate, toDate, page, size));
	}

	// ---- System Settings ----
	@GetMapping("/settings")
	public ResponseEntity<SystemSettingsResponse> getSettings() {
		return ResponseEntity.ok(adminService.getSettings());
	}

	@PutMapping("/settings")
	public ResponseEntity<SystemSettingsResponse> updateSettings(
			Authentication authentication,
			@Valid @RequestBody SystemSettingsRequest request
	) {
		return ResponseEntity.ok(adminService.updateSettings(authentication.getName(), request));
	}
}
