package com.mediqueue.mediqueue.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;
import java.time.LocalTime;

@Entity
@Table(name = "system_settings")
public class SystemSetting {

	@Id
	private Long id = 1L;

	@Column(name = "hospital_name", nullable = false, length = 150)
	private String hospitalName;

	@Column(name = "contact_email", length = 150)
	private String contactEmail;

	@Column(name = "contact_phone", length = 25)
	private String contactPhone;

	@Column(name = "address", length = 300)
	private String address;

	@Column(name = "working_days", nullable = false, length = 50)
	private String workingDays = "MON,TUE,WED,THU,FRI,SAT";

	@Column(name = "opening_time", nullable = false)
	private LocalTime openingTime = LocalTime.of(8, 0);

	@Column(name = "closing_time", nullable = false)
	private LocalTime closingTime = LocalTime.of(18, 0);

	@Column(name = "default_consultation_minutes", nullable = false)
	private Integer defaultConsultationMinutes = 10;

	@Column(name = "max_wait_alert_minutes", nullable = false)
	private Integer maxWaitAlertMinutes = 30;

	@Column(name = "auto_assign_tokens", nullable = false)
	private Boolean autoAssignTokens = true;

	@Column(name = "enable_email_alerts", nullable = false)
	private Boolean enableEmailAlerts = true;

	@Column(name = "enable_sms_alerts", nullable = false)
	private Boolean enableSmsAlerts = true;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "updated_by")
	private User updatedBy;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	@PrePersist
	@PreUpdate
	protected void touchUpdatedAt() {
		this.updatedAt = Instant.now();
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getHospitalName() {
		return hospitalName;
	}

	public void setHospitalName(String hospitalName) {
		this.hospitalName = hospitalName;
	}

	public String getContactEmail() {
		return contactEmail;
	}

	public void setContactEmail(String contactEmail) {
		this.contactEmail = contactEmail;
	}

	public String getContactPhone() {
		return contactPhone;
	}

	public void setContactPhone(String contactPhone) {
		this.contactPhone = contactPhone;
	}

	public String getAddress() {
		return address;
	}

	public void setAddress(String address) {
		this.address = address;
	}

	public String getWorkingDays() {
		return workingDays;
	}

	public void setWorkingDays(String workingDays) {
		this.workingDays = workingDays;
	}

	public LocalTime getOpeningTime() {
		return openingTime;
	}

	public void setOpeningTime(LocalTime openingTime) {
		this.openingTime = openingTime;
	}

	public LocalTime getClosingTime() {
		return closingTime;
	}

	public void setClosingTime(LocalTime closingTime) {
		this.closingTime = closingTime;
	}

	public Integer getDefaultConsultationMinutes() {
		return defaultConsultationMinutes;
	}

	public void setDefaultConsultationMinutes(Integer defaultConsultationMinutes) {
		this.defaultConsultationMinutes = defaultConsultationMinutes;
	}

	public Integer getMaxWaitAlertMinutes() {
		return maxWaitAlertMinutes;
	}

	public void setMaxWaitAlertMinutes(Integer maxWaitAlertMinutes) {
		this.maxWaitAlertMinutes = maxWaitAlertMinutes;
	}

	public Boolean getAutoAssignTokens() {
		return autoAssignTokens;
	}

	public void setAutoAssignTokens(Boolean autoAssignTokens) {
		this.autoAssignTokens = autoAssignTokens;
	}

	public Boolean getEnableEmailAlerts() {
		return enableEmailAlerts;
	}

	public void setEnableEmailAlerts(Boolean enableEmailAlerts) {
		this.enableEmailAlerts = enableEmailAlerts;
	}

	public Boolean getEnableSmsAlerts() {
		return enableSmsAlerts;
	}

	public void setEnableSmsAlerts(Boolean enableSmsAlerts) {
		this.enableSmsAlerts = enableSmsAlerts;
	}

	public User getUpdatedBy() {
		return updatedBy;
	}

	public void setUpdatedBy(User updatedBy) {
		this.updatedBy = updatedBy;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

	public void setUpdatedAt(Instant updatedAt) {
		this.updatedAt = updatedAt;
	}
}
