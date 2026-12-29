package com.mediqueue.mediqueue.dto.admin;

import com.mediqueue.mediqueue.entity.SystemSetting;

import java.time.Instant;
import java.time.LocalTime;

public record SystemSettingsResponse(
		String hospitalName,
		String contactEmail,
		String contactPhone,
		String address,
		String workingDays,
		LocalTime openingTime,
		LocalTime closingTime,
		Integer defaultConsultationMinutes,
		Integer maxWaitAlertMinutes,
		Boolean autoAssignTokens,
		Boolean enableEmailAlerts,
		Boolean enableSmsAlerts,
		Instant updatedAt
) {
	public static SystemSettingsResponse from(SystemSetting setting) {
		return new SystemSettingsResponse(
				setting.getHospitalName(),
				setting.getContactEmail(),
				setting.getContactPhone(),
				setting.getAddress(),
				setting.getWorkingDays(),
				setting.getOpeningTime(),
				setting.getClosingTime(),
				setting.getDefaultConsultationMinutes(),
				setting.getMaxWaitAlertMinutes(),
				setting.getAutoAssignTokens(),
				setting.getEnableEmailAlerts(),
				setting.getEnableSmsAlerts(),
				setting.getUpdatedAt()
		);
	}
}
