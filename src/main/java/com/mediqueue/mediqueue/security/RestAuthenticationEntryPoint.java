package com.mediqueue.mediqueue.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;

@Component
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

	@Override
	public void commence(
			HttpServletRequest request,
			HttpServletResponse response,
			AuthenticationException authException
	) throws IOException {
		writeJsonError(
				response,
				HttpStatus.UNAUTHORIZED,
				"Authentication is required to access this resource.",
				request.getRequestURI()
		);
	}

	static void writeJsonError(
			HttpServletResponse response,
			HttpStatus status,
			String message,
			String path
	) throws IOException {
		response.setStatus(status.value());
		response.setCharacterEncoding(StandardCharsets.UTF_8.name());
		response.setContentType(MediaType.APPLICATION_JSON_VALUE);

		String json = "{"
				+ "\"timestamp\":\"" + escapeJson(Instant.now().toString()) + "\","
				+ "\"status\":" + status.value() + ","
				+ "\"error\":\"" + escapeJson(status.getReasonPhrase()) + "\","
				+ "\"message\":\"" + escapeJson(message) + "\","
				+ "\"path\":\"" + escapeJson(path) + "\""
				+ "}";
		response.getWriter().write(json);
	}

	private static String escapeJson(String value) {
		if (value == null) {
			return "";
		}
		return value
				.replace("\\", "\\\\")
				.replace("\"", "\\\"")
				.replace("\n", "\\n")
				.replace("\r", "\\r")
				.replace("\t", "\\t");
	}
}
