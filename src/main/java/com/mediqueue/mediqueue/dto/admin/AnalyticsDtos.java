package com.mediqueue.mediqueue.dto.admin;

import java.time.LocalDate;
import java.util.List;

public final class AnalyticsDtos {

	private AnalyticsDtos() {
	}

	public record OverviewMetrics(
			long totalRegisteredPatients,
			long totalDoctors,
			long totalReceptionists,
			long totalAppointments,
			long todayAppointments,
			long completedAppointments,
			long cancelledAppointments,
			long noShowAppointments,
			long waitingPatients,
			double completionRatePercent,
			double cancellationRatePercent,
			double noShowRatePercent
	) {
	}

	public record DailyTrendPoint(
			LocalDate date,
			long total,
			long completed,
			long cancelled,
			long noShow
	) {
	}

	public record DepartmentMetric(
			Long departmentId,
			String departmentName,
			String departmentCode,
			long totalAppointments,
			long completedAppointments,
			long cancelledAppointments,
			long noShowAppointments,
			long waitingCount
	) {
	}

	public record DoctorMetric(
			Long doctorId,
			String doctorName,
			String departmentName,
			long totalAppointments,
			long completedConsultations,
			long noShowCount,
			long cancelledCount
	) {
	}

	public record AppointmentsAnalytics(
			LocalDate startDate,
			LocalDate endDate,
			long totalAppointments,
			long completedAppointments,
			long cancelledAppointments,
			long noShowAppointments,
			double completionRatePercent,
			double cancellationRatePercent,
			List<DailyTrendPoint> dailyTrends
	) {
	}
}
