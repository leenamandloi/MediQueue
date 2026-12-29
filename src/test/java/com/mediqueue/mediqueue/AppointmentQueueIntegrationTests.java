package com.mediqueue.mediqueue;

import com.mediqueue.mediqueue.entity.Appointment;
import com.mediqueue.mediqueue.entity.ConsultationRecord;
import com.mediqueue.mediqueue.entity.DailyQueueCounter;
import com.mediqueue.mediqueue.entity.Patient;
import com.mediqueue.mediqueue.enums.AppointmentStatus;
import com.mediqueue.mediqueue.enums.BookingSource;
import com.mediqueue.mediqueue.repository.AppointmentRepository;
import com.mediqueue.mediqueue.repository.ConsultationRecordRepository;
import com.mediqueue.mediqueue.repository.DailyQueueCounterRepository;
import com.mediqueue.mediqueue.repository.PatientRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.DayOfWeek;
import java.time.LocalDate;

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
class AppointmentQueueIntegrationTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private AppointmentRepository appointmentRepository;

	@Autowired
	private ConsultationRecordRepository consultationRecordRepository;

	@Autowired
	private DailyQueueCounterRepository counterRepository;

	@Autowired
	private PatientRepository patientRepository;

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

	private LocalDate nextWeekday(int minDaysAhead) {
		LocalDate d = LocalDate.now().plusDays(minDaysAhead);
		while (d.getDayOfWeek() == DayOfWeek.SATURDAY || d.getDayOfWeek() == DayOfWeek.SUNDAY) {
			d = d.plusDays(1);
		}
		return d;
	}

	@Test
	void patientBooking_generatesSequentialTokens_andBlocksDuplicates() throws Exception {
		String patientToken = obtainToken("patient@demo.mediqueue.local", "Password123");
		String otherPatientToken = obtainToken("ananya.demo@mediqueue.local", "Password123");
		LocalDate targetDate = nextWeekday(2);

		String firstBooking = """
				{
					"doctorId": 1,
					"departmentId": 1,
					"appointmentDate": "%s",
					"appointmentTime": "09:30:00",
					"visitType": "Follow-up Visit",
					"reason": "Routine BP check"
				}
				""".formatted(targetDate);

		MvcResult firstResult = mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(firstBooking))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.tokenNumber").value(1))
				.andExpect(jsonPath("$.tokenDisplay").value("A-001"))
				.andExpect(jsonPath("$.status").value("SCHEDULED"))
				.andExpect(jsonPath("$.bookingSource").value("PATIENT_PORTAL"))
				.andReturn();

		long firstAptId = objectMapper.readTree(firstResult.getResponse().getContentAsString())
				.get("id").asLong();

		// Duplicate booking same doctor/date/time -> 409 Conflict
		mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(firstBooking))
				.andExpect(status().isConflict());

		// Second patient books next slot -> sequential token A-002
		String secondBooking = """
				{
					"doctorId": 1,
					"departmentId": 1,
					"appointmentDate": "%s",
					"appointmentTime": "10:00:00",
					"visitType": "New Consultation",
					"reason": "ECG review"
				}
				""".formatted(targetDate);

		mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + otherPatientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(secondBooking))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.tokenNumber").value(2))
				.andExpect(jsonPath("$.tokenDisplay").value("A-002"));

		// Verify patient CANNOT access another patient's appointment or queue
		mockMvc.perform(get("/api/patient/appointments/" + firstAptId)
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + otherPatientToken))
				.andExpect(status().isForbidden());

		mockMvc.perform(get("/api/patient/queue/" + firstAptId)
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + otherPatientToken))
				.andExpect(status().isForbidden());

		// Verify counter stayed cleanly at 2 despite duplicate conflict attempt
		DailyQueueCounter counter = counterRepository.findByDoctorIdAndQueueDate(1L, targetDate).orElseThrow();
		assertThat(counter.getLastToken()).isEqualTo(2);
	}

	@Test
	void bookingInvalidRules_pastDate_unavailableDoctor_deptMismatch_rejected() throws Exception {
		String patientToken = obtainToken("patient@demo.mediqueue.local", "Password123");
		LocalDate yesterday = LocalDate.now().minusDays(1);
		LocalDate futureDay = nextWeekday(3);

		// Past date -> 400
		mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"doctorId":1,"departmentId":1,"appointmentDate":"%s","appointmentTime":"09:30:00"}
								""".formatted(yesterday)))
				.andExpect(status().isBadRequest());

		// Doctor 6 (ENT) is UNAVAILABLE and not accepting appointments -> 400
		mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"doctorId":6,"departmentId":6,"appointmentDate":"%s","appointmentTime":"10:00:00"}
								""".formatted(futureDay)))
				.andExpect(status().isBadRequest());

		// Doctor/department mismatch -> 400
		mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"doctorId":1,"departmentId":2,"appointmentDate":"%s","appointmentTime":"10:00:00"}
								""".formatted(futureDay)))
				.andExpect(status().isBadRequest());

		// Verify counter was NOT incremented on rejected booking
		assertThat(counterRepository.findByDoctorIdAndQueueDate(1L, futureDay)).isEmpty();
	}

	@Test
	void patientCancellation_updatesStatusAndBlocksRepeatCancel() throws Exception {
		String patientToken = obtainToken("meera.demo@mediqueue.local", "Password123");

		// Seeded APT-1004 (id=4) belongs to Meera Nair (patient_id=4, SCHEDULED)
		mockMvc.perform(patch("/api/patient/appointments/4/cancel")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CANCELLED"));

		// Repeat cancel -> 400
		mockMvc.perform(patch("/api/patient/appointments/4/cancel")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isBadRequest());
	}

	@Test
	void walkInAndCheckInWorkflow_enforcesNoDuplicateCheckIn() throws Exception {
		String receptionToken = obtainToken("reception@demo.mediqueue.local", "Password123");
		String patientToken = obtainToken("patient@demo.mediqueue.local", "Password123");

		// Use an isolated future weekday so seeded/manual counters never affect expected tokens
		LocalDate targetDate = nextWeekday(50);
		int initialLastToken = counterRepository.findByDoctorIdAndQueueDate(1L, targetDate)
				.map(DailyQueueCounter::getLastToken)
				.orElse(0);

		// Create one SCHEDULED appointment on targetDate -> token = initialLastToken + 1
		String expectedScheduledToken = String.format("A-%03d", initialLastToken + 1);
		MvcResult scheduledRes = mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"doctorId": 1,
									"departmentId": 1,
									"appointmentDate": "%s",
									"appointmentTime": "10:30:00",
									"visitType": "Routine Checkup",
									"reason": "Isolated check-in fixture"
								}
								""".formatted(targetDate)))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.tokenDisplay").value(expectedScheduledToken))
				.andReturn();
		long scheduledAptId = objectMapper.readTree(scheduledRes.getResponse().getContentAsString())
				.get("id").asLong();

		// Register walk-in for Dr. Maya Sharma on targetDate -> token = initialLastToken + 2
		String expectedWalkInToken = String.format("A-%03d", initialLastToken + 2);
		MvcResult walkInResult = mockMvc.perform(post("/api/receptionist/walk-ins")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + receptionToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"fullName": "Walk In Guest",
									"phone": "9876500301",
									"age": 38,
									"gender": "FEMALE",
									"doctorId": 1,
									"departmentId": 1,
									"appointmentDate": "%s",
									"reason": "Sudden mild chest tightness"
								}
								""".formatted(targetDate)))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.tokenDisplay").value(expectedWalkInToken))
				.andExpect(jsonPath("$.bookingSource").value("WALK_IN"))
				.andExpect(jsonPath("$.status").value("WAITING"))
				.andReturn();

		JsonNode json = objectMapper.readTree(walkInResult.getResponse().getContentAsString());
		long walkInPatientId = json.get("patientId").asLong();
		Patient walkInPatient = patientRepository.findById(walkInPatientId).orElseThrow();
		assertThat(walkInPatient.getUser()).isNull(); // No portal account required

		// Check in the isolated SCHEDULED appointment
		mockMvc.perform(patch("/api/receptionist/appointments/" + scheduledAptId + "/check-in")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + receptionToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CHECKED_IN"))
				.andExpect(jsonPath("$.checkedInAt").isNotEmpty());

		// Repeated check-in -> 409 Conflict and counter must NOT increment
		mockMvc.perform(patch("/api/receptionist/appointments/" + scheduledAptId + "/check-in")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + receptionToken))
				.andExpect(status().isConflict());

		DailyQueueCounter afterCounter = counterRepository.findByDoctorIdAndQueueDate(1L, targetDate).orElseThrow();
		assertThat(afterCounter.getLastToken()).isEqualTo(initialLastToken + 2);

		// Receptionist queues summary returns active departments for targetDate
		mockMvc.perform(get("/api/receptionist/queues")
						.param("date", targetDate.toString())
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + receptionToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(6));

		Appointment savedApt = appointmentRepository.findById(json.get("id").asLong()).orElseThrow();
		assertThat(savedApt.getBookingSource()).isEqualTo(BookingSource.WALK_IN);
	}

	@Test
	void doctorQueueLifecycle_callNext_start_complete_noShow_andOwnershipGuards() throws Exception {
		String doctorMayaToken = obtainToken("doctor@demo.mediqueue.local", "Password123");
		String doctorArjunToken = obtainToken("arjun.demo@mediqueue.local", "Password123");
		String patientAaravToken = obtainToken("patient@demo.mediqueue.local", "Password123");

		String patientAnanyaToken = obtainToken("ananya.demo@mediqueue.local", "Password123");
		String patientMeeraToken = obtainToken("meera.demo@mediqueue.local", "Password123");
		String receptionToken = obtainToken("reception@demo.mediqueue.local", "Password123");

		// Isolated future weekday so tests do not depend on CURDATE() or V2 seed IDs
		LocalDate targetDate = nextWeekday(60);

		MvcResult r1 = mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientAnanyaToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"doctorId":1,"departmentId":1,"appointmentDate":"%s","appointmentTime":"09:30:00","visitType":"New Consultation","reason":"Palpitations after brisk walking"}
								""".formatted(targetDate)))
				.andExpect(status().isCreated())
				.andReturn();
		JsonNode j1 = objectMapper.readTree(r1.getResponse().getContentAsString());
		long apt1Id = j1.get("id").asLong();
		String apt1Token = j1.get("tokenDisplay").asString();

		MvcResult r2 = mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientAaravToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"doctorId":1,"departmentId":1,"appointmentDate":"%s","appointmentTime":"10:00:00","visitType":"Follow-up Visit","reason":"BP check"}
								""".formatted(targetDate)))
				.andExpect(status().isCreated())
				.andReturn();
		JsonNode j2 = objectMapper.readTree(r2.getResponse().getContentAsString());
		long apt2Id = j2.get("id").asLong();
		String apt2Token = j2.get("tokenDisplay").asString();

		mockMvc.perform(post("/api/patient/appointments")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientMeeraToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"doctorId":1,"departmentId":1,"appointmentDate":"%s","appointmentTime":"10:30:00","visitType":"Routine Checkup","reason":"Annual check"}
								""".formatted(targetDate)))
				.andExpect(status().isCreated());

		mockMvc.perform(patch("/api/receptionist/appointments/" + apt1Id + "/check-in")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + receptionToken))
				.andExpect(status().isOk());
		mockMvc.perform(patch("/api/receptionist/appointments/" + apt2Id + "/check-in")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + receptionToken))
				.andExpect(status().isOk());

		// Dr. Maya views her own queue on targetDate (3 appointments)
		mockMvc.perform(get("/api/doctor/queue")
						.param("date", targetDate.toString())
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorMayaToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(3));

		mockMvc.perform(get("/api/doctor/queue/summary")
						.param("date", targetDate.toString())
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorMayaToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.waitingCount").value(2))
				.andExpect(jsonPath("$.completedCount").value(0))
				.andExpect(jsonPath("$.nextEligibleToken").value(apt1Token))
				.andExpect(jsonPath("$.estimatedNextWaitMinutes").value(16));

		// Aarav (apt2) sees 1 patient ahead (apt1) -> 1 * 8 min = 8 min estimate
		mockMvc.perform(get("/api/patient/queue/" + apt2Id)
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientAaravToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.tokenDisplay").value(apt2Token))
				.andExpect(jsonPath("$.peopleAhead").value(1))
				.andExpect(jsonPath("$.estimatedWaitMinutes").value(8));

		// Cross-doctor access blocked (Arjun cannot call Maya's appointment)
		mockMvc.perform(post("/api/doctor/queue/" + apt1Id + "/call-next")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorArjunToken))
				.andExpect(status().isForbidden());

		// Out-of-order call blocked (cannot call apt2 while apt1 is ahead)
		mockMvc.perform(post("/api/doctor/queue/" + apt2Id + "/call-next")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorMayaToken))
				.andExpect(status().isConflict());

		// Cannot start consultation before calling -> 400
		mockMvc.perform(post("/api/doctor/queue/" + apt1Id + "/start")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorMayaToken))
				.andExpect(status().isBadRequest());

		// Call Next eligible (apt1) -> CALLED
		mockMvc.perform(post("/api/doctor/queue/" + apt1Id + "/call-next")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorMayaToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CALLED"))
				.andExpect(jsonPath("$.tokenDisplay").value(apt1Token));

		// Double-call blocked while apt1 is CALLED -> 409
		mockMvc.perform(post("/api/doctor/queue/" + apt2Id + "/call-next")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorMayaToken))
				.andExpect(status().isConflict());

		// Start Consultation -> IN_CONSULTATION & initializes ConsultationRecord
		mockMvc.perform(post("/api/doctor/queue/" + apt1Id + "/start")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorMayaToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("IN_CONSULTATION"))
				.andExpect(jsonPath("$.consultationRecordId").isNumber());

		// Complete Consultation with notes -> COMPLETED & ConsultationRecord finalized
		mockMvc.perform(post("/api/doctor/queue/" + apt1Id + "/complete")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorMayaToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"chiefComplaint": "Palpitations after brisk walking",
									"observations": "Regular rhythm on demo ECG",
									"diagnosis": "Mild exertional sinus tachycardia (demo)",
									"prescriptionNotes": "Hydration and follow-up advised",
									"followUpRecommendation": "Review in 3 weeks"
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("COMPLETED"));

		ConsultationRecord record = consultationRecordRepository.findByAppointmentId(apt1Id).orElseThrow();
		assertThat(record.getDraft()).isFalse();
		assertThat(record.getDiagnosis()).contains("tachycardia");

		// Owner doctor can fetch saved consultation record for Prescription PDF generation
		mockMvc.perform(get("/api/doctor/queue/" + apt1Id + "/consultation")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorMayaToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.diagnosis").value("Mild exertional sinus tachycardia (demo)"))
				.andExpect(jsonPath("$.prescriptionNotes").value("Hydration and follow-up advised"))
				.andExpect(jsonPath("$.patientName").isNotEmpty())
				.andExpect(jsonPath("$.doctorName").value("Dr. Maya Sharma"));

		// Cross-doctor & patient roles cannot access consultation record -> 403
		mockMvc.perform(get("/api/doctor/queue/" + apt1Id + "/consultation")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorArjunToken))
				.andExpect(status().isForbidden());
		mockMvc.perform(get("/api/doctor/queue/" + apt1Id + "/consultation")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientAaravToken))
				.andExpect(status().isForbidden());

		// Owner doctor can update saved consultation notes & PDF endpoint returns latest
		mockMvc.perform(put("/api/doctor/queue/" + apt1Id + "/consultation")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorMayaToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"chiefComplaint": "Palpitations after brisk walking",
									"observations": "Regular rhythm on ECG",
									"diagnosis": "Updated assessment",
									"prescriptionNotes": "1. SampleMed | 500mg | Twice daily | 5 days | After meals",
									"followUpRecommendation": "Review in 2 weeks"
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.diagnosis").value("Updated assessment"))
				.andExpect(jsonPath("$.followUpRecommendation").value("Review in 2 weeks"));

		// Mark apt2 as NO_SHOW
		mockMvc.perform(post("/api/doctor/queue/" + apt2Id + "/no-show")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorMayaToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("NO_SHOW"));

		Appointment noshow = appointmentRepository.findById(apt2Id).orElseThrow();
		assertThat(noshow.getStatus()).isEqualTo(AppointmentStatus.NO_SHOW);
	}

	@Test
	void roleBasedAccessRestrictions_blockCrossRoleEndpoints() throws Exception {
		String patientToken = obtainToken("patient@demo.mediqueue.local", "Password123");
		String doctorToken = obtainToken("doctor@demo.mediqueue.local", "Password123");

		// Unauthenticated -> 401
		mockMvc.perform(get("/api/patient/appointments"))
				.andExpect(status().isUnauthorized());

		// Patient cannot hit receptionist or doctor endpoints -> 403
		mockMvc.perform(get("/api/receptionist/queues")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isForbidden());
		mockMvc.perform(get("/api/doctor/queue")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isForbidden());

		// Doctor cannot hit patient booking or receptionist walk-in -> 403
		mockMvc.perform(post("/api/receptionist/walk-ins")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{}"))
				.andExpect(status().isForbidden());
	}
}
