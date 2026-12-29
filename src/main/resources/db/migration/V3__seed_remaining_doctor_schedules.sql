-- MediQueue Phase 7C Migration V3: Weekly schedules for doctors 3–6.
-- Preserves existing schedules for Dr. Maya Sharma (id=1) and Dr. Arjun Patel (id=2).
-- Does NOT alter doctor availability_status or accepting_appointments flags.

INSERT INTO doctor_availability (doctor_id, day_of_week, morning_start, morning_end, afternoon_start, afternoon_end, slot_duration_minutes, is_working_day)
SELECT * FROM (
    -- Dr. Claire Bennett (id=3, Pediatrics, 10 min)
    SELECT 3 AS doctor_id, 'MON' AS day_of_week, '09:00:00' AS morning_start, '12:30:00' AS morning_end, '14:00:00' AS afternoon_start, '17:00:00' AS afternoon_end, 10 AS slot_duration_minutes, 1 AS is_working_day
    UNION ALL SELECT 3, 'TUE', '09:00:00', '12:30:00', '14:00:00', '17:00:00', 10, 1
    UNION ALL SELECT 3, 'WED', '09:00:00', '12:30:00', '14:00:00', '17:00:00', 10, 1
    UNION ALL SELECT 3, 'THU', '09:00:00', '12:30:00', '14:00:00', '17:00:00', 10, 1
    UNION ALL SELECT 3, 'FRI', '09:00:00', '12:30:00', '14:00:00', '17:00:00', 10, 1
    -- Dr. Daniel Okafor (id=4, Orthopedics, 12 min)
    UNION ALL SELECT 4, 'MON', '09:30:00', '12:30:00', '14:00:00', '17:00:00', 12, 1
    UNION ALL SELECT 4, 'TUE', '09:30:00', '12:30:00', '14:00:00', '17:00:00', 12, 1
    UNION ALL SELECT 4, 'WED', '09:30:00', '12:30:00', '14:00:00', '17:00:00', 12, 1
    UNION ALL SELECT 4, 'THU', '09:30:00', '12:30:00', '14:00:00', '17:00:00', 12, 1
    UNION ALL SELECT 4, 'FRI', '09:30:00', '12:30:00', '14:00:00', '17:00:00', 12, 1
    -- Dr. Nina Kowalski (id=5, Dermatology, 7 min)
    UNION ALL SELECT 5, 'MON', '10:00:00', '13:00:00', '14:30:00', '17:30:00', 7, 1
    UNION ALL SELECT 5, 'TUE', '10:00:00', '13:00:00', '14:30:00', '17:30:00', 7, 1
    UNION ALL SELECT 5, 'WED', '10:00:00', '13:00:00', '14:30:00', '17:30:00', 7, 1
    UNION ALL SELECT 5, 'THU', '10:00:00', '13:00:00', '14:30:00', '17:30:00', 7, 1
    UNION ALL SELECT 5, 'FRI', '10:00:00', '13:00:00', '14:30:00', '17:30:00', 7, 1
    -- Dr. Rohan Mehta (id=6, ENT, 9 min — remains UNAVAILABLE / accepting_appointments=0)
    UNION ALL SELECT 6, 'MON', '09:00:00', '12:00:00', '14:00:00', '16:30:00', 9, 1
    UNION ALL SELECT 6, 'TUE', '09:00:00', '12:00:00', '14:00:00', '16:30:00', 9, 1
    UNION ALL SELECT 6, 'WED', '09:00:00', '12:00:00', '14:00:00', '16:30:00', 9, 1
    UNION ALL SELECT 6, 'THU', '09:00:00', '12:00:00', '14:00:00', '16:30:00', 9, 1
    UNION ALL SELECT 6, 'FRI', '09:00:00', '12:00:00', '14:00:00', '16:30:00', 9, 1
) AS seed
WHERE EXISTS (SELECT 1 FROM doctors d WHERE d.id = seed.doctor_id)
  AND NOT EXISTS (
      SELECT 1 FROM doctor_availability da
      WHERE da.doctor_id = seed.doctor_id
        AND da.day_of_week = seed.day_of_week
  );
