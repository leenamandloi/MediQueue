-- =====================================================================
-- MediQueue - TiDB Cloud 8.5.3 MySQL-Compatible Schema-Only Import Script
-- Source: database/schema-only.sql (14 application tables, 25 foreign keys)
-- Notes:
--   1. All tables are created first in dependency-safe order.
--   2. All 25 foreign keys are added afterward via separate ALTER TABLE statements.
--   3. Excludes flyway_schema_history and contains no data or destructive statements.
--   4. Run against your selected target database (USE <your_db>;).
-- =====================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET FOREIGN_KEY_CHECKS = 0;

-- =====================================================================
-- SECTION 1: CREATE ALL 14 APPLICATION TABLES (dependency-safe order)
-- =====================================================================

-- 1. users (root entity)
CREATE TABLE `users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `phone` varchar(25) DEFAULT NULL,
  `role` enum('PATIENT','DOCTOR','RECEPTIONIST','ADMIN') NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'ACTIVE',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_users_role_status` (`role`,`status`),
  KEY `idx_users_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2. departments (references users)
CREATE TABLE `departments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `code` varchar(5) NOT NULL DEFAULT 'Q',
  `description` text,
  `floor` varchar(80) DEFAULT NULL,
  `daily_capacity` int NOT NULL DEFAULT '20',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `queue_paused` tinyint(1) NOT NULL DEFAULT '0',
  `queue_paused_at` datetime DEFAULT NULL,
  `queue_paused_by` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  UNIQUE KEY `uk_departments_code` (`code`),
  KEY `fk_departments_paused_by` (`queue_paused_by`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 3. system_settings (references users)
CREATE TABLE `system_settings` (
  `id` bigint NOT NULL,
  `hospital_name` varchar(150) NOT NULL,
  `contact_email` varchar(150) DEFAULT NULL,
  `contact_phone` varchar(25) DEFAULT NULL,
  `address` varchar(300) DEFAULT NULL,
  `working_days` varchar(50) NOT NULL DEFAULT 'MON,TUE,WED,THU,FRI,SAT',
  `opening_time` time NOT NULL DEFAULT '08:00:00',
  `closing_time` time NOT NULL DEFAULT '18:00:00',
  `default_consultation_minutes` int NOT NULL DEFAULT '10',
  `max_wait_alert_minutes` int NOT NULL DEFAULT '30',
  `auto_assign_tokens` tinyint(1) NOT NULL DEFAULT '1',
  `enable_email_alerts` tinyint(1) NOT NULL DEFAULT '1',
  `enable_sms_alerts` tinyint(1) NOT NULL DEFAULT '1',
  `updated_by` bigint DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_settings_updated_by` (`updated_by`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 4. audit_logs (references users)
CREATE TABLE `audit_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `actor_user_id` bigint DEFAULT NULL,
  `actor_name` varchar(100) NOT NULL,
  `category` varchar(30) NOT NULL,
  `action` varchar(100) NOT NULL,
  `entity_type` varchar(50) DEFAULT NULL,
  `entity_id` varchar(50) DEFAULT NULL,
  `description` varchar(500) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_cat_date` (`category`,`created_at`),
  KEY `idx_audit_actor` (`actor_user_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 5. doctors (references users, departments)
CREATE TABLE `doctors` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `department_id` bigint NOT NULL,
  `title` varchar(100) DEFAULT NULL,
  `specialization` varchar(100) DEFAULT NULL,
  `room_number` varchar(30) DEFAULT NULL,
  `experience_years` int DEFAULT NULL,
  `consultation_fee` decimal(10,2) NOT NULL DEFAULT '0.00',
  `average_consultation_minutes` int NOT NULL DEFAULT '10',
  `availability_status` varchar(20) NOT NULL DEFAULT 'AVAILABLE',
  `accepting_appointments` tinyint(1) NOT NULL DEFAULT '1',
  `bio` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `idx_doctors_dept_avail` (`department_id`,`availability_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 6. patients (references users, departments)
CREATE TABLE `patients` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `patient_code` varchar(20) NOT NULL,
  `user_id` bigint DEFAULT NULL,
  `full_name` varchar(100) NOT NULL,
  `phone` varchar(25) NOT NULL,
  `email` varchar(150) DEFAULT NULL,
  `age` int DEFAULT NULL,
  `gender` varchar(15) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `blood_group` varchar(10) DEFAULT NULL,
  `emergency_contact` varchar(150) DEFAULT NULL,
  `preferred_department_id` bigint DEFAULT NULL,
  `sms_alerts` tinyint(1) NOT NULL DEFAULT '1',
  `email_alerts` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_patients_code` (`patient_code`),
  UNIQUE KEY `uk_patients_user_id` (`user_id`),
  KEY `fk_patients_preferred_dept` (`preferred_department_id`),
  KEY `idx_patients_phone` (`phone`),
  KEY `idx_patients_name` (`full_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 7. receptionists (references users, departments)
CREATE TABLE `receptionists` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `department_id` bigint NOT NULL,
  `desk_location` varchar(100) NOT NULL,
  `shift_label` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_receptionists_user_id` (`user_id`),
  KEY `idx_receptionists_dept` (`department_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 8. doctor_availability (references doctors)
CREATE TABLE `doctor_availability` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `doctor_id` bigint NOT NULL,
  `day_of_week` varchar(10) NOT NULL,
  `morning_start` time DEFAULT NULL,
  `morning_end` time DEFAULT NULL,
  `afternoon_start` time DEFAULT NULL,
  `afternoon_end` time DEFAULT NULL,
  `slot_duration_minutes` int NOT NULL DEFAULT '10',
  `is_working_day` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_doc_avail_day` (`doctor_id`,`day_of_week`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 9. doctor_schedules (references doctors)
CREATE TABLE `doctor_schedules` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `doctor_id` bigint NOT NULL,
  `schedule_date` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `available` tinyint(1) NOT NULL DEFAULT '1',
  `reason` varchar(150) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_doc_schedule_slot` (`doctor_id`,`schedule_date`,`start_time`,`end_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 10. daily_queue_counters (references doctors)
CREATE TABLE `daily_queue_counters` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `doctor_id` bigint NOT NULL,
  `queue_date` date NOT NULL,
  `last_token` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `doctor_id` (`doctor_id`,`queue_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 11. appointments (references patients, doctors, departments, users)
CREATE TABLE `appointments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `appointment_code` varchar(30) NOT NULL DEFAULT '',
  `patient_id` bigint NOT NULL,
  `doctor_id` bigint NOT NULL,
  `department_id` bigint NOT NULL,
  `appointment_date` date NOT NULL,
  `appointment_time` time NOT NULL DEFAULT '09:00:00',
  `session_type` varchar(20) NOT NULL DEFAULT 'MORNING',
  `visit_type` varchar(60) NOT NULL DEFAULT 'New Consultation',
  `reason` varchar(500) DEFAULT NULL,
  `booking_source` varchar(30) NOT NULL DEFAULT 'PATIENT_PORTAL',
  `token_number` int NOT NULL,
  `status` varchar(30) NOT NULL DEFAULT 'SCHEDULED',
  `checked_in_at` datetime DEFAULT NULL,
  `called_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `version` bigint NOT NULL DEFAULT '0',
  `consultation_started_at` datetime DEFAULT NULL,
  `consultation_completed_at` datetime DEFAULT NULL,
  `estimated_wait_minutes` int DEFAULT NULL,
  `actual_wait_minutes` int DEFAULT NULL,
  `created_by` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `doctor_id` (`doctor_id`,`appointment_date`,`token_number`),
  UNIQUE KEY `uk_appointments_code` (`appointment_code`),
  KEY `fk_appointments_created_by` (`created_by`),
  KEY `idx_apt_doc_date_status` (`doctor_id`,`appointment_date`,`status`),
  KEY `idx_apt_dept_date_status` (`department_id`,`appointment_date`,`status`),
  KEY `idx_apt_patient_date` (`patient_id`,`appointment_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 12. queue_tokens (references appointments, patients, doctors, departments)
CREATE TABLE `queue_tokens` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `appointment_id` bigint NOT NULL,
  `patient_id` bigint NOT NULL,
  `doctor_id` bigint NOT NULL,
  `department_id` bigint NOT NULL,
  `queue_date` date NOT NULL,
  `prefix` varchar(5) NOT NULL,
  `token_number` int NOT NULL,
  `token_display` varchar(20) NOT NULL,
  `queue_position` int DEFAULT NULL,
  `estimated_wait_minutes` int DEFAULT NULL,
  `issued_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `called_at` datetime DEFAULT NULL,
  `completed_at` datetime DEFAULT NULL,
  `version` bigint NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_token_appointment` (`appointment_id`),
  UNIQUE KEY `uk_token_doc_date_num` (`doctor_id`,`queue_date`,`token_number`),
  UNIQUE KEY `uk_token_doc_date_display` (`doctor_id`,`queue_date`,`token_display`),
  KEY `fk_token_patient` (`patient_id`),
  KEY `fk_token_department` (`department_id`),
  KEY `idx_token_queue_lookup` (`doctor_id`,`queue_date`,`token_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 13. consultation_records (references appointments, doctors, patients)
CREATE TABLE `consultation_records` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `appointment_id` bigint NOT NULL,
  `doctor_id` bigint NOT NULL,
  `patient_id` bigint NOT NULL,
  `chief_complaint` text,
  `observations` text,
  `diagnosis` varchar(255) DEFAULT NULL,
  `prescription_notes` text,
  `follow_up_recommendation` varchar(500) DEFAULT NULL,
  `duration_minutes` int DEFAULT NULL,
  `is_draft` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_consult_appointment` (`appointment_id`),
  KEY `idx_consult_doctor_date` (`doctor_id`,`created_at`),
  KEY `idx_consult_patient` (`patient_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 14. notifications (references users, appointments)
CREATE TABLE `notifications` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `appointment_id` bigint DEFAULT NULL,
  `type` varchar(30) NOT NULL,
  `title` varchar(150) NOT NULL,
  `message` varchar(500) NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_notif_appointment` (`appointment_id`),
  KEY `idx_notif_user_read_date` (`user_id`,`is_read`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- SECTION 2: ADD ALL 25 FOREIGN KEY CONSTRAINTS (one per ALTER TABLE)
-- =====================================================================

-- departments (1)
ALTER TABLE `departments`
  ADD CONSTRAINT `fk_departments_paused_by` FOREIGN KEY (`queue_paused_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

-- system_settings (1)
ALTER TABLE `system_settings`
  ADD CONSTRAINT `fk_settings_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

-- audit_logs (1)
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

-- doctors (2)
ALTER TABLE `doctors`
  ADD CONSTRAINT `doctors_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);
ALTER TABLE `doctors`
  ADD CONSTRAINT `doctors_ibfk_2` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`);

-- patients (2)
ALTER TABLE `patients`
  ADD CONSTRAINT `fk_patients_preferred_dept` FOREIGN KEY (`preferred_department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL;
ALTER TABLE `patients`
  ADD CONSTRAINT `fk_patients_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

-- receptionists (2)
ALTER TABLE `receptionists`
  ADD CONSTRAINT `fk_receptionists_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE RESTRICT;
ALTER TABLE `receptionists`
  ADD CONSTRAINT `fk_receptionists_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT;

-- doctor_availability (1)
ALTER TABLE `doctor_availability`
  ADD CONSTRAINT `fk_doc_avail_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE CASCADE;

-- doctor_schedules (1)
ALTER TABLE `doctor_schedules`
  ADD CONSTRAINT `doctor_schedules_ibfk_1` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`);

-- daily_queue_counters (1)
ALTER TABLE `daily_queue_counters`
  ADD CONSTRAINT `daily_queue_counters_ibfk_1` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`);

-- appointments (4)
ALTER TABLE `appointments`
  ADD CONSTRAINT `appointments_ibfk_2` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`);
ALTER TABLE `appointments`
  ADD CONSTRAINT `fk_appointments_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;
ALTER TABLE `appointments`
  ADD CONSTRAINT `fk_appointments_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE RESTRICT;
ALTER TABLE `appointments`
  ADD CONSTRAINT `fk_appointments_patient` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE RESTRICT;

-- queue_tokens (4)
ALTER TABLE `queue_tokens`
  ADD CONSTRAINT `fk_token_appointment` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`) ON DELETE CASCADE;
ALTER TABLE `queue_tokens`
  ADD CONSTRAINT `fk_token_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE RESTRICT;
ALTER TABLE `queue_tokens`
  ADD CONSTRAINT `fk_token_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE RESTRICT;
ALTER TABLE `queue_tokens`
  ADD CONSTRAINT `fk_token_patient` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE RESTRICT;

-- consultation_records (3)
ALTER TABLE `consultation_records`
  ADD CONSTRAINT `fk_consult_appointment` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`) ON DELETE CASCADE;
ALTER TABLE `consultation_records`
  ADD CONSTRAINT `fk_consult_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE RESTRICT;
ALTER TABLE `consultation_records`
  ADD CONSTRAINT `fk_consult_patient` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE RESTRICT;

-- notifications (2)
ALTER TABLE `notifications`
  ADD CONSTRAINT `fk_notif_appointment` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`) ON DELETE SET NULL;
ALTER TABLE `notifications`
  ADD CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

SET FOREIGN_KEY_CHECKS = 1;
