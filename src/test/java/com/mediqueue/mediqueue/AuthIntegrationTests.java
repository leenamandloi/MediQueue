package com.mediqueue.mediqueue;

import com.mediqueue.mediqueue.entity.Patient;
import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.repository.PatientRepository;
import com.mediqueue.mediqueue.repository.UserRepository;
import com.mediqueue.mediqueue.security.Role;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("local")
@Transactional
@Import(AuthIntegrationTests.RoleProbeController.class)
class AuthIntegrationTests {

	@RestController
	static class RoleProbeController {
		@GetMapping("/api/patient/test-probe")
		String patient() { return "ok"; }

		@GetMapping("/api/doctor/test-probe")
		String doctor() { return "ok"; }

		@GetMapping("/api/receptionist/test-probe")
		String receptionist() { return "ok"; }

		@GetMapping("/api/admin/test-probe")
		String admin() { return "ok"; }
	}

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private PatientRepository patientRepository;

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
	void registerPatientSuccess_ignoresRoleEscalation_andHashesPassword() throws Exception {
		// Deliberately include role=ADMIN to verify privilege escalation is blocked.
		String payload = """
				{
					"fullName": "Integration Test Patient",
					"email": "it.patient@demo.mediqueue.local",
					"phone": "9876543210",
					"password": "Password123",
					"role": "ADMIN"
				}
				""";

		mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content(payload))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.accessToken").isNotEmpty())
				.andExpect(jsonPath("$.tokenType").value("Bearer"))
				.andExpect(jsonPath("$.user.email").value("it.patient@demo.mediqueue.local"))
				.andExpect(jsonPath("$.user.role").value("PATIENT"))
				.andExpect(jsonPath("$.user.status").value("ACTIVE"))
				.andExpect(jsonPath("$.user.password").doesNotExist());

		User savedUser = userRepository.findByEmailIgnoreCase("it.patient@demo.mediqueue.local").orElseThrow();
		assertThat(savedUser.getRole()).isEqualTo(Role.PATIENT);
		assertThat(savedUser.getPassword()).isNotEqualTo("Password123");
		assertThat(savedUser.getPassword()).startsWith("$2");
		assertThat(passwordEncoder.matches("Password123", savedUser.getPassword())).isTrue();

		Patient savedPatient = patientRepository.findByUserId(savedUser.getId()).orElseThrow();
		assertThat(savedPatient.getFullName()).isEqualTo("Integration Test Patient");
		assertThat(savedPatient.getPatientCode()).startsWith("PAT-");
	}

	@Test
	void registerDuplicateEmail_returns409Conflict() throws Exception {
		String payload = """
				{
					"fullName": "Duplicate User",
					"email": "patient@demo.mediqueue.local",
					"phone": "9876543211",
					"password": "Password123"
				}
				""";

		mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content(payload))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.status").value(409))
				.andExpect(jsonPath("$.path").value("/api/auth/register"));
	}

	@Test
	void registerMobileNumberValidation_acceptsValidAndRejectsInvalidFormats() throws Exception {
		// Valid 10-digit Indian mobile numbers starting with 6-9
		String validPayload = """
				{
					"fullName": "Valid Mobile Patient",
					"email": "valid.mobile.1@demo.mediqueue.local",
					"phone": "8765432109",
					"password": "Password123"
				}
				""";
		mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content(validPayload))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.user.phone").value("8765432109"));

		String[] invalidNumbers = {
				"987654321",       // 9 digits
				"98765432101",     // 11 digits
				"1234567890",      // invalid starting digit (1)
				"5987654321",      // invalid starting digit (5)
				"abcdefghij",      // alphabets
				"98765abc10",      // alphanumeric
				"+91-9876543210",  // special characters
				"98765-4321",      // hyphen
				""                 // empty
		};

		for (int i = 0; i < invalidNumbers.length; i++) {
			String payload = """
					{
						"fullName": "Invalid Mobile Patient",
						"email": "invalid.mobile.%d@demo.mediqueue.local",
						"phone": "%s",
						"password": "Password123"
					}
					""".formatted(i, invalidNumbers[i]);

			mockMvc.perform(post("/api/auth/register")
							.contentType(MediaType.APPLICATION_JSON)
							.content(payload))
					.andExpect(status().isBadRequest())
					.andExpect(jsonPath("$.status").value(400))
					.andExpect(jsonPath("$.fieldErrors.phone").isNotEmpty());
		}
	}

	@Test
	void registerInvalidEmail_returns400WithFieldError() throws Exception {
		String payload = """
				{
					"fullName": "Bad Email User",
					"email": "not-an-email",
					"phone": "9876543212",
					"password": "Password123"
				}
				""";

		mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content(payload))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.fieldErrors.email").isNotEmpty());
	}

	@Test
	void registerWeakPassword_returns400WithFieldError() throws Exception {
		String payload = """
				{
					"fullName": "Weak Pass User",
					"email": "weak.pass@demo.mediqueue.local",
					"phone": "9876543213",
					"password": "short"
				}
				""";

		mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content(payload))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.fieldErrors.password").isNotEmpty());
	}

	@Test
	void loginSuccess_returnsJwtWithoutPassword() throws Exception {
		String payload = """
				{"email":"doctor@demo.mediqueue.local","password":"Password123"}
				""";

		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content(payload))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accessToken").isNotEmpty())
				.andExpect(jsonPath("$.tokenType").value("Bearer"))
				.andExpect(jsonPath("$.user.role").value("DOCTOR"))
				.andExpect(jsonPath("$.user.fullName").value("Dr. Maya Sharma"))
				.andExpect(jsonPath("$.user.password").doesNotExist());
	}

	@Test
	void loginIncorrectPassword_returns401Json() throws Exception {
		String payload = """
				{"email":"doctor@demo.mediqueue.local","password":"WrongPassword9"}
				""";

		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content(payload))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.status").value(401))
				.andExpect(jsonPath("$.path").value("/api/auth/login"));
	}

	@Test
	void loginInactiveAccount_returns403Json() throws Exception {
		String payload = """
				{"email":"lucas.desk@demo.mediqueue.local","password":"Password123"}
				""";

		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content(payload))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.status").value(403))
				.andExpect(jsonPath("$.message").value("Your account is inactive. Please contact the administrator."));
	}

	@Test
	void meWithoutToken_returns401Json() throws Exception {
		mockMvc.perform(get("/api/auth/me"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.status").value(401))
				.andExpect(jsonPath("$.path").value("/api/auth/me"));
	}

	@Test
	void meWithTamperedToken_returns401Json() throws Exception {
		mockMvc.perform(get("/api/auth/me")
						.header(HttpHeaders.AUTHORIZATION, "Bearer invalid.jwt.token"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.status").value(401));
	}

	@Test
	void meWithValidToken_returnsAuthenticatedProfile() throws Exception {
		String token = obtainToken("admin@demo.mediqueue.local", "Password123");

		mockMvc.perform(get("/api/auth/me")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.email").value("admin@demo.mediqueue.local"))
				.andExpect(jsonPath("$.role").value("ADMIN"))
				.andExpect(jsonPath("$.status").value("ACTIVE"))
				.andExpect(jsonPath("$.password").doesNotExist());
	}

	@Test
	void roleBasedAuthorization_enforcesStrictBoundaries() throws Exception {
		String patientToken = obtainToken("patient@demo.mediqueue.local", "Password123");
		String doctorToken = obtainToken("doctor@demo.mediqueue.local", "Password123");
		String receptionToken = obtainToken("reception@demo.mediqueue.local", "Password123");
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");

		mockMvc.perform(get("/api/patient/test-probe")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isOk());
		mockMvc.perform(get("/api/admin/test-probe")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + patientToken))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.status").value(403));

		mockMvc.perform(get("/api/doctor/test-probe")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorToken))
				.andExpect(status().isOk());
		mockMvc.perform(get("/api/patient/test-probe")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorToken))
				.andExpect(status().isForbidden());

		mockMvc.perform(get("/api/receptionist/test-probe")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + receptionToken))
				.andExpect(status().isOk());
		mockMvc.perform(get("/api/doctor/test-probe")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + receptionToken))
				.andExpect(status().isForbidden());

		mockMvc.perform(get("/api/admin/test-probe")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isOk());
	}
}
