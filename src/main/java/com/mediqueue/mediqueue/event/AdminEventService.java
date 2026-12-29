package com.mediqueue.mediqueue.event;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Service
public class AdminEventService {

	private static final Logger log = LoggerFactory.getLogger(AdminEventService.class);
	private static final long EMITTER_TIMEOUT_MS = 30L * 60L * 1000L; // 30 minutes
	private static final long HEARTBEAT_INTERVAL_SECONDS = 25L;

	private final List<SseEmitter> emitters = new CopyOnWriteArrayList<>();
	private final ScheduledExecutorService heartbeatScheduler = Executors.newSingleThreadScheduledExecutor(runnable -> {
		Thread thread = new Thread(runnable, "mediqueue-sse-heartbeat");
		thread.setDaemon(true);
		return thread;
	});

	public AdminEventService() {
		heartbeatScheduler.scheduleAtFixedRate(
				this::sendHeartbeats,
				HEARTBEAT_INTERVAL_SECONDS,
				HEARTBEAT_INTERVAL_SECONDS,
				TimeUnit.SECONDS
		);
	}

	public SseEmitter subscribe() {
		SseEmitter emitter = new SseEmitter(EMITTER_TIMEOUT_MS);
		emitters.add(emitter);

		Runnable removeEmitter = () -> emitters.remove(emitter);
		emitter.onCompletion(removeEmitter);
		emitter.onTimeout(() -> {
			removeEmitter.run();
			emitter.complete();
		});
		emitter.onError(ex -> removeEmitter.run());

		try {
			emitter.send(SseEmitter.event()
					.name("connected")
					.data(Map.of(
							"status", "connected",
							"timestamp", Instant.now().toString()
					)));
		} catch (IOException | IllegalStateException ex) {
			removeEmitter.run();
		}

		return emitter;
	}

	/**
	 * Broadcast ONLY after the originating database transaction commits successfully.
	 */
	@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
	public void handleAdminUserEvent(AdminUserEvent event) {
		broadcast(event.type(), event);
	}

	public int getActiveConnectionCount() {
		return emitters.size();
	}

	private void broadcast(String eventName, Object payload) {
		if (emitters.isEmpty()) {
			return;
		}
		for (SseEmitter emitter : emitters) {
			try {
				emitter.send(SseEmitter.event()
						.name(eventName)
						.data(payload));
			} catch (IOException | IllegalStateException ex) {
				emitters.remove(emitter);
			}
		}
	}

	private void sendHeartbeats() {
		if (emitters.isEmpty()) {
			return;
		}
		Map<String, String> payload = Map.of("timestamp", Instant.now().toString());
		for (SseEmitter emitter : emitters) {
			try {
				emitter.send(SseEmitter.event()
						.name("heartbeat")
						.data(payload));
			} catch (IOException | IllegalStateException ex) {
				emitters.remove(emitter);
				log.debug("Removed disconnected SSE emitter during heartbeat.");
			}
		}
	}

	@PreDestroy
	public void shutdown() {
		heartbeatScheduler.shutdownNow();
		for (SseEmitter emitter : emitters) {
			try {
				emitter.complete();
			} catch (IllegalStateException ignored) {
				// Emitter already completed
			}
		}
		emitters.clear();
	}
}
