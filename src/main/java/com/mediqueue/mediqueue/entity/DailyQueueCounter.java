package com.mediqueue.mediqueue.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDate;

@Entity
@Table(name = "daily_queue_counters")
public class DailyQueueCounter {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "doctor_id", nullable = false)
	private Doctor doctor;

	@Column(name = "queue_date", nullable = false)
	private LocalDate queueDate;

	@Column(name = "last_token", nullable = false)
	private Integer lastToken = 0;

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public Doctor getDoctor() {
		return doctor;
	}

	public void setDoctor(Doctor doctor) {
		this.doctor = doctor;
	}

	public LocalDate getQueueDate() {
		return queueDate;
	}

	public void setQueueDate(LocalDate queueDate) {
		this.queueDate = queueDate;
	}

	public Integer getLastToken() {
		return lastToken;
	}

	public void setLastToken(Integer lastToken) {
		this.lastToken = lastToken;
	}
}
