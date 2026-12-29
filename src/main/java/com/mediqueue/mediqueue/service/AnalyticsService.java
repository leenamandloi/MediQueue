package com.mediqueue.mediqueue.service;

import com.mediqueue.mediqueue.dto.admin.AnalyticsDtos;
import com.mediqueue.mediqueue.enums.AppointmentStatus;
import com.mediqueue.mediqueue.repository.AppointmentRepository;
import com.mediqueue.mediqueue.repository.PatientRepository;
import com.mediqueue.mediqueue.repository.UserRepository;
import com.mediqueue.mediqueue.security.Role;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
public class AnalyticsService {

	private final PatientRepository patientRepository;
	private final UserRepository userRepository;
	private final AppointmentRepository appointmentRepository;

	public AnalyticsService(
			PatientRepository patientRepository,
			UserRepository userRepository,
			AppointmentRepository appointmentRepository
	) {
		this.patientRepository = patientRepository;
		this.userRepository = userRepository;
		this.appointmentRepository = appointmentRepository;
	}

	@Transactional(readOnly = true)
	public AnalyticsDtos.OverviewMetrics getOverview() {
		long patients = patientRepository.count();
		long doctors = userRepository.countByRole(Role.DOCTOR);
		long receptionists = userRepository.countByRole(Role.RECEPTIONIST);

		long totalAppointments = appointmentRepository.count();
		long todayAppointments = appointmentRepository.countByAppointmentDate(LocalDate.now());
		long completed = appointmentRepository.countByStatus(AppointmentStatus.COMPLETED);
		long cancelled = appointmentRepository.countByStatus(AppointmentStatus.CANCELLED);
		long noShow = appointmentRepository.countByStatus(AppointmentStatus.NO_SHOW);
		long waiting = appointmentRepository.countByStatusIn(QueueTokenService.WAITING_STATUSES);

		return new AnalyticsDtos.OverviewMetrics(
				patients,
				doctors,
				receptionists,
				totalAppointments,
				todayAppointments,
				completed,
				cancelled,
				noShow,
				waiting,
				safeRate(completed, totalAppointments),
				safeRate(cancelled, totalAppointments),
				safeRate(noShow, totalAppointments)
		);
	}

	@Transactional(readOnly = true)
	public AnalyticsDtos.AppointmentsAnalytics getAppointmentsAnalytics(LocalDate startDate, LocalDate endDate) {
		LocalDate end = endDate != null ? endDate : LocalDate.now();
		LocalDate start = startDate != null ? startDate : end.minusDays(29);

		List<Object[]> rows = appointmentRepository.aggregateDailyTrends(start, end);
		List<AnalyticsDtos.DailyTrendPoint> points = rows.stream()
				.map(row -> new AnalyticsDtos.DailyTrendPoint(
						(LocalDate) row[0],
						toLong(row[1]),
						toLong(row[2]),
						toLong(row[3]),
						toLong(row[4])
				))
				.toList();

		long total = points.stream().mapToLong(AnalyticsDtos.DailyTrendPoint::total).sum();
		long completed = points.stream().mapToLong(AnalyticsDtos.DailyTrendPoint::completed).sum();
		long cancelled = points.stream().mapToLong(AnalyticsDtos.DailyTrendPoint::cancelled).sum();
		long noShow = points.stream().mapToLong(AnalyticsDtos.DailyTrendPoint::noShow).sum();

		return new AnalyticsDtos.AppointmentsAnalytics(
				start,
				end,
				total,
				completed,
				cancelled,
				noShow,
				safeRate(completed, total),
				safeRate(cancelled, total),
				points
		);
	}

	@Transactional(readOnly = true)
	public List<AnalyticsDtos.DepartmentMetric> getDepartmentAnalytics(LocalDate startDate, LocalDate endDate) {
		return appointmentRepository.aggregateDepartmentStats(startDate, endDate).stream()
				.map(row -> new AnalyticsDtos.DepartmentMetric(
						(Long) row[0],
						(String) row[1],
						(String) row[2],
						toLong(row[3]),
						toLong(row[4]),
						toLong(row[5]),
						toLong(row[6]),
						toLong(row[7])
				))
				.toList();
	}

	@Transactional(readOnly = true)
	public List<AnalyticsDtos.DoctorMetric> getDoctorAnalytics(LocalDate startDate, LocalDate endDate) {
		return appointmentRepository.aggregateDoctorStats(startDate, endDate).stream()
				.map(row -> new AnalyticsDtos.DoctorMetric(
						(Long) row[0],
						(String) row[1],
						(String) row[2],
						toLong(row[3]),
						toLong(row[4]),
						toLong(row[5]),
						toLong(row[6])
				))
				.toList();
	}

	private double safeRate(long numerator, long denominator) {
		if (denominator <= 0) {
			return 0.0;
		}
		return BigDecimal.valueOf(numerator * 100.0 / denominator)
				.setScale(1, RoundingMode.HALF_UP)
				.doubleValue();
	}

	private long toLong(Object value) {
		if (value == null) {
			return 0L;
		}
		if (value instanceof Number num) {
			return num.longValue();
		}
		return Long.parseLong(value.toString());
	}
}
