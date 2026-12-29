package com.mediqueue.mediqueue.exception;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.Instant;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;
import tools.jackson.databind.exc.InvalidFormatException;

@RestControllerAdvice
public class GlobalExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	@ExceptionHandler(ResourceNotFoundException.class)
	public ResponseEntity<ApiErrorResponse> handleNotFound(
			ResourceNotFoundException ex,
			HttpServletRequest request
	) {
		return buildResponse(HttpStatus.NOT_FOUND, ex.getMessage(), request.getRequestURI(), null);
	}

	@ExceptionHandler({BadRequestException.class, IllegalArgumentException.class})
	public ResponseEntity<ApiErrorResponse> handleBadRequest(
			RuntimeException ex,
			HttpServletRequest request
	) {
		return buildResponse(HttpStatus.BAD_REQUEST, ex.getMessage(), request.getRequestURI(), null);
	}

	@ExceptionHandler(ConflictException.class)
	public ResponseEntity<ApiErrorResponse> handleConflict(
			ConflictException ex,
			HttpServletRequest request
	) {
		return buildResponse(HttpStatus.CONFLICT, ex.getMessage(), request.getRequestURI(), null);
	}

	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<ApiErrorResponse> handleValidation(
			MethodArgumentNotValidException ex,
			HttpServletRequest request
	) {
		Map<String, String> fieldErrors = new LinkedHashMap<>();
		for (FieldError fieldError : ex.getBindingResult().getFieldErrors()) {
			fieldErrors.putIfAbsent(fieldError.getField(), fieldError.getDefaultMessage());
		}
		return buildResponse(
				HttpStatus.BAD_REQUEST,
				"Request validation failed.",
				request.getRequestURI(),
				fieldErrors
		);
	}

	@ExceptionHandler(ConstraintViolationException.class)
	public ResponseEntity<ApiErrorResponse> handleConstraintViolation(
			ConstraintViolationException ex,
			HttpServletRequest request
	) {
		Map<String, String> fieldErrors = new LinkedHashMap<>();
		ex.getConstraintViolations().forEach(violation ->
				fieldErrors.putIfAbsent(violation.getPropertyPath().toString(), violation.getMessage())
		);
		return buildResponse(
				HttpStatus.BAD_REQUEST,
				"Constraint validation failed.",
				request.getRequestURI(),
				fieldErrors
		);
	}

	@ExceptionHandler(DataIntegrityViolationException.class)
	public ResponseEntity<ApiErrorResponse> handleDataIntegrityViolation(
			DataIntegrityViolationException ex,
			HttpServletRequest request
	) {
		log.warn("Data integrity violation for request path {}", request.getRequestURI());
		return buildResponse(
				HttpStatus.CONFLICT,
				"The request conflicts with an existing record.",
				request.getRequestURI(),
				null
		);
	}

	@ExceptionHandler(DisabledException.class)
	public ResponseEntity<ApiErrorResponse> handleDisabled(
			DisabledException ex,
			HttpServletRequest request
	) {
		return buildResponse(
				HttpStatus.FORBIDDEN,
				"Your account is inactive. Please contact the administrator.",
				request.getRequestURI(),
				null
		);
	}

	@ExceptionHandler(BadCredentialsException.class)
	public ResponseEntity<ApiErrorResponse> handleBadCredentials(
			BadCredentialsException ex,
			HttpServletRequest request
	) {
		return buildResponse(
				HttpStatus.UNAUTHORIZED,
				"Invalid email or password.",
				request.getRequestURI(),
				null
		);
	}

	@ExceptionHandler(AuthenticationException.class)
	public ResponseEntity<ApiErrorResponse> handleAuthentication(
			AuthenticationException ex,
			HttpServletRequest request
	) {
		return buildResponse(
				HttpStatus.UNAUTHORIZED,
				"Authentication is required to access this resource.",
				request.getRequestURI(),
				null
		);
	}

	@ExceptionHandler(AccessDeniedException.class)
	public ResponseEntity<ApiErrorResponse> handleAccessDenied(
			AccessDeniedException ex,
			HttpServletRequest request
	) {
		return buildResponse(
				HttpStatus.FORBIDDEN,
				"You do not have permission to access this resource.",
				request.getRequestURI(),
				null
		);
	}

	@ExceptionHandler(HttpMessageNotReadableException.class)
	public ResponseEntity<ApiErrorResponse> handleUnreadableBody(
			HttpMessageNotReadableException ex,
			HttpServletRequest request
	) {
		if (ex.getCause() instanceof InvalidFormatException ife
				&& ife.getTargetType() != null && ife.getTargetType().isEnum()) {
			String field = ife.getPath().isEmpty()
					? "value"
					: ife.getPath().get(ife.getPath().size() - 1).getPropertyName();
			String allowed = Arrays.stream(ife.getTargetType().getEnumConstants())
					.map(Object::toString)
					.collect(Collectors.joining(", "));
			return buildResponse(
					HttpStatus.BAD_REQUEST,
					"Invalid value '" + ife.getValue() + "' for '" + field + "'. Allowed values: " + allowed + ".",
					request.getRequestURI(),
					field != null ? Map.of(field, "Allowed values: " + allowed + ".") : null
			);
		}
		return buildResponse(
				HttpStatus.BAD_REQUEST,
				"Invalid request body format. Check JSON syntax, dates, times, and enum values.",
				request.getRequestURI(),
				null
		);
	}

	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	public ResponseEntity<ApiErrorResponse> handleTypeMismatch(
			MethodArgumentTypeMismatchException ex,
			HttpServletRequest request
	) {
		return buildResponse(
				HttpStatus.BAD_REQUEST,
				"Invalid parameter value for '" + ex.getName() + "'.",
				request.getRequestURI(),
				null
		);
	}

	@ExceptionHandler(MissingServletRequestParameterException.class)
	public ResponseEntity<ApiErrorResponse> handleMissingParam(
			MissingServletRequestParameterException ex,
			HttpServletRequest request
	) {
		return buildResponse(
				HttpStatus.BAD_REQUEST,
				"Required parameter '" + ex.getParameterName() + "' is missing.",
				request.getRequestURI(),
				null
		);
	}

	@ExceptionHandler(HttpRequestMethodNotSupportedException.class)
	public ResponseEntity<ApiErrorResponse> handleMethodNotSupported(
			HttpRequestMethodNotSupportedException ex,
			HttpServletRequest request
	) {
		return buildResponse(
				HttpStatus.METHOD_NOT_ALLOWED,
				"HTTP method " + ex.getMethod() + " is not supported for this endpoint.",
				request.getRequestURI(),
				null
		);
	}

	@ExceptionHandler(NoResourceFoundException.class)
	public ResponseEntity<ApiErrorResponse> handleNoResourceFound(
			NoResourceFoundException ex,
			HttpServletRequest request
	) {
		return buildResponse(
				HttpStatus.NOT_FOUND,
				"The requested resource was not found.",
				request.getRequestURI(),
				null
		);
	}

	@ExceptionHandler(Exception.class)
	public ResponseEntity<ApiErrorResponse> handleUnexpected(
			Exception ex,
			HttpServletRequest request
	) {
		log.error("Unhandled exception for request path {}", request.getRequestURI(), ex);
		return buildResponse(
				HttpStatus.INTERNAL_SERVER_ERROR,
				"An unexpected internal error occurred.",
				request.getRequestURI(),
				null
		);
	}

	private ResponseEntity<ApiErrorResponse> buildResponse(
			HttpStatus status,
			String message,
			String path,
			Map<String, String> fieldErrors
	) {
		ApiErrorResponse body = new ApiErrorResponse(
				Instant.now(),
				status.value(),
				status.getReasonPhrase(),
				message,
				path,
				fieldErrors
		);
		return ResponseEntity.status(status).body(body);
	}
}
