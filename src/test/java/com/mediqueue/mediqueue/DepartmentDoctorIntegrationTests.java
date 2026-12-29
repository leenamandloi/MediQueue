package com.mediqueue.mediqueue;

import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.AuditCategory;
import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.repository.AppointmentRepository;
import com.mediqueue.mediqueue.repository.AuditLogRepository;
import com.mediqueue.mediqueue.repository.DoctorAvailabilityRepository;
import com.mediqueue.mediqueue.repository.UserRepository;
import com.mediqueue.mediqueue.security.Role;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("local")
@Transactional
class DepartmentDoctorIntegrationTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private AppointmentRepository appointmentRepository;

	@Autowired
	private AuditLogRepository auditLogRepository;

	@Autowired
	private DoctorAvailabilityRepository doctorAvailabilityRepository;

	@Autowired
	private PasswordEncoder passwordEncoder;

	private String obtainToken(String email, String password) throws Exception {
		String body = """
				{"email":"%s","password":"%s"}
				""".formatted(email, password);
		MvcResult result = mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isOk())
				.andReturn();
		JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
		return json.get("accessToken").asString();
	}

	@Test
	void listDepartments_isPublicAndReturnsSeededSix() throws Exception {
		mockMvc.perform(get("/api/departments"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(6))
				.andExpect(jsonPath("$[0].code").isNotEmpty());
	}

	@Test
	void viewDepartmentDetails_returnsCardiologyWithDoctorCount() throws Exception {
		mockMvc.perform(get("/api/departments/1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("Cardiology"))
				.andExpect(jsonPath("$.code").value("A"))
				.andExpect(jsonPath("$.doctorCount").value(1));
	}

	@Test
	void createUpdateAndDeactivateDepartment_asAdmin_succeeds() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");

		String createPayload = """
				{
					"name": "Neurology",
					"code": "n",
					"description": "Brain and nerve care",
					"floor": "4th Floor · Wing A",
					"dailyCapacity": 14
				}
				""";

		MvcResult created = mockMvc.perform(post("/api/admin/departments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(createPayload))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.name").value("Neurology"))
				.andExpect(jsonPath("$.code").value("N"))
				.andExpect(jsonPath("$.active").value(true))
				.andReturn();

		long deptId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

		String updatePayload = """
				{
					"name": "Neurology Center",
					"code": "NEU",
					"description": "Updated neurology unit",
					"floor": "4th Floor · Wing B",
					"dailyCapacity": 18
				}
				""";

		mockMvc.perform(put("/api/admin/departments/" + deptId)
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(updatePayload))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("Neurology Center"))
				.andExpect(jsonPath("$.code").value("NEU"));

		mockMvc.perform(patch("/api/admin/departments/" + deptId + "/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"active": false}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.active").value(false));

		// Empty department can be deleted cleanly.
		mockMvc.perform(delete("/api/admin/departments/" + deptId)
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isNoContent());
	}

	@Test
	void createDepartment_asPatient_isRejected403() throws Exception {
		String patientToken = obtainToken("patient@demo.mediqueue.local", "Password123");

		mockMvc.perform(post("/api/admin/departments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"name": "Unauthorized Dept",
									"code": "U",
									"dailyCapacity": 10
								}
								"""))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.status").value(403));
	}

	@Test
	void duplicateDepartmentAndDeleteGuard_return409Conflict() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");

		mockMvc.perform(post("/api/admin/departments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"name": "Cardiology",
									"code": "C2",
									"dailyCapacity": 12
								}
								"""))
				.andExpect(status().isConflict());

		mockMvc.perform(post("/api/admin/departments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"name": "Unique Cardio",
									"code": "a",
									"dailyCapacity": 12
								}
								"""))
				.andExpect(status().isConflict());

		// Cardiology has assigned doctor + appointments -> delete must fail with 409.
		mockMvc.perform(delete("/api/admin/departments/1")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isConflict());
	}

	@Test
	void listDoctorsAndFilterByDepartment_isPublic() throws Exception {
		mockMvc.perform(get("/api/doctors"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(6));

		mockMvc.perform(get("/api/doctors/department/1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].fullName").value("Dr. Maya Sharma"))
				.andExpect(jsonPath("$[0].departmentName").value("Cardiology"))
				.andExpect(jsonPath("$[0].password").doesNotExist());
	}

	@Test
	void viewDoctorAvailability_returnsWeeklySchedule() throws Exception {
		mockMvc.perform(get("/api/doctors/1/availability"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.doctorName").value("Dr. Maya Sharma"))
				.andExpect(jsonPath("$.availabilityStatus").value("AVAILABLE"))
				.andExpect(jsonPath("$.weeklySchedule.length()").value(5));
	}

	@Test
	void createDoctorAsAdmin_hashesPassword_andBlocksUnauthorized() throws Exception {
		// Unauthenticated -> 401
		mockMvc.perform(post("/api/admin/doctors")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{}"))
				.andExpect(status().isUnauthorized());

		String patientToken = obtainToken("patient@demo.mediqueue.local", "Password123");
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");

		String doctorPayload = """
				{
					"fullName": "Dr. Kavita Rao",
					"email": "kavita.rao@demo.mediqueue.local",
					"phone": "9876500401",
					"password": "Password123",
					"departmentId": 1,
					"title": "Consultant Cardiologist",
					"specialization": "Cardiology",
					"roomNumber": "Room 208",
					"experienceYears": 7,
					"consultationFee": 50.00,
					"averageConsultationMinutes": 10
				}
				""";

		// Patient -> 403
		mockMvc.perform(post("/api/admin/doctors")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(doctorPayload))
				.andExpect(status().isForbidden());

		// Admin -> 201
		MvcResult created = mockMvc.perform(post("/api/admin/doctors")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(doctorPayload))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.fullName").value("Dr. Kavita Rao"))
				.andExpect(jsonPath("$.departmentCode").value("A"))
				.andExpect(jsonPath("$.accountStatus").value("ACTIVE"))
				.andExpect(jsonPath("$.password").doesNotExist())
				.andReturn();

		long docId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

		// Invalid mobile number on doctor create & update returns 400
		mockMvc.perform(post("/api/admin/doctors")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(doctorPayload.replace("9876500401", "98765432101")))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.fieldErrors.phone").isNotEmpty());

		// Duplicate email -> 409
		mockMvc.perform(post("/api/admin/doctors")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(doctorPayload))
				.andExpect(status().isConflict());

		// Verify BCrypt password hashing & DOCTOR role in DB
		User savedUser = userRepository.findByEmailIgnoreCase("kavita.rao@demo.mediqueue.local").orElseThrow();
		assertThat(savedUser.getRole()).isEqualTo(Role.DOCTOR);
		assertThat(savedUser.getPassword()).startsWith("$2");
		assertThat(savedUser.getPassword()).isNotEqualTo("Password123");
		assertThat(passwordEncoder.matches("Password123", savedUser.getPassword())).isTrue();

		// Deactivate doctor -> account status changes WITHOUT overwriting availability
		mockMvc.perform(patch("/api/admin/doctors/" + docId + "/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status": "INACTIVE"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accountStatus").value("INACTIVE"))
				.andExpect(jsonPath("$.availabilityStatus").value("AVAILABLE"))
				.andExpect(jsonPath("$.acceptingAppointments").value(true));

		User refreshed = userRepository.findById(savedUser.getId()).orElseThrow();
		assertThat(refreshed.getStatus()).isEqualTo(UserStatus.INACTIVE);

		// Admin GET /api/admin/doctors requires ADMIN role and still returns the inactive doctor
		mockMvc.perform(get("/api/admin/doctors")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isForbidden());

		MvcResult adminListResult = mockMvc.perform(get("/api/admin/doctors")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andReturn();
		JsonNode adminDoctors = objectMapper.readTree(adminListResult.getResponse().getContentAsString());
		boolean foundInactiveInAdmin = false;
		for (JsonNode d : adminDoctors) {
			if (d.get("id").asLong() == docId && "INACTIVE".equals(d.get("accountStatus").asString())) {
				foundInactiveInAdmin = true;
				break;
			}
		}
		assertThat(foundInactiveInAdmin).isTrue();

		// Hidden on public GET /api/doctors/{id}, GET /api/doctors, and GET /api/doctors/department/1
		mockMvc.perform(get("/api/doctors/" + docId))
				.andExpect(status().isNotFound());

		MvcResult publicListResult = mockMvc.perform(get("/api/doctors"))
				.andExpect(status().isOk())
				.andReturn();
		for (JsonNode d : objectMapper.readTree(publicListResult.getResponse().getContentAsString())) {
			assertThat(d.get("id").asLong()).isNotEqualTo(docId);
		}

		mockMvc.perform(get("/api/doctors/department/1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1));

		// Login rejected for inactive doctor
		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"email":"kavita.rao@demo.mediqueue.local","password":"Password123"}
								"""))
				.andExpect(status().isForbidden());

		// New patient bookings rejected for inactive doctor
		String bookingBody = """
				{
					"doctorId": %d,
					"departmentId": 1,
					"appointmentDate": "%s",
					"appointmentTime": "10:00",
					"visitType": "New Consultation",
					"reason": "Inactive doctor guard test"
				}
				""".formatted(docId, LocalDate.now().plusDays(1));
		mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(bookingBody))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Selected doctor account is inactive."));

		// Reactivate -> login works again and availability remains intact
		mockMvc.perform(patch("/api/admin/doctors/" + docId + "/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status": "ACTIVE"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accountStatus").value("ACTIVE"))
				.andExpect(jsonPath("$.availabilityStatus").value("AVAILABLE"))
				.andExpect(jsonPath("$.acceptingAppointments").value(true));

		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"email":"kavita.rao@demo.mediqueue.local","password":"Password123"}
								"""))
				.andExpect(status().isOk());
	}

	@Test
	void deactivateAndReactivate_preservesWeeklySchedulesAndAvailability() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");

		int schedulesBefore = doctorAvailabilityRepository.findByDoctorId(1L).size();
		assertThat(schedulesBefore).isEqualTo(5);

		mockMvc.perform(patch("/api/admin/doctors/1/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status": "INACTIVE"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accountStatus").value("INACTIVE"))
				.andExpect(jsonPath("$.availabilityStatus").value("AVAILABLE"))
				.andExpect(jsonPath("$.acceptingAppointments").value(true));

		assertThat(doctorAvailabilityRepository.findByDoctorId(1L).size()).isEqualTo(schedulesBefore);

		// Dr. Rohan Mehta (6) keeps UNAVAILABLE & acceptingAppointments=false across status changes
		mockMvc.perform(patch("/api/admin/doctors/6/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status": "INACTIVE"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accountStatus").value("INACTIVE"))
				.andExpect(jsonPath("$.availabilityStatus").value("UNAVAILABLE"))
				.andExpect(jsonPath("$.acceptingAppointments").value(false));

		mockMvc.perform(patch("/api/admin/doctors/6/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status": "ACTIVE"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accountStatus").value("ACTIVE"))
				.andExpect(jsonPath("$.availabilityStatus").value("UNAVAILABLE"))
				.andExpect(jsonPath("$.acceptingAppointments").value(false));
	}

	@Test
	void adminUpdateDoctor_persistsFieldsAndValidStatuses_andRejectsInvalidEnum() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");

		// Edit with valid AVAILABLE status and updated fields
		String updateAvailable = """
				{
					"fullName": "Dr. Maya Sharma",
					"phone": "9876500402",
					"departmentId": 1,
					"title": "Senior Cardiologist",
					"specialization": "Interventional Cardiology",
					"roomNumber": "Room 201",
					"experienceYears": 15,
					"consultationFee": 75.50,
					"averageConsultationMinutes": 15,
					"availabilityStatus": "AVAILABLE",
					"acceptingAppointments": false,
					"bio": "Updated bio for integration test."
				}
				""";

		mockMvc.perform(put("/api/admin/doctors/1")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(updateAvailable))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.availabilityStatus").value("AVAILABLE"))
				.andExpect(jsonPath("$.experienceYears").value(15))
				.andExpect(jsonPath("$.consultationFee").value(75.5))
				.andExpect(jsonPath("$.averageConsultationMinutes").value(15))
				.andExpect(jsonPath("$.acceptingAppointments").value(false))
				.andExpect(jsonPath("$.bio").value("Updated bio for integration test."));

		// Verify persisted via GET /api/admin/doctors
		MvcResult adminList = mockMvc.perform(get("/api/admin/doctors")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andReturn();
		boolean verified = false;
		for (JsonNode d : objectMapper.readTree(adminList.getResponse().getContentAsString())) {
			if (d.get("id").asLong() == 1L) {
				assertThat(d.get("experienceYears").asInt()).isEqualTo(15);
				assertThat(d.get("consultationFee").decimalValue()).isEqualByComparingTo("75.50");
				assertThat(d.get("averageConsultationMinutes").asInt()).isEqualTo(15);
				assertThat(d.get("acceptingAppointments").asBoolean()).isFalse();
				assertThat(d.get("bio").asString()).isEqualTo("Updated bio for integration test.");
				verified = true;
			}
		}
		assertThat(verified).isTrue();

		// Edit with valid UNAVAILABLE status succeeds
		String updateUnavailable = updateAvailable
				.replace("\"AVAILABLE\"", "\"UNAVAILABLE\"")
				.replace("\"acceptingAppointments\": false", "\"acceptingAppointments\": true");
		mockMvc.perform(put("/api/admin/doctors/1")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(updateUnavailable))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.availabilityStatus").value("UNAVAILABLE"))
				.andExpect(jsonPath("$.acceptingAppointments").value(true));

		// Unsupported enum values BUSY / ON_BREAK return 400 with clear field & allowed values message
		String invalidBusy = updateAvailable.replace("\"AVAILABLE\"", "\"BUSY\"");
		mockMvc.perform(put("/api/admin/doctors/1")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(invalidBusy))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(
						"Invalid value 'BUSY' for 'availabilityStatus'. Allowed values: AVAILABLE, UNAVAILABLE."
				))
				.andExpect(jsonPath("$.fieldErrors.availabilityStatus").value("Allowed values: AVAILABLE, UNAVAILABLE."));

		String invalidBreak = updateAvailable.replace("\"AVAILABLE\"", "\"ON_BREAK\"");
		mockMvc.perform(put("/api/admin/doctors/1")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(invalidBreak))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(
						"Invalid value 'ON_BREAK' for 'availabilityStatus'. Allowed values: AVAILABLE, UNAVAILABLE."
				));
	}

	@Test
	void allSixDoctorsHaveWeeklySchedules_andRohanRemainsUnavailable() throws Exception {
		for (long doctorId = 1L; doctorId <= 6L; doctorId++) {
			mockMvc.perform(get("/api/doctors/" + doctorId + "/availability"))
					.andExpect(status().isOk())
					.andExpect(jsonPath("$.weeklySchedule.length()").value(5));
		}

		mockMvc.perform(get("/api/doctors/6/availability"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.doctorName").value("Dr. Rohan Mehta"))
				.andExpect(jsonPath("$.availabilityStatus").value("UNAVAILABLE"))
				.andExpect(jsonPath("$.acceptingAppointments").value(false));
	}

	@Test
	void deleteDepartment_emitsAuditLogOnSuccess_andNotOnConflict() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");

		long deleteLogsBefore = auditLogRepository.findByCategoryOrderByCreatedAtDesc(AuditCategory.DEPARTMENT).stream()
				.filter(l -> "Department Deleted".equals(l.getAction()))
				.count();

		// Failed delete on seeded department 1 -> 409 Conflict, NO new audit log
		mockMvc.perform(delete("/api/admin/departments/1")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isConflict());

		long deleteLogsAfterConflict = auditLogRepository.findByCategoryOrderByCreatedAtDesc(AuditCategory.DEPARTMENT).stream()
				.filter(l -> "Department Deleted".equals(l.getAction()))
				.count();
		assertThat(deleteLogsAfterConflict).isEqualTo(deleteLogsBefore);

		// Create disposable department and delete it -> emits "Department Deleted" audit log
		MvcResult created = mockMvc.perform(post("/api/admin/departments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"name":"Audit Test Wing","code":"ATW","floor":"5th Floor","dailyCapacity":10}
								"""))
				.andExpect(status().isCreated())
				.andReturn();
		long deptId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

		mockMvc.perform(delete("/api/admin/departments/" + deptId)
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isNoContent());

		boolean foundDeleteLog = auditLogRepository.findByCategoryOrderByCreatedAtDesc(AuditCategory.DEPARTMENT).stream()
				.anyMatch(l -> "Department Deleted".equals(l.getAction())
						&& String.valueOf(deptId).equals(l.getEntityId())
						&& l.getDescription().contains("Audit Test Wing"));
		assertThat(foundDeleteLog).isTrue();
	}

	@Test
	void malformedJsonAndInvalidPathId_return400Not500() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");

		mockMvc.perform(post("/api/admin/departments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{not-valid-json"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.message").isNotEmpty());

		mockMvc.perform(get("/api/departments/not-a-number"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.message").isNotEmpty());

		mockMvc.perform(get("/api/departments/999999"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.status").value(404));
	}

	@Test
	void adminDepartments_listActiveAndInactive_toggleStatus_blockBooking_andPreserveAppointments() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");
		String patientToken = obtainToken("patient@demo.mediqueue.local", "Password123");

		// Non-admin blocked from all three admin management GET endpoints
		mockMvc.perform(get("/api/admin/departments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isForbidden());
		mockMvc.perform(get("/api/admin/doctors")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isForbidden());
		mockMvc.perform(get("/api/admin/receptionists")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isForbidden());

		// Activate Cardiology (id=1) temporarily inside transaction to test both states deterministically
		mockMvc.perform(patch("/api/admin/departments/1/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"active": true}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.active").value(true));

		long appointmentsBefore = appointmentRepository.countByDepartmentId(1L);

		// Deactivate Cardiology (id=1) -> record remains in GET /api/admin/departments, hidden from GET /api/departments
		mockMvc.perform(patch("/api/admin/departments/1/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"active": false}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(1))
				.andExpect(jsonPath("$.active").value(false))
				.andExpect(jsonPath("$.name").value("Cardiology"));

		// Appointments remain intact
		assertThat(appointmentRepository.countByDepartmentId(1L)).isEqualTo(appointmentsBefore);

		// Present in ADMIN GET /api/admin/departments
		MvcResult adminDeptsRes = mockMvc.perform(get("/api/admin/departments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andReturn();
		boolean foundInactiveInAdmin = false;
		for (JsonNode dept : objectMapper.readTree(adminDeptsRes.getResponse().getContentAsString())) {
			if (dept.get("id").asLong() == 1L && !dept.get("active").asBoolean()) {
				foundInactiveInAdmin = true;
				break;
			}
		}
		assertThat(foundInactiveInAdmin).isTrue();

		// Excluded from public GET /api/departments
		MvcResult publicDeptsRes = mockMvc.perform(get("/api/departments"))
				.andExpect(status().isOk())
				.andReturn();
		for (JsonNode dept : objectMapper.readTree(publicDeptsRes.getResponse().getContentAsString())) {
			assertThat(dept.get("id").asLong()).isNotEqualTo(1L);
		}

		// New patient booking blocked for inactive department
		String bookingBody = """
				{
					"doctorId": 1,
					"departmentId": 1,
					"appointmentDate": "%s",
					"appointmentTime": "10:00",
					"visitType": "New Consultation",
					"reason": "Inactive department guard test"
				}
				""".formatted(LocalDate.now().plusDays(1));
		mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(bookingBody))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Selected department is currently inactive."));

		// Reactivate -> visible again on public GET /api/departments
		mockMvc.perform(patch("/api/admin/departments/1/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"active": true}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.active").value(true));

		MvcResult restoredPublicRes = mockMvc.perform(get("/api/departments"))
				.andExpect(status().isOk())
				.andReturn();
		boolean foundActiveInPublic = false;
		for (JsonNode dept : objectMapper.readTree(restoredPublicRes.getResponse().getContentAsString())) {
			if (dept.get("id").asLong() == 1L && dept.get("active").asBoolean()) {
				foundActiveInPublic = true;
				break;
			}
		}
		assertThat(foundActiveInPublic).isTrue();
	}

	@Test
	void createDoctorWithWeeklySchedule_editSchedule_bookedSlots_andRejectInvalidSchedules() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");
		String patientToken = obtainToken("patient@demo.mediqueue.local", "Password123");

		// Ensure department 1 is active within this rolled-back test transaction
		mockMvc.perform(patch("/api/admin/departments/1/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"active": true}
								"""))
				.andExpect(status().isOk());

		// Non-admin blocked from admin availability endpoints
		mockMvc.perform(get("/api/admin/doctors/1/availability")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isForbidden());

		// Snapshot Dr. Maya Sharma's existing schedule to confirm it remains untouched
		int mayaSchedulesBefore = doctorAvailabilityRepository.findByDoctorId(1L).size();

		// 1. Create a doctor with MON and WED enabled (FRI explicitly disabled -> not persisted)
		String createWithSchedule = """
				{
					"fullName": "Dr. Schedule Test",
					"email": "schedule.test@demo.mediqueue.local",
					"phone": "9876543299",
					"password": "Password123",
					"departmentId": 1,
					"title": "Radiologist",
					"specialization": "Radiology",
					"roomNumber": "Room 305",
					"experienceYears": 6,
					"consultationFee": 100.00,
					"averageConsultationMinutes": 20,
					"availabilityStatus": "AVAILABLE",
					"acceptingAppointments": true,
					"weeklySchedule": [
						{
							"dayOfWeek": "MON",
							"workingDay": true,
							"morningStart": "09:00",
							"morningEnd": "12:00",
							"afternoonStart": "13:30",
							"afternoonEnd": "16:30",
							"slotDurationMinutes": 20
						},
						{
							"dayOfWeek": "WED",
							"workingDay": true,
							"morningStart": "10:00",
							"morningEnd": "12:00",
							"afternoonStart": "14:00",
							"afternoonEnd": "17:00",
							"slotDurationMinutes": 20
						},
						{
							"dayOfWeek": "FRI",
							"workingDay": false,
							"morningStart": "09:00",
							"morningEnd": "12:00"
						}
					]
				}
				""";

		MvcResult created = mockMvc.perform(post("/api/admin/doctors")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(createWithSchedule))
				.andExpect(status().isCreated())
				.andReturn();
		long docId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

		// 2. Fetch availability (both admin and public) -> only MON and WED persisted (2 rows, NOT FRI)
		mockMvc.perform(get("/api/admin/doctors/" + docId + "/availability")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.weeklySchedule.length()").value(2))
				.andExpect(jsonPath("$.weeklySchedule[0].dayOfWeek").value("MON"))
				.andExpect(jsonPath("$.weeklySchedule[1].dayOfWeek").value("WED"));

		mockMvc.perform(get("/api/doctors/" + docId + "/availability"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.weeklySchedule.length()").value(2));

		// 3. Book on a future Wednesday -> 201 and excluded via GET /api/doctors/{id}/booked-slots
		LocalDate nextWed = LocalDate.now().plusDays(1);
		while (nextWed.getDayOfWeek() != java.time.DayOfWeek.WEDNESDAY) {
			nextWed = nextWed.plusDays(1);
		}
		mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"doctorId": %d,
									"departmentId": 1,
									"appointmentDate": "%s",
									"appointmentTime": "10:00",
									"visitType": "New Consultation",
									"reason": "Working day booking test"
								}
								""".formatted(docId, nextWed)))
				.andExpect(status().isCreated());

		mockMvc.perform(get("/api/doctors/" + docId + "/booked-slots")
						.param("date", nextWed.toString()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0]").value("10:00:00"));

		// 4. Booking on non-working day (Sunday) -> 400
		LocalDate nextSun = LocalDate.now().plusDays(1);
		while (nextSun.getDayOfWeek() != java.time.DayOfWeek.SUNDAY) {
			nextSun = nextSun.plusDays(1);
		}
		mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"doctorId": %d,
									"departmentId": 1,
									"appointmentDate": "%s",
									"appointmentTime": "10:00",
									"visitType": "New Consultation",
									"reason": "Non-working day guard test"
								}
								""".formatted(docId, nextSun)))
				.andExpect(status().isBadRequest());

		// 5. Reject invalid schedules (start >= end, overlap, partial bounds, no session, duplicate day)
		String[] invalidBodies = {
				"""
				{"weeklySchedule":[{"dayOfWeek":"MON","workingDay":true,"morningStart":"12:00","morningEnd":"09:00"}]}
				""",
				"""
				{"weeklySchedule":[{"dayOfWeek":"MON","workingDay":true,"morningStart":"09:00","morningEnd":"13:00","afternoonStart":"12:30","afternoonEnd":"16:00"}]}
				""",
				"""
				{"weeklySchedule":[{"dayOfWeek":"TUE","workingDay":true,"morningStart":"09:00"}]}
				""",
				"""
				{"weeklySchedule":[{"dayOfWeek":"WED","workingDay":true}]}
				""",
				"""
				{"weeklySchedule":[{"dayOfWeek":"MON","workingDay":true,"morningStart":"09:00","morningEnd":"12:00"},{"dayOfWeek":"MON","workingDay":true,"morningStart":"14:00","morningEnd":"16:00"}]}
				"""
		};
		for (String invalidBody : invalidBodies) {
			mockMvc.perform(put("/api/admin/doctors/" + docId + "/availability")
							.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
							.contentType(MediaType.APPLICATION_JSON)
							.content(invalidBody))
					.andExpect(status().isBadRequest());
		}

		// 6. Edit schedule to TUE + THU -> replaces MON + WED cleanly (2 rows)
		mockMvc.perform(put("/api/admin/doctors/" + docId + "/availability")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"weeklySchedule": [
										{"dayOfWeek":"TUE","workingDay":true,"morningStart":"09:00","morningEnd":"12:00","slotDurationMinutes":20},
										{"dayOfWeek":"THU","workingDay":true,"afternoonStart":"14:00","afternoonEnd":"17:00","slotDurationMinutes":20}
									]
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.weeklySchedule.length()").value(2))
				.andExpect(jsonPath("$.weeklySchedule[0].dayOfWeek").value("TUE"))
				.andExpect(jsonPath("$.weeklySchedule[1].dayOfWeek").value("THU"));

		// 7. Existing doctor (Maya Sharma, id=1) schedule remains completely untouched
		assertThat(doctorAvailabilityRepository.findByDoctorId(1L).size()).isEqualTo(mayaSchedulesBefore);
	}
}
