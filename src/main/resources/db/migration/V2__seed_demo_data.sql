-- MediQueue Phase 3 Migration V2: Fictional demo seed data.
-- All accounts, names, phone numbers, and notes are strictly fictional.
-- Passwords are stored exclusively as BCrypt hashes (strength 10).

-- =====================================================================
-- 1. Six Departments
-- =====================================================================
INSERT INTO departments (id, name, code, description, floor, daily_capacity, is_active, queue_paused) VALUES
    (1, 'Cardiology', 'A', 'Preventive cardiology, ECG reviews, and blood pressure management.', '2nd Floor · Wing A', 18, 1, 0),
    (2, 'General Medicine', 'G', 'Primary consultations, fever/flu care, and routine health checkups.', '1st Floor · Wing B', 22, 1, 0),
    (3, 'Pediatrics', 'P', 'Child wellness exams, immunizations, and pediatric acute care.', '2nd Floor · Wing C', 16, 1, 0),
    (4, 'Orthopedics', 'O', 'Joint pain evaluation, sports injuries, and post-fracture follow-ups.', '3rd Floor · Wing A', 14, 1, 0),
    (5, 'Dermatology', 'D', 'Skin allergy evaluations, acne treatment plans, and routine screenings.', '1st Floor · Wing A', 15, 1, 0),
    (6, 'ENT', 'E', 'Sinus, throat, ear infections, and hearing evaluation consultations.', '3rd Floor · Wing B', 12, 1, 0);

-- =====================================================================
-- 2. Users (1 Admin, 6 Doctors, 3 Receptionists, 4 Portal Patients)
--    Shared BCrypt demo hash (strength 10)
-- =====================================================================
INSERT INTO users (id, full_name, email, password, phone, role, status) VALUES
    (1, 'Demo Admin', 'admin@demo.mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 100 0001', 'ADMIN', 'ACTIVE'),
    (2, 'Dr. Maya Sharma', 'doctor@demo.mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 200 1010', 'DOCTOR', 'ACTIVE'),
    (3, 'Dr. Arjun Patel', 'arjun.demo@mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 200 1011', 'DOCTOR', 'ACTIVE'),
    (4, 'Dr. Claire Bennett', 'claire.demo@mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 200 1012', 'DOCTOR', 'ACTIVE'),
    (5, 'Dr. Daniel Okafor', 'daniel.demo@mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 200 1013', 'DOCTOR', 'ACTIVE'),
    (6, 'Dr. Nina Kowalski', 'nina.demo@mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 200 1014', 'DOCTOR', 'ACTIVE'),
    (7, 'Dr. Rohan Mehta', 'rohan.demo@mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 200 1015', 'DOCTOR', 'ACTIVE'),
    (8, 'Demo Receptionist', 'reception@demo.mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 300 0101', 'RECEPTIONIST', 'ACTIVE'),
    (9, 'Priya Nair', 'priya.desk@demo.mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 300 0102', 'RECEPTIONIST', 'ACTIVE'),
    (10, 'Lucas Fernandez', 'lucas.desk@demo.mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 300 0103', 'RECEPTIONIST', 'INACTIVE'),
    (11, 'Aarav Verma', 'patient@demo.mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 214 8890', 'PATIENT', 'ACTIVE'),
    (12, 'Ananya Krishnan', 'ananya.demo@mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 201 3382', 'PATIENT', 'ACTIVE'),
    (13, 'Kabir Malhotra', 'kabir.demo@mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 201 5521', 'PATIENT', 'ACTIVE'),
    (14, 'Meera Nair', 'meera.demo@mediqueue.local', '$2a$10$.3z6LmNuDvN7jfV/vdpv.uMNwkgEd7WQxYAg0bbP.u0MORVHYVerW', '+1 555 201 7743', 'PATIENT', 'ACTIVE');

-- =====================================================================
-- 3. Doctors (linked 1:1 with users)
-- =====================================================================
INSERT INTO doctors (id, user_id, department_id, title, specialization, room_number, experience_years, consultation_fee, average_consultation_minutes, availability_status, accepting_appointments, bio) VALUES
    (1, 2, 1, 'Senior Consultant Cardiologist', 'Cardiology', 'Room 204', 12, 45.00, 8, 'AVAILABLE', 1, 'Preventive cardiology, ECG reviews, and blood pressure management.'),
    (2, 3, 2, 'Consultant Physician', 'General Medicine', 'Room 108', 9, 30.00, 6, 'AVAILABLE', 1, 'Primary consultations, fever/flu care, and routine health checkups.'),
    (3, 4, 3, 'Pediatric Specialist', 'Pediatrics', 'Room 216', 11, 40.00, 10, 'AVAILABLE', 1, 'Child wellness exams, immunizations, and pediatric acute care.'),
    (4, 5, 4, 'Orthopedic Surgeon', 'Orthopedics', 'Room 302', 14, 55.00, 12, 'AVAILABLE', 1, 'Joint pain evaluation, sports injuries, and post-fracture follow-ups.'),
    (5, 6, 5, 'Dermatologist', 'Dermatology', 'Room 114', 8, 42.00, 7, 'AVAILABLE', 1, 'Skin allergy evaluations, acne treatment plans, and routine screenings.'),
    (6, 7, 6, 'ENT Specialist', 'ENT', 'Room 311', 10, 38.00, 9, 'UNAVAILABLE', 0, 'Sinus, throat, ear infections, and hearing evaluation consultations.');

-- =====================================================================
-- 4. Receptionists (linked 1:1 with users)
-- =====================================================================
INSERT INTO receptionists (id, user_id, department_id, desk_location, shift_label) VALUES
    (1, 8, 1, 'Main Lobby · Desk A', 'Morning (08:00 AM – 04:00 PM)'),
    (2, 9, 2, '1st Floor · Desk B', 'Morning (08:30 AM – 04:30 PM)'),
    (3, 10, 3, '2nd Floor · Wing C Desk', 'Evening (01:00 PM – 08:00 PM)');

-- =====================================================================
-- 5. Patients (4 portal patients + 2 walk-in patients without login accounts)
-- =====================================================================
INSERT INTO patients (id, patient_code, user_id, full_name, phone, email, age, gender, date_of_birth, blood_group, emergency_contact, preferred_department_id) VALUES
    (1, 'PAT-1001', 11, 'Aarav Verma', '+1 555 214 8890', 'patient@demo.mediqueue.local', 32, 'MALE', '1994-05-14', 'O+', 'Priya Verma · +1 555 214 8891', 1),
    (2, 'PAT-1002', 12, 'Ananya Krishnan', '+1 555 201 3382', 'ananya.demo@mediqueue.local', 34, 'FEMALE', '1992-08-21', 'A+', 'Vikram Krishnan · +1 555 201 3399', 1),
    (3, 'PAT-1003', 13, 'Kabir Malhotra', '+1 555 201 5521', 'kabir.demo@mediqueue.local', 58, 'MALE', '1968-02-11', 'B+', 'Ritu Malhotra · +1 555 201 5599', 1),
    (4, 'PAT-1004', 14, 'Meera Nair', '+1 555 201 7743', 'meera.demo@mediqueue.local', 41, 'FEMALE', '1985-11-03', 'AB+', 'Suresh Nair · +1 555 201 7799', 1),
    (5, 'PAT-1005', NULL, 'Aditya Sinha', '+1 555 612 1002', NULL, 35, 'MALE', NULL, NULL, NULL, 2),
    (6, 'PAT-1006', NULL, 'Kavya Shetty', '+1 555 612 4001', NULL, 26, 'FEMALE', NULL, NULL, NULL, 5);

-- =====================================================================
-- 6. Default Doctor Availability (Mon–Fri for Dr. Maya Sharma)
-- =====================================================================
INSERT INTO doctor_availability (doctor_id, day_of_week, morning_start, morning_end, afternoon_start, afternoon_end, slot_duration_minutes, is_working_day) VALUES
    (1, 'MON', '09:00:00', '12:00:00', '13:30:00', '16:30:00', 8, 1),
    (1, 'TUE', '09:00:00', '12:00:00', '13:30:00', '16:30:00', 8, 1),
    (1, 'WED', '09:00:00', '12:00:00', '13:30:00', '16:30:00', 8, 1),
    (1, 'THU', '09:00:00', '12:00:00', '13:30:00', '16:30:00', 8, 1),
    (1, 'FRI', '09:00:00', '12:00:00', '13:30:00', '16:30:00', 8, 1),
    (2, 'MON', '09:00:00', '12:00:00', '13:30:00', '17:00:00', 6, 1),
    (2, 'TUE', '09:00:00', '12:00:00', '13:30:00', '17:00:00', 6, 1),
    (2, 'WED', '09:00:00', '12:00:00', '13:30:00', '17:00:00', 6, 1),
    (2, 'THU', '09:00:00', '12:00:00', '13:30:00', '17:00:00', 6, 1),
    (2, 'FRI', '09:00:00', '12:00:00', '13:30:00', '17:00:00', 6, 1);

-- =====================================================================
-- 7. Daily Queue Counters (matches sample tokens issued today)
-- =====================================================================
INSERT INTO daily_queue_counters (doctor_id, queue_date, last_token) VALUES
    (1, CURDATE(), 25),
    (2, CURDATE(), 12),
    (5, CURDATE(), 10);

-- =====================================================================
-- 8. Sample Appointments (status = SINGLE SOURCE OF TRUTH)
-- =====================================================================
INSERT INTO appointments (id, appointment_code, patient_id, doctor_id, department_id, appointment_date, appointment_time, session_type, visit_type, reason, booking_source, token_number, status, checked_in_at, consultation_started_at, consultation_completed_at, estimated_wait_minutes, actual_wait_minutes, created_by) VALUES
    (1, 'APT-1001', 2, 1, 1, CURDATE(), '09:30:00', 'MORNING', 'Report Review', 'Routine lipid panel and ECG printout review', 'PATIENT_PORTAL', 22, 'COMPLETED', CONCAT(CURDATE(), ' 09:18:00'), CONCAT(CURDATE(), ' 09:28:00'), CONCAT(CURDATE(), ' 09:35:00'), 8, 10, 12),
    (2, 'APT-1002', 3, 1, 1, CURDATE(), '10:00:00', 'MORNING', 'New Consultation', 'Occasional palpitations after brisk walking', 'PATIENT_PORTAL', 23, 'WAITING', CONCAT(CURDATE(), ' 09:47:00'), NULL, NULL, 8, NULL, 13),
    (3, 'APT-1003', 1, 1, 1, CURDATE(), '10:30:00', 'MORNING', 'Follow-up Visit', 'Routine blood pressure check and ECG review', 'PATIENT_PORTAL', 24, 'CHECKED_IN', CONCAT(CURDATE(), ' 10:05:00'), NULL, NULL, 16, NULL, 11),
    (4, 'APT-1004', 4, 1, 1, CURDATE(), '11:00:00', 'MORNING', 'Routine Checkup', 'Annual heart health consultation', 'PATIENT_PORTAL', 25, 'SCHEDULED', NULL, NULL, NULL, 24, NULL, 14),
    (5, 'APT-1005', 5, 2, 2, CURDATE(), '10:00:00', 'MORNING', 'Follow-up Visit', 'Post-viral recovery review (walk-in)', 'WALK_IN', 12, 'WAITING', CONCAT(CURDATE(), ' 09:45:00'), NULL, NULL, 6, NULL, 8),
    (6, 'APT-1006', 6, 5, 5, CURDATE(), '14:00:00', 'AFTERNOON', 'New Consultation', 'Seasonal allergy and skin rash check (walk-in)', 'WALK_IN', 10, 'WAITING', CONCAT(CURDATE(), ' 13:40:00'), NULL, NULL, 7, NULL, 8);

-- =====================================================================
-- 9. Queue Tokens (NO status column — read via appointment.status)
-- =====================================================================
INSERT INTO queue_tokens (appointment_id, patient_id, doctor_id, department_id, queue_date, prefix, token_number, token_display, queue_position, estimated_wait_minutes, completed_at) VALUES
    (1, 2, 1, 1, CURDATE(), 'A', 22, 'A-022', 0, 0, CONCAT(CURDATE(), ' 09:35:00')),
    (2, 3, 1, 1, CURDATE(), 'A', 23, 'A-023', 1, 8, NULL),
    (3, 1, 1, 1, CURDATE(), 'A', 24, 'A-024', 2, 16, NULL),
    (4, 4, 1, 1, CURDATE(), 'A', 25, 'A-025', 3, 24, NULL),
    (5, 5, 2, 2, CURDATE(), 'G', 12, 'G-012', 1, 6, NULL),
    (6, 6, 5, 5, CURDATE(), 'D', 10, 'D-010', 1, 7, NULL);

-- =====================================================================
-- 10. Sample Consultation Record (fictional demo summary)
-- =====================================================================
INSERT INTO consultation_records (appointment_id, doctor_id, patient_id, chief_complaint, observations, diagnosis, prescription_notes, follow_up_recommendation, duration_minutes, is_draft) VALUES
    (1, 1, 2, 'Routine preventive lab panel review (demo).', 'Resting heart rate normal; demo ECG rhythm regular.', 'Preventive screening — no acute concerns noted.', 'No medication prescribed. Hydration and light cardio advised.', 'Annual wellness check in 12 months.', 7, 0);

-- =====================================================================
-- 11. Sample Notifications
-- =====================================================================
INSERT INTO notifications (user_id, appointment_id, type, title, message, is_read) VALUES
    (11, 3, 'QUEUE', 'Token A-024 is queued', 'Check-in confirmed for Dr. Maya Sharma (Room 204).', 0),
    (2, 2, 'CHECKIN', 'Patient waiting · Token A-023', 'Kabir Malhotra checked in and is waiting outside Room 204.', 0),
    (8, 3, 'CHECKIN', 'Patient checked in · Token A-024', 'Aarav Verma is ready in the Cardiology queue.', 0);

-- =====================================================================
-- 12. Sample Audit Log
-- =====================================================================
INSERT INTO audit_logs (actor_user_id, actor_name, category, action, entity_type, entity_id, description) VALUES
    (1, 'Demo Admin', 'SYSTEM', 'Demo Seed Applied', 'SYSTEM', 'V2', 'Seeded fictional departments, staff, patients, and sample appointments via Flyway V2.');

-- =====================================================================
-- 13. Singleton System Settings Row
-- =====================================================================
INSERT INTO system_settings (id, hospital_name, contact_email, contact_phone, address, working_days, opening_time, closing_time, default_consultation_minutes, max_wait_alert_minutes, auto_assign_tokens, enable_email_alerts, enable_sms_alerts, updated_by) VALUES
    (1, 'MediQueue Care Center (Demo)', 'admin@demo.mediqueue.local', '+1 555 800 2400', '420 Wellness Avenue, Suite 100 (Demo Address)', 'MON,TUE,WED,THU,FRI,SAT', '08:00:00', '18:00:00', 10, 30, 1, 1, 1, 1);
