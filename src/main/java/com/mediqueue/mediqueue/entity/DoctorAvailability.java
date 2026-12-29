package com.mediqueue.mediqueue.entity;

import com.mediqueue.mediqueue.enums.DayOfWeekCode;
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
import jakarta.persistence.Table;

import java.time.LocalTime;

@Entity
@Table(name = "doctor_availability")
public class DoctorAvailability {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "doctor_id", nullable = false)
	private Doctor doctor;

	@Enumerated(EnumType.STRING)
	@Column(name = "day_of_week", nullable = false, length = 10)
	private DayOfWeekCode dayOfWeek;

	@Column(name = "morning_start")
	private LocalTime morningStart;

	@Column(name = "morning_end")
	private LocalTime morningEnd;

	@Column(name = "afternoon_start")
	private LocalTime afternoonStart;

	@Column(name = "afternoon_end")
	private LocalTime afternoonEnd;

	@Column(name = "slot_duration_minutes", nullable = false)
	private Integer slotDurationMinutes = 10;

	@Column(name = "is_working_day", nullable = false)
	private Boolean workingDay = true;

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

	public DayOfWeekCode getDayOfWeek() {
		return dayOfWeek;
	}

	public void setDayOfWeek(DayOfWeekCode dayOfWeek) {
		this.dayOfWeek = dayOfWeek;
	}

	public LocalTime getMorningStart() {
		return morningStart;
	}

	public void setMorningStart(LocalTime morningStart) {
		this.morningStart = morningStart;
	}

	public LocalTime getMorningEnd() {
		return morningEnd;
	}

	public void setMorningEnd(LocalTime morningEnd) {
		this.morningEnd = morningEnd;
	}

	public LocalTime getAfternoonStart() {
		return afternoonStart;
	}

	public void setAfternoonStart(LocalTime afternoonStart) {
		this.afternoonStart = afternoonStart;
	}

	public LocalTime getAfternoonEnd() {
		return afternoonEnd;
	}

	public void setAfternoonEnd(LocalTime afternoonEnd) {
		this.afternoonEnd = afternoonEnd;
	}

	public Integer getSlotDurationMinutes() {
		return slotDurationMinutes;
	}

	public void setSlotDurationMinutes(Integer slotDurationMinutes) {
		this.slotDurationMinutes = slotDurationMinutes;
	}

	public Boolean getWorkingDay() {
		return workingDay;
	}

	public void setWorkingDay(Boolean workingDay) {
		this.workingDay = workingDay;
	}
}
