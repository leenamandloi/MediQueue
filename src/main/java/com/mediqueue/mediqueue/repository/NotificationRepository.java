package com.mediqueue.mediqueue.repository;

import com.mediqueue.mediqueue.entity.Notification;
import com.mediqueue.mediqueue.enums.NotificationType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
	List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);

	Page<Notification> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

	Optional<Notification> findByIdAndUserId(Long id, Long userId);

	long countByUserIdAndReadFalse(Long userId);

	boolean existsByUserIdAndAppointmentIdAndType(Long userId, Long appointmentId, NotificationType type);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("UPDATE Notification n SET n.read = true WHERE n.user.id = :userId AND n.read = false")
	int markAllAsReadForUser(@Param("userId") Long userId);
}
