package com.mediqueue.mediqueue;

import com.mediqueue.mediqueue.entity.Notification;
import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.NotificationType;
import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.repository.AppointmentRepository;
import com.mediqueue.mediqueue.repository.NotificationRepository;
import com.mediqueue.mediqueue.repository.PatientRepository;
import com.mediqueue.mediqueue.repository.UserRepository;
import com.mediqueue.mediqueue.security.Role;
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

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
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
class AdminManagementIntegrationTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private PatientRepository patientRepository;

	@Autowired
	private AppointmentRepository appointmentRepository;

	@Autowired
	private NotificationRepository notificationRepository;

	@Autowired
	private PasswordEncoder passwordEncoder;

	private LocalDate nextWeekday(int minDaysAhead) {
		LocalDate d = LocalDate.now().plusDays(minDaysAhead);
		while (d.getDayOfWeek() == DayOfWeek.SATURDAY || d.getDayOfWeek() == DayOfWeek.SUNDAY) {
			d = d.plusDays(1);
		}
		return d;
	}

	private String obtainToken(String email, String password) throws Exception {
		String body = """
				{"email":"%s","password":"%s"}
				""".formatted(email, password);
		MvcResult result = mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isOk())
				.andReturn();
		return objectMapper.readTree(result.getResponse().getContentAsString())
				.get("accessToken").asString();
	}

	@Test
	void userManagement_searchFilterPagination_noPasswordLeak_andSelfDeactivationBlocked() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");
		String patientToken = obtainToken("patient@demo.mediqueue.local", "Password123");

		// Non-admin blocked -> 403
		mockMvc.perform(get("/api/admin/users")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isForbidden());

		// Paginated search
		MvcResult listRes = mockMvc.perform(get("/api/admin/users")
						.param("role", "DOCTOR")
						.param("search", "Maya")
						.param("page", "0")
						.param("size", "10")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(1))
				.andExpect(jsonPath("$.content[0].fullName").value("Dr. Maya Sharma"))
				.andExpect(jsonPath("$.content[0].password").doesNotExist())
				.andReturn();

		assertThat(listRes.getResponse().getContentAsString()).doesNotContain("$2a$");

		// Admin cannot deactivate own account (id=1) -> 400
		mockMvc.perform(patch("/api/admin/users/1/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status":"INACTIVE"}
								"""))
				.andExpect(status().isBadRequest());

		// Admin cannot strip own ADMIN role -> 400
		mockMvc.perform(patch("/api/admin/users/1/role")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"role":"PATIENT"}
								"""))
				.andExpect(status().isBadRequest());

		// Valid status change + duplicate status conflict
		mockMvc.perform(patch("/api/admin/users/12/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status":"INACTIVE"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("INACTIVE"));

		mockMvc.perform(patch("/api/admin/users/12/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status":"INACTIVE"}
								"""))
				.andExpect(status().isConflict());

		// Newly registered user appears FIRST on page 0 (sorted by createdAt DESC, id DESC)
		String freshEmail = "newest.user." + UUID.randomUUID().toString().substring(0, 8) + "@demo.mediqueue.local";
		mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"fullName":"Newest Test Patient","email":"%s","phone":"9876543288","password":"Password123"}
								""".formatted(freshEmail)))
				.andExpect(status().isCreated());

		mockMvc.perform(get("/api/admin/users")
						.param("page", "0")
						.param("size", "15")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].email").value(freshEmail))
				.andExpect(jsonPath("$.content[0].fullName").value("Newest Test Patient"));
	}

	@Test
	void receptionistManagement_crud_bcrypt_duplicateEmail_andStatusToggle() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");

		String createPayload = """
				{
					"fullName": "Neha Kapoor Desk",
					"email": "neha.desk@demo.mediqueue.local",
					"phone": "9876500101",
					"password": "Password123",
					"departmentId": 2,
					"deskLocation": "1st Floor · Desk C",
					"shiftLabel": "Morning"
				}
				""";

		MvcResult created = mockMvc.perform(post("/api/admin/receptionists")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(createPayload))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.fullName").value("Neha Kapoor Desk"))
				.andExpect(jsonPath("$.departmentName").value("General Medicine"))
				.andExpect(jsonPath("$.status").value("ACTIVE"))
				.andExpect(jsonPath("$.password").doesNotExist())
				.andReturn();

		long recId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

		// Invalid mobile number -> 400
		mockMvc.perform(post("/api/admin/receptionists")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(createPayload.replace("9876500101", "1234567890")))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.fieldErrors.phone").isNotEmpty());

		// Duplicate email -> 409
		mockMvc.perform(post("/api/admin/receptionists")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(createPayload))
				.andExpect(status().isConflict());

		// Verify BCrypt hash and RECEPTIONIST role
		User savedUser = userRepository.findByEmailIgnoreCase("neha.desk@demo.mediqueue.local").orElseThrow();
		assertThat(savedUser.getRole()).isEqualTo(Role.RECEPTIONIST);
		assertThat(savedUser.getPassword()).startsWith("$2");
		assertThat(passwordEncoder.matches("Password123", savedUser.getPassword())).isTrue();

		// Update receptionist
		mockMvc.perform(put("/api/admin/receptionists/" + recId)
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"fullName": "Neha Kapoor Lead",
									"phone": "9876500102",
									"departmentId": 1,
									"deskLocation": "Main Lobby · Lead Desk",
									"shiftLabel": "Afternoon"
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.fullName").value("Neha Kapoor Lead"))
				.andExpect(jsonPath("$.departmentName").value("Cardiology"));

		// Deactivate receptionist
		mockMvc.perform(patch("/api/admin/receptionists/" + recId + "/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status":"INACTIVE"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("INACTIVE"));

		assertThat(userRepository.findById(savedUser.getId()).orElseThrow().getStatus())
				.isEqualTo(UserStatus.INACTIVE);
	}

	@Test
	void adminAppointmentsQueuesAndAnalytics_workAndHandleEmptyRanges() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");
		String receptionToken = obtainToken("reception@demo.mediqueue.local", "Password123");
		String patientToken = obtainToken("patient@demo.mediqueue.local", "Password123");

		// Capture baseline counts so this test stays independent of accumulated demo/manual data
		long baselinePatients = patientRepository.count();
		long baselineDoctors = userRepository.countByRole(Role.DOCTOR);
		long baselineReceptionists = userRepository.countByRole(Role.RECEPTIONIST);
		long baselineAppointments = appointmentRepository.count();
		long baselineCompleted = appointmentRepository.countByStatus(com.mediqueue.mediqueue.enums.AppointmentStatus.COMPLETED);

		// Create isolated test fixtures on a dedicated future weekday (rolled back by @Transactional)
		LocalDate testDate = nextWeekday(70);
		String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);

		MvcResult bookedRes = mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"doctorId": 1,
									"departmentId": 1,
									"appointmentDate": "%s",
									"appointmentTime": "09:30:00",
									"visitType": "Follow-up Visit",
									"reason": "IT admin analytics fixture %s"
								}
								""".formatted(testDate, uniqueSuffix)))
				.andExpect(status().isCreated())
				.andReturn();
		long bookedAptId = objectMapper.readTree(bookedRes.getResponse().getContentAsString()).get("id").asLong();

		// Check in the scheduled appointment -> waitingCount = 1
		mockMvc.perform(patch("/api/receptionist/appointments/" + bookedAptId + "/check-in")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + receptionToken))
				.andExpect(status().isOk());

		// Register one walk-in on the same isolated date -> waitingCount = 2
		mockMvc.perform(post("/api/receptionist/walk-ins")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + receptionToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"fullName": "IT Analytics Walkin %s",
									"phone": "987650%04d",
									"age": 29,
									"gender": "OTHER",
									"doctorId": 1,
									"departmentId": 1,
									"appointmentDate": "%s",
									"reason": "IT walk-in analytics fixture"
								}
								""".formatted(uniqueSuffix, Math.abs(uniqueSuffix.hashCode() % 10000), testDate)))
				.andExpect(status().isCreated());

		// Filter appointments by isolated date + department + bookingSource
		mockMvc.perform(get("/api/admin/appointments")
						.param("date", testDate.toString())
						.param("departmentId", "1")
						.param("bookingSource", "PATIENT_PORTAL")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(1));

		mockMvc.perform(get("/api/admin/appointments")
						.param("date", testDate.toString())
						.param("departmentId", "1")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(2));

		// Queue monitor scoped to isolated date
		mockMvc.perform(get("/api/admin/queues")
						.param("date", testDate.toString())
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.departments.length()").value(6))
				.andExpect(jsonPath("$.doctors.length()").value(6));

		mockMvc.perform(get("/api/admin/queues/1")
						.param("date", testDate.toString())
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.doctorName").value("Dr. Maya Sharma"))
				.andExpect(jsonPath("$.totalAppointments").value(2))
				.andExpect(jsonPath("$.waitingCount").value(2));

		// Analytics overview checks exact deltas over baseline
		mockMvc.perform(get("/api/admin/analytics/overview")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalRegisteredPatients").value(baselinePatients + 1))
				.andExpect(jsonPath("$.totalDoctors").value(baselineDoctors))
				.andExpect(jsonPath("$.totalReceptionists").value(baselineReceptionists))
				.andExpect(jsonPath("$.totalAppointments").value(baselineAppointments + 2))
				.andExpect(jsonPath("$.completedAppointments").value(baselineCompleted));

		// Analytics for the isolated date range
		mockMvc.perform(get("/api/admin/analytics/appointments")
						.param("startDate", testDate.toString())
						.param("endDate", testDate.toString())
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalAppointments").value(2))
				.andExpect(jsonPath("$.completedAppointments").value(0));

		// Empty date range -> no division-by-zero error
		LocalDate farPastStart = LocalDate.of(2020, 1, 1);
		LocalDate farPastEnd = LocalDate.of(2020, 1, 7);
		mockMvc.perform(get("/api/admin/analytics/appointments")
						.param("startDate", farPastStart.toString())
						.param("endDate", farPastEnd.toString())
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalAppointments").value(0))
				.andExpect(jsonPath("$.completionRatePercent").value(0.0))
				.andExpect(jsonPath("$.cancellationRatePercent").value(0.0));

		mockMvc.perform(get("/api/admin/analytics/departments")
						.param("startDate", testDate.toString())
						.param("endDate", testDate.toString())
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(6));

		mockMvc.perform(get("/api/admin/analytics/doctors")
						.param("startDate", testDate.toString())
						.param("endDate", testDate.toString())
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(6));
	}

	@Test
	void notifications_ownershipAndReadAllIsolation() throws Exception {
		// Register two brand-new isolated users inside this rolled-back transaction
		String suffix = UUID.randomUUID().toString().substring(0, 8);
		String emailA = "it.notif.a." + suffix + "@demo.mediqueue.local";
		String emailB = "it.notif.b." + suffix + "@demo.mediqueue.local";

		MvcResult regA = mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"fullName":"Notif User A","email":"%s","phone":"9876500201","password":"Password123"}
								""".formatted(emailA)))
				.andExpect(status().isCreated())
				.andReturn();
		String tokenA = objectMapper.readTree(regA.getResponse().getContentAsString()).get("accessToken").asString();
		long userAId = objectMapper.readTree(regA.getResponse().getContentAsString()).get("user").get("id").asLong();

		MvcResult regB = mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"fullName":"Notif User B","email":"%s","phone":"9876500202","password":"Password123"}
								""".formatted(emailB)))
				.andExpect(status().isCreated())
				.andReturn();
		String tokenB = objectMapper.readTree(regB.getResponse().getContentAsString()).get("accessToken").asString();
		long userBId = objectMapper.readTree(regB.getResponse().getContentAsString()).get("user").get("id").asLong();

		User userA = userRepository.findById(userAId).orElseThrow();
		User userB = userRepository.findById(userBId).orElseThrow();

		Notification notifA = new Notification();
		notifA.setUser(userA);
		notifA.setType(NotificationType.SYSTEM);
		notifA.setTitle("Isolated Alert A");
		notifA.setMessage("Belongs strictly to User A");
		notifA.setRead(false);
		notifA = notificationRepository.save(notifA);

		Notification notifB = new Notification();
		notifB.setUser(userB);
		notifB.setType(NotificationType.SYSTEM);
		notifB.setTitle("Isolated Alert B");
		notifB.setMessage("Belongs strictly to User B");
		notifB.setRead(false);
		notificationRepository.save(notifB);

		// User A sees ONLY their own notification
		mockMvc.perform(get("/api/notifications")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content.length()").value(1))
				.andExpect(jsonPath("$.content[0].title").value("Isolated Alert A"));

		mockMvc.perform(get("/api/notifications/unread-count")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.unreadCount").value(1));

		// User B CANNOT mark User A's notification as read -> 403
		mockMvc.perform(patch("/api/notifications/" + notifA.getId() + "/read")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
				.andExpect(status().isForbidden());

		// User A marks all own as read -> User B's notification remains unread
		mockMvc.perform(patch("/api/notifications/read-all")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.updatedCount").value(1));

		assertThat(notificationRepository.countByUserIdAndReadFalse(userAId)).isEqualTo(0L);
		assertThat(notificationRepository.countByUserIdAndReadFalse(userBId)).isEqualTo(1L);
	}

	@Test
	void auditLogsAndSystemSettings_persistValidateAndEnforceAdminOnly() throws Exception {
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");
		String doctorToken = obtainToken("doctor@demo.mediqueue.local", "Password123");

		// Non-admin cannot read audit logs -> 403
		mockMvc.perform(get("/api/admin/audit-logs")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorToken))
				.andExpect(status().isForbidden());

		// Invalid settings (closingTime <= openingTime) -> 400
		mockMvc.perform(put("/api/admin/settings")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"hospitalName": "MediQueue Bad Hours",
									"contactEmail": "admin@demo.mediqueue.local",
									"contactPhone": "+1 555 800 2400",
									"address": "123 Demo St",
									"workingDays": "MON,TUE,WED",
									"openingTime": "18:00:00",
									"closingTime": "08:00:00",
									"defaultConsultationMinutes": 10,
									"maxWaitAlertMinutes": 30,
									"autoAssignTokens": true,
									"enableEmailAlerts": true,
									"enableSmsAlerts": false
								}
								"""))
				.andExpect(status().isBadRequest());

		// Valid settings update -> 200 and recorded in audit logs
		mockMvc.perform(put("/api/admin/settings")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"hospitalName": "MediQueue Central Hospital",
									"contactEmail": "ops@demo.mediqueue.local",
									"contactPhone": "+1 555 800 2499",
									"address": "420 Wellness Avenue",
									"workingDays": "MON,TUE,WED,THU,FRI,SAT",
									"openingTime": "08:00:00",
									"closingTime": "19:00:00",
									"defaultConsultationMinutes": 12,
									"maxWaitAlertMinutes": 25,
									"autoAssignTokens": true,
									"enableEmailAlerts": true,
									"enableSmsAlerts": true
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.hospitalName").value("MediQueue Central Hospital"))
				.andExpect(jsonPath("$.defaultConsultationMinutes").value(12));

		mockMvc.perform(get("/api/admin/settings")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.hospitalName").value("MediQueue Central Hospital"));

		// Verify audit log filter surfaces newest SETTINGS update regardless of earlier records
		MvcResult auditRes = mockMvc.perform(get("/api/admin/audit-logs")
						.param("category", "SETTINGS")
						.param("actor", "Demo Admin")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].action").value("System Settings Updated"))
				.andReturn();

		JsonNode auditJson = objectMapper.readTree(auditRes.getResponse().getContentAsString());
		assertThat(auditJson.get("content").get(0).get("description").asString())
				.contains("MediQueue Central Hospital");
	}
}
