package com.mediqueue.mediqueue.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "departments")
public class Department {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "name", nullable = false, unique = true, length = 100)
	private String name;

	@Column(name = "code", nullable = false, unique = true, length = 5)
	private String code;

	@Column(name = "description", columnDefinition = "TEXT")
	private String description;

	@Column(name = "floor", length = 80)
	private String floor;

	@Column(name = "daily_capacity", nullable = false)
	private Integer dailyCapacity = 20;

	@Column(name = "is_active", nullable = false)
	private Boolean active = true;

	@Column(name = "queue_paused", nullable = false)
	private Boolean queuePaused = false;

	@Column(name = "queue_paused_at")
	private LocalDateTime queuePausedAt;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "queue_paused_by")
	private User queuePausedBy;

	@OneToMany(mappedBy = "department", fetch = FetchType.LAZY)
	private List<Doctor> doctors = new ArrayList<>();

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getName() {
		return name;
	}

	public void setName(String name) {
		this.name = name;
	}

	public String getCode() {
		return code;
	}

	public void setCode(String code) {
		this.code = code;
	}

	public String getDescription() {
		return description;
	}

	public void setDescription(String description) {
		this.description = description;
	}

	public String getFloor() {
		return floor;
	}

	public void setFloor(String floor) {
		this.floor = floor;
	}

	public Integer getDailyCapacity() {
		return dailyCapacity;
	}

	public void setDailyCapacity(Integer dailyCapacity) {
		this.dailyCapacity = dailyCapacity;
	}

	public Boolean getActive() {
		return active;
	}

	public void setActive(Boolean active) {
		this.active = active;
	}

	public Boolean getQueuePaused() {
		return queuePaused;
	}

	public void setQueuePaused(Boolean queuePaused) {
		this.queuePaused = queuePaused;
	}

	public LocalDateTime getQueuePausedAt() {
		return queuePausedAt;
	}

	public void setQueuePausedAt(LocalDateTime queuePausedAt) {
		this.queuePausedAt = queuePausedAt;
	}

	public User getQueuePausedBy() {
		return queuePausedBy;
	}

	public void setQueuePausedBy(User queuePausedBy) {
		this.queuePausedBy = queuePausedBy;
	}

	public List<Doctor> getDoctors() {
		return doctors;
	}

	public void setDoctors(List<Doctor> doctors) {
		this.doctors = doctors;
	}
}
