package com.mediqueue.mediqueue.entity;

import com.mediqueue.mediqueue.enums.AvailabilityStatus;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "doctors")
public class Doctor {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@OneToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "user_id", nullable = false, unique = true)
	private User user;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "department_id", nullable = false)
	private Department department;

	@Column(name = "title", length = 100)
	private String title;

	@Column(name = "specialization", length = 100)
	private String specialization;

	@Column(name = "room_number", length = 30)
	private String roomNumber;

	@Column(name = "experience_years")
	private Integer experienceYears;

	@Column(name = "consultation_fee", nullable = false, precision = 10, scale = 2)
	private BigDecimal consultationFee = BigDecimal.ZERO;

	@Column(name = "average_consultation_minutes", nullable = false)
	private Integer averageConsultationMinutes = 10;

	@Enumerated(EnumType.STRING)
	@Column(name = "availability_status", nullable = false, length = 20)
	private AvailabilityStatus availabilityStatus = AvailabilityStatus.AVAILABLE;

	@Column(name = "accepting_appointments", nullable = false)
	private Boolean acceptingAppointments = true;

	@Column(name = "bio", length = 500)
	private String bio;

	@OneToMany(mappedBy = "doctor", fetch = FetchType.LAZY)
	private List<DoctorAvailability> weeklyAvailability = new ArrayList<>();

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public User getUser() {
		return user;
	}

	public void setUser(User user) {
		this.user = user;
	}

	public Department getDepartment() {
		return department;
	}

	public void setDepartment(Department department) {
		this.department = department;
	}

	public String getTitle() {
		return title;
	}

	public void setTitle(String title) {
		this.title = title;
	}

	public String getSpecialization() {
		return specialization;
	}

	public void setSpecialization(String specialization) {
		this.specialization = specialization;
	}

	public String getRoomNumber() {
		return roomNumber;
	}

	public void setRoomNumber(String roomNumber) {
		this.roomNumber = roomNumber;
	}

	public Integer getExperienceYears() {
		return experienceYears;
	}

	public void setExperienceYears(Integer experienceYears) {
		this.experienceYears = experienceYears;
	}

	public BigDecimal getConsultationFee() {
		return consultationFee;
	}

	public void setConsultationFee(BigDecimal consultationFee) {
		this.consultationFee = consultationFee;
	}

	public Integer getAverageConsultationMinutes() {
		return averageConsultationMinutes;
	}

	public void setAverageConsultationMinutes(Integer averageConsultationMinutes) {
		this.averageConsultationMinutes = averageConsultationMinutes;
	}

	public AvailabilityStatus getAvailabilityStatus() {
		return availabilityStatus;
	}

	public void setAvailabilityStatus(AvailabilityStatus availabilityStatus) {
		this.availabilityStatus = availabilityStatus;
	}

	public Boolean getAcceptingAppointments() {
		return acceptingAppointments;
	}

	public void setAcceptingAppointments(Boolean acceptingAppointments) {
		this.acceptingAppointments = acceptingAppointments;
	}

	public String getBio() {
		return bio;
	}

	public void setBio(String bio) {
		this.bio = bio;
	}

	public List<DoctorAvailability> getWeeklyAvailability() {
		return weeklyAvailability;
	}

	public void setWeeklyAvailability(List<DoctorAvailability> weeklyAvailability) {
		this.weeklyAvailability = weeklyAvailability;
	}
}
