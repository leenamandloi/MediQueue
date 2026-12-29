package com.mediqueue.mediqueue;

import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.event.AdminEventService;
import com.mediqueue.mediqueue.event.AdminUserEvent;
import com.mediqueue.mediqueue.security.Role;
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
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tools.jackson.databind.ObjectMapper;

import java.lang.reflect.RecordComponent;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("local")
@Transactional
class AdminEventStreamIntegrationTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private AdminEventService adminEventService;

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
	void adminEventsStream_requiresAdminRole_andRejectsUnauthenticatedAndNonAdmin() throws Exception {
		// Unauthenticated -> 401
		mockMvc.perform(get("/api/admin/events")
						.accept(MediaType.TEXT_EVENT_STREAM))
				.andExpect(status().isUnauthorized());

		// Non-admin roles -> 403
		for (String email : new String[]{
				"patient@demo.mediqueue.local",
				"doctor@demo.mediqueue.local",
				"reception@demo.mediqueue.local"
		}) {
			String token = obtainToken(email, "Password123");
			mockMvc.perform(get("/api/admin/events")
							.header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
							.accept(MediaType.TEXT_EVENT_STREAM))
					.andExpect(status().isForbidden());
		}

		// Admin -> 200 async SSE stream started
		String adminToken = obtainToken("admin@demo.mediqueue.local", "Password123");
		mockMvc.perform(get("/api/admin/events")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
						.accept(MediaType.TEXT_EVENT_STREAM))
				.andExpect(status().isOk())
				.andExpect(request().asyncStarted());
	}

	@Test
	void adminEventService_supportsMultipleSubscribers_andExposesNoSensitiveFields() {
		Set<String> fieldNames = Arrays.stream(AdminUserEvent.class.getRecordComponents())
				.map(RecordComponent::getName)
				.collect(Collectors.toSet());
		assertThat(fieldNames).containsExactlyInAnyOrder(
				"type", "userId", "displayName", "role", "status", "timestamp"
		);
		assertThat(fieldNames).doesNotContain("password", "passwordHash", "email", "phone", "token", "accessToken");

		int before = adminEventService.getActiveConnectionCount();
		SseEmitter emitterA = adminEventService.subscribe();
		SseEmitter emitterB = adminEventService.subscribe();
		assertThat(adminEventService.getActiveConnectionCount()).isEqualTo(before + 2);

		adminEventService.handleAdminUserEvent(
				AdminUserEvent.userCreated(999L, "Safe Event Test", Role.PATIENT, UserStatus.ACTIVE)
		);

		emitterA.complete();
		emitterB.complete();
		// Trigger a broadcast after completion; stale emitters must be pruned safely.
		adminEventService.handleAdminUserEvent(
				AdminUserEvent.statusUpdated(999L, "Safe Event Test", Role.PATIENT, UserStatus.INACTIVE)
		);
		assertThat(adminEventService.getActiveConnectionCount()).isEqualTo(before);
	}
}
