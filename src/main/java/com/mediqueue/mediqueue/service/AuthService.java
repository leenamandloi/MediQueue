package com.mediqueue.mediqueue.service;

import com.mediqueue.mediqueue.dto.auth.AuthResponse;
import com.mediqueue.mediqueue.dto.auth.LoginRequest;
import com.mediqueue.mediqueue.dto.auth.RegisterRequest;
import com.mediqueue.mediqueue.dto.auth.UserProfileResponse;
import com.mediqueue.mediqueue.entity.Patient;
import com.mediqueue.mediqueue.entity.User;
import com.mediqueue.mediqueue.enums.AuditCategory;
import com.mediqueue.mediqueue.enums.UserStatus;
import com.mediqueue.mediqueue.event.AdminUserEvent;
import com.mediqueue.mediqueue.exception.ConflictException;
import com.mediqueue.mediqueue.exception.ResourceNotFoundException;
import com.mediqueue.mediqueue.repository.PatientRepository;
import com.mediqueue.mediqueue.repository.UserRepository;
import com.mediqueue.mediqueue.security.JwtService;
import com.mediqueue.mediqueue.security.Role;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class AuthService {

	private final UserRepository userRepository;
	private final PatientRepository patientRepository;
	private final PasswordEncoder passwordEncoder;
	private final AuthenticationManager authenticationManager;
	private final JwtService jwtService;
	private final AuditService auditService;
	private final ApplicationEventPublisher eventPublisher;

	public AuthService(
			UserRepository userRepository,
			PatientRepository patientRepository,
			PasswordEncoder passwordEncoder,
			AuthenticationManager authenticationManager,
			JwtService jwtService,
			AuditService auditService,
			ApplicationEventPublisher eventPublisher
	) {
		this.userRepository = userRepository;
		this.patientRepository = patientRepository;
		this.passwordEncoder = passwordEncoder;
		this.authenticationManager = authenticationManager;
		this.jwtService = jwtService;
		this.auditService = auditService;
		this.eventPublisher = eventPublisher;
	}

	@Transactional
	public AuthResponse register(RegisterRequest request) {
		String normalizedEmail = request.email().trim().toLowerCase();

		if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
			throw new ConflictException("An account with this email address already exists.");
		}

		// Public registration ALWAYS creates a PATIENT account; role is never accepted from client.
		User user = new User();
		user.setFullName(request.fullName().trim());
		user.setEmail(normalizedEmail);
		user.setPhone(request.phone().trim());
		user.setPassword(passwordEncoder.encode(request.password()));
		user.setRole(Role.PATIENT);
		user.setStatus(UserStatus.ACTIVE);
		User savedUser = userRepository.save(user);

		Patient patient = new Patient();
		patient.setUser(savedUser);
		patient.setFullName(savedUser.getFullName());
		patient.setEmail(savedUser.getEmail());
		patient.setPhone(savedUser.getPhone());
		patient.setPatientCode(generatePatientCode(savedUser.getId()));
		patientRepository.save(patient);

		auditService.log(
				savedUser,
				AuditCategory.USER,
				"Patient Registered",
				"USER",
				String.valueOf(savedUser.getId()),
				"Registered new patient account (" + patient.getPatientCode() + ")."
		);

		eventPublisher.publishEvent(AdminUserEvent.userCreated(
				savedUser.getId(),
				savedUser.getFullName(),
				savedUser.getRole(),
				savedUser.getStatus()
		));

		String token = jwtService.generateToken(
				savedUser.getEmail(),
				savedUser.getRole(),
				Map.of("uid", savedUser.getId())
		);

		return AuthResponse.of(
				token,
				jwtService.getExpirationMs(),
				UserProfileResponse.from(savedUser)
		);
	}

	@Transactional(readOnly = true)
	public AuthResponse login(LoginRequest request) {
		String normalizedEmail = request.email().trim().toLowerCase();

		authenticationManager.authenticate(
				new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
		);

		User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
				.orElseThrow(() -> new ResourceNotFoundException("User account not found."));

		if (user.getStatus() != UserStatus.ACTIVE) {
			throw new DisabledException("Your account is inactive.");
		}

		String token = jwtService.generateToken(
				user.getEmail(),
				user.getRole(),
				Map.of("uid", user.getId())
		);

		return AuthResponse.of(
				token,
				jwtService.getExpirationMs(),
				UserProfileResponse.from(user)
		);
	}

	@Transactional(readOnly = true)
	public UserProfileResponse getCurrentUser(String email) {
		User user = userRepository.findByEmailIgnoreCase(email)
				.orElseThrow(() -> new ResourceNotFoundException("User account not found."));
		return UserProfileResponse.from(user);
	}

	private String generatePatientCode(Long userId) {
		return "PAT-" + (2000 + userId);
	}
}
