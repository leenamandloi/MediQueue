package com.mediqueue.mediqueue.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Date;
import java.util.Map;

@Service
public class JwtService {

	private static final Logger log = LoggerFactory.getLogger(JwtService.class);
	private static final String ROLE_CLAIM = "role";

	private final SecretKey signingKey;
	private final long expirationMs;

	public JwtService(JwtProperties properties) {
		this.signingKey = resolveSigningKey(properties.secret());
		this.expirationMs = properties.expirationMs() > 0 ? properties.expirationMs() : 86_400_000L;
	}

	private SecretKey resolveSigningKey(String configuredSecret) {
		if (configuredSecret == null || configuredSecret.isBlank()) {
			log.warn("JWT_SECRET environment variable is not set; using an ephemeral in-memory key for this process.");
			byte[] randomKey = new byte[32];
			new SecureRandom().nextBytes(randomKey);
			return Keys.hmacShaKeyFor(randomKey);
		}

		byte[] keyBytes;
		try {
			keyBytes = Decoders.BASE64.decode(configuredSecret.trim());
		} catch (IllegalArgumentException ex) {
			keyBytes = configuredSecret.trim().getBytes(StandardCharsets.UTF_8);
		}

		if (keyBytes.length < 32) {
			throw new IllegalStateException("JWT_SECRET must provide at least 256 bits (32 bytes) of key material.");
		}
		return Keys.hmacShaKeyFor(keyBytes);
	}

	public String generateToken(String subject, Role role) {
		return generateToken(subject, role, Map.of());
	}

	public String generateToken(String subject, Role role, Map<String, Object> extraClaims) {
		Instant now = Instant.now();
		Instant expiry = now.plusMillis(expirationMs);

		return Jwts.builder()
				.claims(extraClaims)
				.claim(ROLE_CLAIM, role.name())
				.subject(subject)
				.issuedAt(Date.from(now))
				.expiration(Date.from(expiry))
				.signWith(signingKey)
				.compact();
	}

	public Claims extractAllClaims(String token) {
		return Jwts.parser()
				.verifyWith(signingKey)
				.build()
				.parseSignedClaims(token)
				.getPayload();
	}

	public boolean isTokenValid(String token) {
		try {
			Claims claims = extractAllClaims(token);
			return claims.getExpiration() != null && claims.getExpiration().after(new Date());
		} catch (JwtException | IllegalArgumentException ex) {
			return false;
		}
	}

	public String extractSubject(Claims claims) {
		return claims.getSubject();
	}

	public long getExpirationMs() {
		return expirationMs;
	}

	public String extractRole(Claims claims) {
		Object role = claims.get(ROLE_CLAIM);
		return role != null ? role.toString() : null;
	}
}
