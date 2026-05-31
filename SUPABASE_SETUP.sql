-- ============================================
-- BISHNU BHAGAWATI ENGLISH SCHOOL
-- Complete Database Setup Script
-- Run this FIRST in Supabase SQL Editor
-- ============================================
-- NOTE: This script DROPS existing tables.
-- Only run this on a fresh setup.
-- ============================================

-- ============================================
-- STEP 0: AUTO-CONFIRM EMAILS TRIGGER
-- ============================================
-- This ensures users created by IT can log in immediately without checking email
CREATE OR REPLACE FUNCTION public.handle_new_user_confirmed()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE auth.users SET email_confirmed_at = now() WHERE id = NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if trigger exists before creating
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created_confirm') THEN
    CREATE TRIGGER on_auth_user_created_confirm
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_confirmed();
  END IF;
END $$;

-- ============================================
-- STEP 1: DROP ALL EXISTING TABLES (clean slate)
-- ============================================

DROP TABLE IF EXISTS behavior_logs CASCADE;
DROP TABLE IF EXISTS reports CASCADE;
DROP TABLE IF EXISTS homework_submissions CASCADE;
DROP TABLE IF EXISTS homework CASCADE;
DROP TABLE IF EXISTS fee_records CASCADE;
DROP TABLE IF EXISTS fee_structure CASCADE;
DROP TABLE IF EXISTS expenses CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS teachers CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS website_popups CASCADE;
DROP TABLE IF EXISTS admissions CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Drop helper function if exists
DROP FUNCTION IF EXISTS get_user_role();

-- ============================================
-- STEP 2: CREATE ALL TABLES
-- ============================================

CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT NOT NULL,
  role TEXT CHECK (role IN ('it','principal','accountant','teacher','student','parent')) NOT NULL,
  email TEXT UNIQUE,
  phone TEXT,
  address TEXT,
  photo_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles ON DELETE CASCADE NOT NULL UNIQUE,
  student_id TEXT UNIQUE NOT NULL,
  class TEXT NOT NULL,
  section TEXT DEFAULT 'A',
  roll_number INT,
  date_of_birth DATE,
  gender TEXT,
  parent_profile_id UUID REFERENCES profiles,
  admission_date DATE DEFAULT CURRENT_DATE,
  blood_group TEXT,
  emergency_contact TEXT,
  -- Customizable Fees (overrides structure)
  custom_monthly_fee NUMERIC,
  custom_admission_fee NUMERIC,
  bus_fee NUMERIC DEFAULT 0,
  event_fees NUMERIC DEFAULT 0,
  other_additional_fees NUMERIC DEFAULT 0,
  fiscal_year TEXT DEFAULT '2081',
  is_fully_paid BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- For Fiscal Year History
CREATE TABLE fiscal_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students ON DELETE CASCADE,
  fiscal_year TEXT NOT NULL,
  total_due NUMERIC,
  total_paid NUMERIC,
  bad_debt NUMERIC DEFAULT 0,
  class_at_time TEXT,
  archived_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles ON DELETE CASCADE NOT NULL UNIQUE,
  employee_id TEXT UNIQUE NOT NULL,
  subjects TEXT[],
  classes_assigned TEXT[],
  qualification TEXT,
  joined_date DATE DEFAULT CURRENT_DATE,
  salary NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE fee_structure (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year TEXT NOT NULL,
  class TEXT NOT NULL,
  admission_fee NUMERIC DEFAULT 0,
  monthly_fee NUMERIC NOT NULL,
  exam_fee NUMERIC DEFAULT 0,
  other_fee NUMERIC DEFAULT 0,
  total_yearly NUMERIC,
  created_by UUID REFERENCES profiles,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(academic_year, class)
);

CREATE TABLE fee_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students ON DELETE CASCADE NOT NULL,
  academic_year TEXT NOT NULL,
  month TEXT NOT NULL,
  amount_paid NUMERIC NOT NULL,
  payment_date DATE NOT NULL,
  receipt_number TEXT UNIQUE NOT NULL,
  payment_mode TEXT CHECK (payment_mode IN ('cash','online','cheque')) NOT NULL,
  remarks TEXT,
  created_by UUID REFERENCES profiles,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT CHECK (category IN ('salary','maintenance','stationery','utilities','events','other')) NOT NULL,
  amount NUMERIC NOT NULL,
  expense_date DATE NOT NULL,
  payment_mode TEXT CHECK (payment_mode IN ('cash','online')) DEFAULT 'cash',
  receipt_url TEXT,
  added_by UUID REFERENCES profiles,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE homework (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID REFERENCES teachers ON DELETE CASCADE NOT NULL,
  class TEXT NOT NULL,
  subject TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE NOT NULL,
  attachment_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE homework_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  homework_id UUID REFERENCES homework ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES students ON DELETE CASCADE NOT NULL,
  status TEXT CHECK (status IN ('submitted','incomplete','pending')) DEFAULT 'pending',
  submitted_at TIMESTAMPTZ,
  marked_by UUID REFERENCES teachers,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(homework_id, student_id)
);

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students ON DELETE CASCADE NOT NULL,
  teacher_id UUID REFERENCES teachers ON DELETE CASCADE NOT NULL,
  period TEXT CHECK (period IN ('weekly','monthly','term')) NOT NULL,
  subject TEXT NOT NULL,
  marks_obtained NUMERIC,
  total_marks NUMERIC,
  grade TEXT,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE behavior_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students ON DELETE CASCADE NOT NULL,
  teacher_id UUID REFERENCES teachers ON DELETE CASCADE NOT NULL,
  log_date DATE NOT NULL,
  type TEXT CHECK (type IN ('positive','neutral','negative')) NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  target_roles TEXT[],
  sent_by UUID REFERENCES profiles,
  is_read_by UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE website_popups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES profiles,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE admissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_name TEXT NOT NULL,
  dob DATE,
  gender TEXT,
  class_applying TEXT NOT NULL,
  parent_name TEXT NOT NULL,
  parent_phone TEXT NOT NULL,
  parent_email TEXT,
  address TEXT,
  previous_school TEXT,
  status TEXT CHECK (status IN ('pending','reviewed','accepted','rejected')) DEFAULT 'pending',
  remarks TEXT,
  submitted_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- STEP 3: CREATE INDEXES
-- ============================================

CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_active ON profiles(is_active);
CREATE INDEX idx_students_class ON students(class);
CREATE INDEX idx_students_parent ON students(parent_profile_id);
CREATE INDEX idx_teachers_classes ON teachers USING GIN(classes_assigned);
CREATE INDEX idx_fee_records_student ON fee_records(student_id);
CREATE INDEX idx_homework_teacher ON homework(teacher_id);
CREATE INDEX idx_homework_class ON homework(class);
CREATE INDEX idx_hw_sub_homework ON homework_submissions(homework_id);
CREATE INDEX idx_hw_sub_student ON homework_submissions(student_id);
CREATE INDEX idx_reports_student ON reports(student_id);
CREATE INDEX idx_behavior_student ON behavior_logs(student_id);
CREATE INDEX idx_notif_roles ON notifications USING GIN(target_roles);
CREATE INDEX idx_admissions_status ON admissions(status);

-- ============================================
-- STEP 4: ENABLE ROW LEVEL SECURITY
-- ============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_structure ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE homework ENABLE ROW LEVEL SECURITY;
ALTER TABLE homework_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE behavior_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_popups ENABLE ROW LEVEL SECURITY;
ALTER TABLE admissions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 5: CREATE HELPER FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- ============================================
-- STEP 6: ALL RLS POLICIES
-- ============================================

-- PROFILES
CREATE POLICY "p1" ON profiles FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "p2" ON profiles FOR SELECT USING (get_user_role() = 'principal');
CREATE POLICY "p3" ON profiles FOR SELECT USING (get_user_role() = 'accountant');
CREATE POLICY "p4" ON profiles FOR SELECT USING (get_user_role() = 'teacher');
CREATE POLICY "p5" ON profiles FOR SELECT USING (auth.uid() = id);

-- STUDENTS
CREATE POLICY "s1" ON students FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "s2" ON students FOR SELECT USING (get_user_role() = 'principal');
CREATE POLICY "s3" ON students FOR SELECT USING (get_user_role() = 'accountant');
CREATE POLICY "s4" ON students FOR SELECT USING (
  get_user_role() = 'teacher' AND
  class = ANY(SELECT unnest(classes_assigned) FROM teachers WHERE profile_id = auth.uid())
);
CREATE POLICY "s5" ON students FOR SELECT USING (profile_id = auth.uid());
CREATE POLICY "s6" ON students FOR SELECT USING (parent_profile_id = auth.uid());

-- TEACHERS
CREATE POLICY "t1" ON teachers FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "t2" ON teachers FOR SELECT USING (get_user_role() = 'principal');
CREATE POLICY "t3" ON teachers FOR SELECT USING (profile_id = auth.uid());

-- FEE STRUCTURE
CREATE POLICY "fs1" ON fee_structure FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "fs2" ON fee_structure FOR ALL USING (get_user_role() = 'accountant');
CREATE POLICY "fs3" ON fee_structure FOR SELECT USING (get_user_role() = 'principal');
CREATE POLICY "fs4" ON fee_structure FOR SELECT USING (true);

-- FEE RECORDS
CREATE POLICY "fr1" ON fee_records FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "fr2" ON fee_records FOR ALL USING (get_user_role() = 'accountant');
CREATE POLICY "fr3" ON fee_records FOR SELECT USING (get_user_role() = 'principal');
CREATE POLICY "fr4" ON fee_records FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE profile_id = auth.uid())
);
CREATE POLICY "fr5" ON fee_records FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE parent_profile_id = auth.uid())
);

-- EXPENSES
CREATE POLICY "e1" ON expenses FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "e2" ON expenses FOR ALL USING (get_user_role() = 'accountant');
CREATE POLICY "e3" ON expenses FOR SELECT USING (get_user_role() = 'principal');

-- HOMEWORK
CREATE POLICY "h1" ON homework FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "h2" ON homework FOR ALL USING (
  get_user_role() = 'teacher' AND
  teacher_id IN (SELECT id FROM teachers WHERE profile_id = auth.uid())
);
CREATE POLICY "h3" ON homework FOR SELECT USING (get_user_role() = 'principal');
CREATE POLICY "h4" ON homework FOR SELECT USING (
  class IN (SELECT class FROM students WHERE profile_id = auth.uid())
);
CREATE POLICY "h5" ON homework FOR SELECT USING (
  class IN (SELECT class FROM students WHERE parent_profile_id = auth.uid())
);

-- HOMEWORK SUBMISSIONS
CREATE POLICY "hs1" ON homework_submissions FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "hs2" ON homework_submissions FOR ALL USING (
  get_user_role() = 'teacher' AND
  homework_id IN (SELECT h.id FROM homework h JOIN teachers t ON h.teacher_id = t.id WHERE t.profile_id = auth.uid())
);
CREATE POLICY "hs3" ON homework_submissions FOR SELECT USING (get_user_role() = 'principal');
CREATE POLICY "hs4" ON homework_submissions FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE profile_id = auth.uid())
);
CREATE POLICY "hs5" ON homework_submissions FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE parent_profile_id = auth.uid())
);

-- REPORTS
CREATE POLICY "r1" ON reports FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "r2" ON reports FOR ALL USING (
  get_user_role() = 'teacher' AND
  teacher_id IN (SELECT id FROM teachers WHERE profile_id = auth.uid())
);
CREATE POLICY "r3" ON reports FOR SELECT USING (get_user_role() = 'principal');
CREATE POLICY "r4" ON reports FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE profile_id = auth.uid())
);
CREATE POLICY "r5" ON reports FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE parent_profile_id = auth.uid())
);

-- BEHAVIOR LOGS
CREATE POLICY "b1" ON behavior_logs FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "b2" ON behavior_logs FOR ALL USING (
  get_user_role() = 'teacher' AND
  teacher_id IN (SELECT id FROM teachers WHERE profile_id = auth.uid())
);
CREATE POLICY "b3" ON behavior_logs FOR SELECT USING (get_user_role() = 'principal');
CREATE POLICY "b4" ON behavior_logs FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE profile_id = auth.uid())
);
CREATE POLICY "b5" ON behavior_logs FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE parent_profile_id = auth.uid())
);

-- NOTIFICATIONS
CREATE POLICY "n1" ON notifications FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "n2" ON notifications FOR INSERT WITH CHECK (get_user_role() = 'teacher');
CREATE POLICY "n3" ON notifications FOR SELECT USING (
  'all' = ANY(target_roles) OR get_user_role() = ANY(target_roles)
);

-- WEBSITE POPUPS
CREATE POLICY "wp1" ON website_popups FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "wp2" ON website_popups FOR SELECT USING (is_active = true);

-- ADMISSIONS
CREATE POLICY "a1" ON admissions FOR ALL USING (get_user_role() = 'it');
CREATE POLICY "a2" ON admissions FOR SELECT USING (get_user_role() = 'principal');
CREATE POLICY "a3" ON admissions FOR INSERT WITH CHECK (true);

-- ============================================
-- STEP 7: ENABLE REALTIME
-- ============================================

DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE notifications; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE homework_submissions; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE fee_records; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE admissions; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================
-- STEP 8: INSERT FEE STRUCTURE (fresh table, no conflict)
-- ============================================

INSERT INTO fee_structure (academic_year, class, admission_fee, monthly_fee, exam_fee, other_fee, total_yearly) VALUES
('2081', 'Pre-KG',   5000, 2500, 1000,  500, 36500),
('2081', 'KG',       5000, 2800, 1000,  500, 39100),
('2081', 'Class 1',  6000, 3000, 1500,  500, 44000),
('2081', 'Class 2',  6000, 3200, 1500,  500, 46300),
('2081', 'Class 3',  6000, 3400, 1500,  500, 48600),
('2081', 'Class 4',  6000, 3600, 1500,  500, 50900),
('2081', 'Class 5',  6000, 3800, 2000,  500, 54100),
('2081', 'Class 6',  7000, 4000, 2000, 1000, 58000),
('2081', 'Class 7',  7000, 4200, 2000, 1000, 60400),
('2081', 'Class 8',  7000, 4500, 2500, 1000, 64500),
('2081', 'Class 9',  8000, 5000, 3000, 1500, 72500),
('2081', 'Class 10', 8000, 5500, 3500, 2000, 79500);

-- ============================================
-- STEP 9: INSERT WELCOME POPUP
-- ============================================

INSERT INTO website_popups (title, body, is_active) VALUES
('Admissions Open for 2081/82!', 'We are now accepting applications for the Academic Year 2081/82. Secure your child''s future at Bishnu Bhagawati English School. Limited seats available!', true);

-- ============================================
-- STEP 10: INSERT WELCOME NOTIFICATION
-- ============================================

INSERT INTO notifications (title, body, target_roles) VALUES
('Welcome to BBES Management System', 'The new digital school management system is now live. All staff and students can access their respective dashboards.', ARRAY['it','principal','accountant','teacher','student','parent']);

-- ============================================
-- STEP 11: INSERT SAMPLE ADMISSIONS
-- ============================================

INSERT INTO admissions (applicant_name, dob, gender, class_applying, parent_name, parent_phone, parent_email, address, previous_school, status) VALUES
('Priya Sharma',  '2015-03-20', 'Female', 'Class 1', 'Mr. Ramesh Sharma',  '+977-9867543210', 'ramesh.sharma@gmail.com',  'Birtamod-5, Jhapa',  'Little Stars Kindergarten', 'pending'),
('Aayush KC',     '2012-08-15', 'Male',   'Class 4', 'Mrs. Sunita KC',     '+977-9878654321', 'sunita.kc@gmail.com',      'Birtamod-3, Jhapa',  'Sunrise Academy',          'reviewed'),
('Sanjay Limbu',  '2009-11-28', 'Male',   'Class 7', 'Mr. Prakash Limbu',  '+977-9889765432', 'prakash.limbu@gmail.com',  'Damak-2, Jhapa',     'Damak Secondary School',   'pending');

-- ============================================
-- STEP 12: INSERT SAMPLE EXPENSES
-- ============================================

INSERT INTO expenses (title, category, amount, expense_date) VALUES
('Staff Salary - Baisakh',      'salary',      450000, CURRENT_DATE - INTERVAL '60 days'),
('Staff Salary - Jestha',       'salary',      450000, CURRENT_DATE - INTERVAL '30 days'),
('Electricity Bill - Jestha',   'utilities',    25000, CURRENT_DATE - INTERVAL '15 days'),
('Whiteboard Markers and Chalk','stationery',    5000, CURRENT_DATE - INTERVAL '10 days'),
('Building Maintenance',        'maintenance',  35000, CURRENT_DATE - INTERVAL '5 days'),
('Annual Sports Day Expenses',  'events',       50000, CURRENT_DATE - INTERVAL '20 days');

-- ============================================
-- VERIFY
-- ============================================

SELECT 'SETUP COMPLETE' AS status, COUNT(*) AS tables_created
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE';
