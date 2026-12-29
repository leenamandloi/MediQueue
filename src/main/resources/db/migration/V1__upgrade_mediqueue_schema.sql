-- MediQueue Phase 3 Migration V1: Upgrade 6 existing empty tables and create 8 new tables.
-- Approved decisions:
--   1. Non-destructive upgrade of existing users, departments, doctors, doctor_schedules,
--      daily_queue_counters, and appointments (no DROP TABLE, no DELETE).
--   2. appointments.status is the SINGLE SOURCE OF TRUTH (no status column on queue_tokens).
--   3. Rename appointment status BOOKED -> SCHEDULED.
--   4. Re-point appointments.patient_id from users.id to patients.id (supports walk-ins without login).

-- =====================================================================
-- 1. EVOLVE users
-- =====================================================================
ALTER TABLE users
    MODIFY COLUMN phone VARCHAR(25) NULL,
    MODIFY COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' AFTER role,
    ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at;

CREATE INDEX idx_users_role_status ON users (role, status);
CREATE INDEX idx_users_phone ON users (phone);

-- =====================================================================
-- 2. EVOLVE departments
-- =====================================================================
ALTER TABLE departments
    ADD COLUMN code VARCHAR(5) NOT NULL DEFAULT 'Q' AFTER name,
    ADD COLUMN floor VARCHAR(80) NULL AFTER description,
    ADD COLUMN daily_capacity INT NOT NULL DEFAULT 20 AFTER floor,
    ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER daily_capacity,
    ADD COLUMN queue_paused TINYINT(1) NOT NULL DEFAULT 0 AFTER is_active,
    ADD COLUMN queue_paused_at DATETIME NULL AFTER queue_paused,
    ADD COLUMN queue_paused_by BIGINT NULL AFTER queue_paused_at,
    ADD CONSTRAINT fk_departments_paused_by FOREIGN KEY (queue_paused_by) REFERENCES users (id) ON DELETE SET NULL;

-- Backfill unique code for any pre-existing row before adding unique index
UPDATE departments SET code = CONCAT('D', id) WHERE code = 'Q';
ALTER TABLE departments ADD CONSTRAINT uk_departments_code UNIQUE (code);

-- =====================================================================
-- 3. CREATE patients (walk-in capable: user_id is nullable)
-- =====================================================================
CREATE TABLE IF NOT EXISTS patients (
    id BIGINT NOT NULL AUTO_INCREMENT,
    patient_code VARCHAR(20) NOT NULL,
    user_id BIGINT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(25) NOT NULL,
    email VARCHAR(150) NULL,
    age INT NULL,
    gender VARCHAR(15) NULL,
    date_of_birth DATE NULL,
    blood_group VARCHAR(10) NULL,
    emergency_contact VARCHAR(150) NULL,
    preferred_department_id BIGINT NULL,
    sms_alerts TINYINT(1) NOT NULL DEFAULT 1,
    email_alerts TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uk_patients_code UNIQUE (patient_code),
    CONSTRAINT uk_patients_user_id UNIQUE (user_id),
    CONSTRAINT fk_patients_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_patients_preferred_dept FOREIGN KEY (preferred_department_id) REFERENCES departments (id) ON DELETE SET NULL,
    INDEX idx_patients_phone (phone),
    INDEX idx_patients_name (full_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- 4. EVOLVE doctors
-- =====================================================================
ALTER TABLE doctors
    MODIFY COLUMN average_consultation_minutes INT NOT NULL DEFAULT 10,
    ADD COLUMN title VARCHAR(100) NULL AFTER department_id,
    ADD COLUMN room_number VARCHAR(30) NULL AFTER specialization,
    ADD COLUMN experience_years INT NULL AFTER room_number,
    ADD COLUMN consultation_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER experience_years,
    ADD COLUMN availability_status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' AFTER average_consultation_minutes,
    ADD COLUMN accepting_appointments TINYINT(1) NOT NULL DEFAULT 1 AFTER availability_status,
    ADD COLUMN bio VARCHAR(500) NULL AFTER accepting_appointments;

CREATE INDEX idx_doctors_dept_avail ON doctors (department_id, availability_status);

-- =====================================================================
-- 5. CREATE receptionists
-- =====================================================================
CREATE TABLE IF NOT EXISTS receptionists (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    department_id BIGINT NOT NULL,
    desk_location VARCHAR(100) NOT NULL,
    shift_label VARCHAR(100) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uk_receptionists_user_id UNIQUE (user_id),
    CONSTRAINT fk_receptionists_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT fk_receptionists_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE RESTRICT,
    INDEX idx_receptionists_dept (department_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- 6. CREATE doctor_availability (recurring weekly schedule)
-- =====================================================================
CREATE TABLE IF NOT EXISTS doctor_availability (
    id BIGINT NOT NULL AUTO_INCREMENT,
    doctor_id BIGINT NOT NULL,
    day_of_week VARCHAR(10) NOT NULL,
    morning_start TIME NULL,
    morning_end TIME NULL,
    afternoon_start TIME NULL,
    afternoon_end TIME NULL,
    slot_duration_minutes INT NOT NULL DEFAULT 10,
    is_working_day TINYINT(1) NOT NULL DEFAULT 1,
    PRIMARY KEY (id),
    CONSTRAINT uk_doc_avail_day UNIQUE (doctor_id, day_of_week),
    CONSTRAINT fk_doc_avail_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- 7. EVOLVE doctor_schedules (allow multiple blocked slots per date)
-- =====================================================================
ALTER TABLE doctor_schedules
    MODIFY COLUMN available TINYINT(1) NOT NULL DEFAULT 1,
    ADD COLUMN reason VARCHAR(150) NULL AFTER available,
    ADD CONSTRAINT uk_doc_schedule_slot UNIQUE (doctor_id, schedule_date, start_time, end_time),
    DROP INDEX doctor_id;

-- =====================================================================
-- 8. EVOLVE appointments (single source of truth for status)
--    First allow both BOOKED and SCHEDULED, convert any BOOKED rows, then tighten.
-- =====================================================================
ALTER TABLE appointments
    DROP FOREIGN KEY appointments_ibfk_1,
    MODIFY COLUMN status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED',
    MODIFY COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN appointment_code VARCHAR(30) NOT NULL DEFAULT '' AFTER id,
    ADD COLUMN department_id BIGINT NOT NULL AFTER doctor_id,
    ADD COLUMN appointment_time TIME NOT NULL DEFAULT '09:00:00' AFTER appointment_date,
    ADD COLUMN session_type VARCHAR(20) NOT NULL DEFAULT 'MORNING' AFTER appointment_time,
    ADD COLUMN visit_type VARCHAR(60) NOT NULL DEFAULT 'New Consultation' AFTER session_type,
    ADD COLUMN reason VARCHAR(500) NULL AFTER visit_type,
    ADD COLUMN booking_source VARCHAR(30) NOT NULL DEFAULT 'PATIENT_PORTAL' AFTER reason,
    ADD COLUMN checked_in_at DATETIME NULL AFTER status,
    ADD COLUMN called_at DATETIME NULL AFTER checked_in_at,
    ADD COLUMN estimated_wait_minutes INT NULL AFTER consultation_completed_at,
    ADD COLUMN actual_wait_minutes INT NULL AFTER estimated_wait_minutes,
    ADD COLUMN created_by BIGINT NULL AFTER actual_wait_minutes,
    ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at,
    ADD COLUMN version BIGINT NOT NULL DEFAULT 0 AFTER updated_at;

UPDATE appointments SET status = 'SCHEDULED' WHERE status = 'BOOKED';
UPDATE appointments SET appointment_code = CONCAT('APT-', id) WHERE appointment_code = '';

ALTER TABLE appointments
    ADD CONSTRAINT uk_appointments_code UNIQUE (appointment_code),
    ADD CONSTRAINT fk_appointments_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE RESTRICT,
    ADD CONSTRAINT fk_appointments_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE RESTRICT,
    ADD CONSTRAINT fk_appointments_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL;

CREATE INDEX idx_apt_doc_date_status ON appointments (doctor_id, appointment_date, status);
CREATE INDEX idx_apt_dept_date_status ON appointments (department_id, appointment_date, status);
CREATE INDEX idx_apt_patient_date ON appointments (patient_id, appointment_date);

-- =====================================================================
-- 9. CREATE queue_tokens (NO duplicate status column — read from appointments.status)
-- =====================================================================
CREATE TABLE IF NOT EXISTS queue_tokens (
    id BIGINT NOT NULL AUTO_INCREMENT,
    appointment_id BIGINT NOT NULL,
    patient_id BIGINT NOT NULL,
    doctor_id BIGINT NOT NULL,
    department_id BIGINT NOT NULL,
    queue_date DATE NOT NULL,
    prefix VARCHAR(5) NOT NULL,
    token_number INT NOT NULL,
    token_display VARCHAR(20) NOT NULL,
    queue_position INT NULL,
    estimated_wait_minutes INT NULL,
    issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    called_at DATETIME NULL,
    completed_at DATETIME NULL,
    version BIGINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    CONSTRAINT uk_token_appointment UNIQUE (appointment_id),
    CONSTRAINT uk_token_doc_date_num UNIQUE (doctor_id, queue_date, token_number),
    CONSTRAINT uk_token_doc_date_display UNIQUE (doctor_id, queue_date, token_display),
    CONSTRAINT fk_token_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE,
    CONSTRAINT fk_token_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE RESTRICT,
    CONSTRAINT fk_token_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE RESTRICT,
    CONSTRAINT fk_token_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE RESTRICT,
    INDEX idx_token_queue_lookup (doctor_id, queue_date, token_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- 10. CREATE consultation_records (demo / consultation notes)
-- =====================================================================
CREATE TABLE IF NOT EXISTS consultation_records (
    id BIGINT NOT NULL AUTO_INCREMENT,
    appointment_id BIGINT NOT NULL,
    doctor_id BIGINT NOT NULL,
    patient_id BIGINT NOT NULL,
    chief_complaint TEXT NULL,
    observations TEXT NULL,
    diagnosis VARCHAR(255) NULL,
    prescription_notes TEXT NULL,
    follow_up_recommendation VARCHAR(500) NULL,
    duration_minutes INT NULL,
    is_draft TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uk_consult_appointment UNIQUE (appointment_id),
    CONSTRAINT fk_consult_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE,
    CONSTRAINT fk_consult_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE RESTRICT,
    CONSTRAINT fk_consult_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE RESTRICT,
    INDEX idx_consult_doctor_date (doctor_id, created_at),
    INDEX idx_consult_patient (patient_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- 11. CREATE notifications
-- =====================================================================
CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    appointment_id BIGINT NULL,
    type VARCHAR(30) NOT NULL,
    title VARCHAR(150) NOT NULL,
    message VARCHAR(500) NOT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_notif_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE SET NULL,
    INDEX idx_notif_user_read_date (user_id, is_read, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- 12. CREATE audit_logs
-- =====================================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    actor_user_id BIGINT NULL,
    actor_name VARCHAR(100) NOT NULL,
    category VARCHAR(30) NOT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NULL,
    entity_id VARCHAR(50) NULL,
    description VARCHAR(500) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users (id) ON DELETE SET NULL,
    INDEX idx_audit_cat_date (category, created_at),
    INDEX idx_audit_actor (actor_user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- 13. CREATE system_settings (singleton row id = 1)
-- =====================================================================
CREATE TABLE IF NOT EXISTS system_settings (
    id BIGINT NOT NULL,
    hospital_name VARCHAR(150) NOT NULL,
    contact_email VARCHAR(150) NULL,
    contact_phone VARCHAR(25) NULL,
    address VARCHAR(300) NULL,
    working_days VARCHAR(50) NOT NULL DEFAULT 'MON,TUE,WED,THU,FRI,SAT',
    opening_time TIME NOT NULL DEFAULT '08:00:00',
    closing_time TIME NOT NULL DEFAULT '18:00:00',
    default_consultation_minutes INT NOT NULL DEFAULT 10,
    max_wait_alert_minutes INT NOT NULL DEFAULT 30,
    auto_assign_tokens TINYINT(1) NOT NULL DEFAULT 1,
    enable_email_alerts TINYINT(1) NOT NULL DEFAULT 1,
    enable_sms_alerts TINYINT(1) NOT NULL DEFAULT 1,
    updated_by BIGINT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_settings_updated_by FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
