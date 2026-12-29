package com.mediqueue.mediqueue.entity;

import com.mediqueue.mediqueue.enums.AppointmentStatus;
import com.mediqueue.mediqueue.enums.BookingSource;
import com.mediqueue.mediqueue.enums.SessionType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Table(name = "appointments")
public class Appointment {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "appointment_code", nullable = false, unique = true, length = 30)
	private String appointmentCode;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "patient_id", nullable = false)
	private Patient patient;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "doctor_id", nullable = false)
	private Doctor doctor;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "department_id", nullable = false)
	private Department department;

	@Column(name = "appointment_date", nullable = false)
	private LocalDate appointmentDate;

	@Column(name = "appointment_time", nullable = false)
	private LocalTime appointmentTime;

	@Enumerated(EnumType.STRING)
	@Column(name = "session_type", nullable = false, length = 20)
	private SessionType sessionType = SessionType.MORNING;

	@Column(name = "visit_type", nullable = false, length = 60)
	private String visitType = "New Consultation";

	@Column(name = "reason", length = 500)
	private String reason;

	@Enumerated(EnumType.STRING)
	@Column(name = "booking_source", nullable = false, length = 30)
	private BookingSource bookingSource = BookingSource.PATIENT_PORTAL;

	@Column(name = "token_number", nullable = false)
	private Integer tokenNumber;

	// Single source of truth for appointment & queue token lifecycle status
	@Enumerated(EnumType.STRING)
	@Column(name = "status", nullable = false, length = 30)
	private AppointmentStatus status = AppointmentStatus.SCHEDULED;

	@Column(name = "checked_in_at")
	private LocalDateTime checkedInAt;

	@Column(name = "called_at")
	private LocalDateTime calledAt;

	@Column(name = "consultation_started_at")
	private LocalDateTime consultationStartedAt;

	@Column(name = "consultation_completed_at")
	private LocalDateTime consultationCompletedAt;

	@Column(name = "estimated_wait_minutes")
	private Integer estimatedWaitMinutes;

	@Column(name = "actual_wait_minutes")
	private Integer actualWaitMinutes;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "created_by")
	private User createdBy;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	@Version
	@Column(name = "version", nullable = false)
	private Long version = 0L;

	@OneToOne(mappedBy = "appointment", fetch = FetchType.LAZY)
	private QueueToken queueToken;

	@OneToOne(mappedBy = "appointment", fetch = FetchType.LAZY)
	private ConsultationRecord consultationRecord;

	@PrePersist
	protected void onCreate() {
		Instant now = Instant.now();
		if (this.createdAt == null) {
			this.createdAt = now;
		}
		this.updatedAt = now;
		if (this.status == null) {
			this.status = AppointmentStatus.SCHEDULED;
		}
	}

	@PreUpdate
	protected void onUpdate() {
		this.updatedAt = Instant.now();
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getAppointmentCode() {
		return appointmentCode;
	}

	public void setAppointmentCode(String appointmentCode) {
		this.appointmentCode = appointmentCode;
	}

	public Patient getPatient() {
		return patient;
	}

	public void setPatient(Patient patient) {
		this.patient = patient;
	}

	public Doctor getDoctor() {
		return doctor;
	}

	public void setDoctor(Doctor doctor) {
		this.doctor = doctor;
	}

	public Department getDepartment() {
		return department;
	}

	public void setDepartment(Department department) {
		this.department = department;
	}

	public LocalDate getAppointmentDate() {
		return appointmentDate;
	}

	public void setAppointmentDate(LocalDate appointmentDate) {
		this.appointmentDate = appointmentDate;
	}

	public LocalTime getAppointmentTime() {
		return appointmentTime;
	}

	public void setAppointmentTime(LocalTime appointmentTime) {
		this.appointmentTime = appointmentTime;
	}

	public SessionType getSessionType() {
		return sessionType;
	}

	public void setSessionType(SessionType sessionType) {
		this.sessionType = sessionType;
	}

	public String getVisitType() {
		return visitType;
	}

	public void setVisitType(String visitType) {
		this.visitType = visitType;
	}

	public String getReason() {
		return reason;
	}

	public void setReason(String reason) {
		this.reason = reason;
	}

	public BookingSource getBookingSource() {
		return bookingSource;
	}

	public void setBookingSource(BookingSource bookingSource) {
		this.bookingSource = bookingSource;
	}

	public Integer getTokenNumber() {
		return tokenNumber;
	}

	public void setTokenNumber(Integer tokenNumber) {
		this.tokenNumber = tokenNumber;
	}

	public AppointmentStatus getStatus() {
		return status;
	}

	public void setStatus(AppointmentStatus status) {
		this.status = status;
	}

	public LocalDateTime getCheckedInAt() {
		return checkedInAt;
	}

	public void setCheckedInAt(LocalDateTime checkedInAt) {
		this.checkedInAt = checkedInAt;
	}

	public LocalDateTime getCalledAt() {
		return calledAt;
	}

	public void setCalledAt(LocalDateTime calledAt) {
		this.calledAt = calledAt;
	}

	public LocalDateTime getConsultationStartedAt() {
		return consultationStartedAt;
	}

	public void setConsultationStartedAt(LocalDateTime consultationStartedAt) {
		this.consultationStartedAt = consultationStartedAt;
	}

	public LocalDateTime getConsultationCompletedAt() {
		return consultationCompletedAt;
	}

	public void setConsultationCompletedAt(LocalDateTime consultationCompletedAt) {
		this.consultationCompletedAt = consultationCompletedAt;
	}

	public Integer getEstimatedWaitMinutes() {
		return estimatedWaitMinutes;
	}

	public void setEstimatedWaitMinutes(Integer estimatedWaitMinutes) {
		this.estimatedWaitMinutes = estimatedWaitMinutes;
	}

	public Integer getActualWaitMinutes() {
		return actualWaitMinutes;
	}

	public void setActualWaitMinutes(Integer actualWaitMinutes) {
		this.actualWaitMinutes = actualWaitMinutes;
	}

	public User getCreatedBy() {
		return createdBy;
	}

	public void setCreatedBy(User createdBy) {
		this.createdBy = createdBy;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public void setCreatedAt(Instant createdAt) {
		this.createdAt = createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

	public void setUpdatedAt(Instant updatedAt) {
		this.updatedAt = updatedAt;
	}

	public Long getVersion() {
		return version;
	}

	public void setVersion(Long version) {
		this.version = version;
	}

	public QueueToken getQueueToken() {
		return queueToken;
	}

	public void setQueueToken(QueueToken queueToken) {
		this.queueToken = queueToken;
	}

	public ConsultationRecord getConsultationRecord() {
		return consultationRecord;
	}

	public void setConsultationRecord(ConsultationRecord consultationRecord) {
		this.consultationRecord = consultationRecord;
	}
}
