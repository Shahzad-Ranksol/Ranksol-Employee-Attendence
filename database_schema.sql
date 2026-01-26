-- Nimble Attendance Database Schema for Neon.tech
-- Copy and paste this entire script in Neon SQL Editor

-- =============================================
-- 1. CREATE TABLES
-- =============================================

-- Employees table
CREATE TABLE IF NOT EXISTS employees (
    id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    position TEXT NOT NULL,
    phone TEXT NOT NULL,
    is_admin BOOLEAN NOT NULL DEFAULT false,
    pin TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Attendance records table
CREATE TABLE IF NOT EXISTS attendance_records (
    id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    employee_id VARCHAR(255) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    check_in_time TIMESTAMP NOT NULL,
    check_out_time TIMESTAMP,
    date DATE NOT NULL,
    is_work_from_home BOOLEAN NOT NULL DEFAULT false,
    latitude REAL,
    longitude REAL
);

-- Leave requests table
CREATE TABLE IF NOT EXISTS leave_requests (
    id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    employee_id VARCHAR(255) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    request_date DATE NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    leave_type TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    admin_notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- WFH (Work From Home) requests table
CREATE TABLE IF NOT EXISTS wfh_requests (
    id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    employee_id VARCHAR(255) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    request_date DATE NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    admin_notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Office settings table
CREATE TABLE IF NOT EXISTS office_settings (
    id VARCHAR(255) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    radius REAL NOT NULL DEFAULT 100
);

-- =============================================
-- 2. CREATE INDEXES FOR PERFORMANCE
-- =============================================

CREATE INDEX IF NOT EXISTS idx_attendance_employee ON attendance_records(employee_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance_records(date);
CREATE INDEX IF NOT EXISTS idx_leave_employee ON leave_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_wfh_employee ON wfh_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_wfh_status ON wfh_requests(status);

-- =============================================
-- 3. INSERT SAMPLE DATA
-- =============================================

-- Admin user (email: admin@ranksol.com, PIN: 2026)
INSERT INTO employees (id, name, email, position, phone, is_admin, pin, created_at)
VALUES 
    ('admin-001', 'Admin User', 'admin@ranksol.com', 'HR Manager', '555-0100', true, '2026', NOW())
ON CONFLICT (email) DO NOTHING;

-- Sample employees
INSERT INTO employees (id, name, email, position, phone, is_admin, pin, created_at)
VALUES 
    ('emp-001', 'John Smith', 'john.smith@ranksol.com', 'Software Developer', '555-0101', false, '1234', NOW()),
    ('emp-002', 'Sarah Johnson', 'sarah.johnson@ranksol.com', 'UI/UX Designer', '555-0102', false, '1234', NOW()),
    ('emp-003', 'Michael Brown', 'michael.brown@ranksol.com', 'Project Manager', '555-0103', false, '1234', NOW()),
    ('emp-004', 'Emily Davis', 'emily.davis@ranksol.com', 'QA Engineer', '555-0104', false, '1234', NOW()),
    ('emp-005', 'David Wilson', 'david.wilson@ranksol.com', 'DevOps Engineer', '555-0105', false, '1234', NOW())
ON CONFLICT (email) DO NOTHING;

-- Default office settings (set latitude/longitude to your office location)
INSERT INTO office_settings (id, name, latitude, longitude, radius)
VALUES 
    ('office-001', 'Main Office', 0, 0, 100)
ON CONFLICT DO NOTHING;

-- Sample attendance records for today
INSERT INTO attendance_records (employee_id, check_in_time, check_out_time, date, is_work_from_home, latitude, longitude)
VALUES 
    ('emp-001', NOW() - INTERVAL '4 hours', NOW() - INTERVAL '1 hour', CURRENT_DATE, false, 0, 0),
    ('emp-002', NOW() - INTERVAL '5 hours', NULL, CURRENT_DATE, false, 0, 0),
    ('emp-003', NOW() - INTERVAL '3 hours', NOW(), CURRENT_DATE, true, NULL, NULL);

-- Sample leave requests
INSERT INTO leave_requests (employee_id, request_date, start_date, end_date, leave_type, reason, status, created_at)
VALUES 
    ('emp-001', CURRENT_DATE, CURRENT_DATE + INTERVAL '7 days', CURRENT_DATE + INTERVAL '9 days', 'vacation', 'Family vacation', 'pending', NOW()),
    ('emp-002', CURRENT_DATE - INTERVAL '3 days', CURRENT_DATE + INTERVAL '1 day', CURRENT_DATE + INTERVAL '1 day', 'sick', 'Doctor appointment', 'approved', NOW()),
    ('emp-004', CURRENT_DATE - INTERVAL '5 days', CURRENT_DATE + INTERVAL '14 days', CURRENT_DATE + INTERVAL '21 days', 'personal', 'Personal matters', 'pending', NOW());

-- Sample WFH requests
INSERT INTO wfh_requests (employee_id, request_date, start_date, end_date, reason, status, created_at)
VALUES 
    ('emp-001', CURRENT_DATE, CURRENT_DATE + INTERVAL '2 days', CURRENT_DATE + INTERVAL '2 days', 'Internet installation at home', 'approved', NOW()),
    ('emp-003', CURRENT_DATE, CURRENT_DATE + INTERVAL '3 days', CURRENT_DATE + INTERVAL '5 days', 'Child care needs', 'pending', NOW());

-- =============================================
-- DONE! Your database is ready.
-- =============================================

-- To verify tables were created:
-- SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';

-- To see all employees:
-- SELECT * FROM employees;
