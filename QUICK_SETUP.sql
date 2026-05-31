-- ============================================
-- BISHNU BHAGAWATI ENGLISH SCHOOL
-- ALL-IN-ONE SETUP: Creates Auth Users + Data
-- NO DASHBOARD STEPS NEEDED — just run this
-- ============================================
-- PREREQUISITE: Run SUPABASE_SETUP.sql first
-- ============================================

-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$
DECLARE
  v_it_id         UUID := gen_random_uuid();
  v_principal_id  UUID := gen_random_uuid();
  v_accountant_id UUID := gen_random_uuid();
  v_teacher_id    UUID := gen_random_uuid();
  v_parent_id     UUID := gen_random_uuid();
  v_student_id    UUID := gen_random_uuid();
  v_password      TEXT := crypt('BBES@2024', gen_salt('bf'));
  v_teacher_row_id UUID;
  v_student_row_id UUID;
  v_hw_id          UUID;
BEGIN

  -- ==========================================
  -- CLEAN OLD DATA
  -- ==========================================
  DELETE FROM behavior_logs;
  DELETE FROM reports;
  DELETE FROM homework_submissions;
  DELETE FROM homework;
  DELETE FROM fee_records;
  DELETE FROM students;
  DELETE FROM teachers;
  DELETE FROM profiles;

  -- Delete old auth users if they exist from a previous run
  DELETE FROM auth.identities WHERE user_id IN (SELECT id FROM auth.users WHERE email IN ('it@bbes.edu.np','principal@bbes.edu.np','accountant@bbes.edu.np','teacher@bbes.edu.np','parent@bbes.edu.np','student@bbes.edu.np'));
  DELETE FROM auth.users WHERE email IN ('it@bbes.edu.np','principal@bbes.edu.np','accountant@bbes.edu.np','teacher@bbes.edu.np','parent@bbes.edu.np','student@bbes.edu.np');

  RAISE NOTICE 'Old data cleaned.';

  -- ==========================================
  -- CREATE AUTH USERS (auth.users + auth.identities)
  -- ==========================================

  -- IT Admin
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  VALUES (v_it_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'it@bbes.edu.np', v_password, now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (v_it_id, v_it_id, format('{"sub":"%s","email":"it@bbes.edu.np"}', v_it_id)::jsonb, 'email', v_it_id::text, now(), now(), now());

  -- Principal
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  VALUES (v_principal_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'principal@bbes.edu.np', v_password, now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (v_principal_id, v_principal_id, format('{"sub":"%s","email":"principal@bbes.edu.np"}', v_principal_id)::jsonb, 'email', v_principal_id::text, now(), now(), now());

  -- Accountant
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  VALUES (v_accountant_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'accountant@bbes.edu.np', v_password, now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (v_accountant_id, v_accountant_id, format('{"sub":"%s","email":"accountant@bbes.edu.np"}', v_accountant_id)::jsonb, 'email', v_accountant_id::text, now(), now(), now());

  -- Teacher
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  VALUES (v_teacher_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teacher@bbes.edu.np', v_password, now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (v_teacher_id, v_teacher_id, format('{"sub":"%s","email":"teacher@bbes.edu.np"}', v_teacher_id)::jsonb, 'email', v_teacher_id::text, now(), now(), now());

  -- Parent
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  VALUES (v_parent_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'parent@bbes.edu.np', v_password, now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (v_parent_id, v_parent_id, format('{"sub":"%s","email":"parent@bbes.edu.np"}', v_parent_id)::jsonb, 'email', v_parent_id::text, now(), now(), now());

  -- Student
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  VALUES (v_student_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student@bbes.edu.np', v_password, now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (v_student_id, v_student_id, format('{"sub":"%s","email":"student@bbes.edu.np"}', v_student_id)::jsonb, 'email', v_student_id::text, now(), now(), now());

  RAISE NOTICE '6 auth users created.';

  -- ==========================================
  -- INSERT PROFILES
  -- ==========================================
  INSERT INTO profiles (id, full_name, role, email, phone, address, is_active) VALUES
  (v_it_id,         'System Administrator',     'it',         'it@bbes.edu.np',         '+977-23-540001', 'Birtamod-10, Jhapa', true),
  (v_principal_id,  'Mr. Bishnu Prasad Gautam', 'principal',  'principal@bbes.edu.np',  '+977-23-540002', 'Birtamod-10, Jhapa', true),
  (v_accountant_id, 'Mrs. Sita Devi Sharma',    'accountant', 'accountant@bbes.edu.np', '+977-23-540003', 'Birtamod-10, Jhapa', true),
  (v_teacher_id,    'Mr. Ram Kumar Thapa',      'teacher',    'teacher@bbes.edu.np',    '+977-9812345678','Birtamod-5, Jhapa',  true),
  (v_parent_id,     'Mr. Hari Bahadur Rai',     'parent',     'parent@bbes.edu.np',     '+977-9823456789','Birtamod-8, Jhapa',  true),
  (v_student_id,    'Anish Rai',                'student',    'student@bbes.edu.np',    '+977-9834567890','Birtamod-8, Jhapa',  true);

  RAISE NOTICE '6 profiles inserted.';

  -- ==========================================
  -- INSERT TEACHER RECORD
  -- ==========================================
  INSERT INTO teachers (profile_id, employee_id, subjects, classes_assigned, qualification, joined_date, salary)
  VALUES (v_teacher_id, 'BBES-T-001', ARRAY['Mathematics','Science','Opt. Math'], ARRAY['Class 9','Class 10'], 'M.Sc. Mathematics, B.Ed.', '2020-04-15', 45000);

  RAISE NOTICE 'Teacher record inserted.';

  -- ==========================================
  -- INSERT STUDENT (linked to parent)
  -- ==========================================
  INSERT INTO students (profile_id, student_id, class, section, roll_number, date_of_birth, gender, parent_profile_id, admission_date, blood_group, emergency_contact)
  VALUES (v_student_id, 'BBES-S-0001', 'Class 10', 'A', 1, '2008-05-15', 'Male', v_parent_id, '2018-04-10', 'B+', '+977-9823456789');

  RAISE NOTICE 'Student record inserted and linked to parent.';

  -- ==========================================
  -- GET TABLE ROW IDs
  -- ==========================================
  SELECT id INTO v_teacher_row_id FROM teachers WHERE employee_id = 'BBES-T-001';
  SELECT id INTO v_student_row_id FROM students WHERE student_id = 'BBES-S-0001';

  -- ==========================================
  -- HOMEWORK 1: Pending
  -- ==========================================
  INSERT INTO homework (teacher_id, class, subject, title, description, due_date)
  VALUES (v_teacher_row_id, 'Class 10', 'Mathematics', 'Chapter 5: Quadratic Equations',
          'Complete exercises 5.1, 5.2, and 5.3. Show all working steps.', CURRENT_DATE + 3)
  RETURNING id INTO v_hw_id;

  INSERT INTO homework_submissions (homework_id, student_id, status)
  VALUES (v_hw_id, v_student_row_id, 'pending');

  -- ==========================================
  -- HOMEWORK 2: Pending
  -- ==========================================
  INSERT INTO homework (teacher_id, class, subject, title, description, due_date)
  VALUES (v_teacher_row_id, 'Class 10', 'Science', 'Lab Report: Chemical Reactions',
          'Write a detailed lab report on the experiment conducted in class.', CURRENT_DATE + 5)
  RETURNING id INTO v_hw_id;

  INSERT INTO homework_submissions (homework_id, student_id, status)
  VALUES (v_hw_id, v_student_row_id, 'pending');

  -- ==========================================
  -- HOMEWORK 3: Already Submitted
  -- ==========================================
  INSERT INTO homework (teacher_id, class, subject, title, description, due_date)
  VALUES (v_teacher_row_id, 'Class 10', 'Mathematics', 'Chapter 4: Trigonometry Review',
          'Complete the review worksheet.', CURRENT_DATE - 2)
  RETURNING id INTO v_hw_id;

  INSERT INTO homework_submissions (homework_id, student_id, status, submitted_at, remarks)
  VALUES (v_hw_id, v_student_row_id, 'submitted', now() - INTERVAL '3 days', 'Well done!');

  RAISE NOTICE '3 homework assignments created.';

  -- ==========================================
  -- REPORTS
  -- ==========================================
  INSERT INTO reports (student_id, teacher_id, period, subject, marks_obtained, total_marks, grade, remarks) VALUES
  (v_student_row_id, v_teacher_row_id, 'term',    'Mathematics', 85, 100, 'A',  'Excellent performance in algebra'),
  (v_student_row_id, v_teacher_row_id, 'term',    'Science',     78, 100, 'B+', 'Good understanding of concepts'),
  (v_student_row_id, v_teacher_row_id, 'monthly', 'Mathematics', 42,  50, 'A',  'Keep up the good work'),
  (v_student_row_id, v_teacher_row_id, 'monthly', 'Science',     38,  50, 'B+', 'Needs more practice in practicals'),
  (v_student_row_id, v_teacher_row_id, 'weekly',  'Mathematics', 18,  20, 'A+', 'Perfect score on quiz');

  RAISE NOTICE '5 report cards created.';

  -- ==========================================
  -- BEHAVIOR LOGS
  -- ==========================================
  INSERT INTO behavior_logs (student_id, teacher_id, log_date, type, description) VALUES
  (v_student_row_id, v_teacher_row_id, CURRENT_DATE - 5,  'positive', 'Helped classmates during group activity'),
  (v_student_row_id, v_teacher_row_id, CURRENT_DATE - 10, 'positive', 'Outstanding presentation in science class'),
  (v_student_row_id, v_teacher_row_id, CURRENT_DATE - 15, 'neutral',  'Needs to participate more in class discussions');

  RAISE NOTICE '3 behavior logs created.';

  -- ==========================================
  -- FEE PAYMENTS
  -- ==========================================
  INSERT INTO fee_records (student_id, academic_year, month, amount_paid, payment_date, receipt_number, payment_mode, remarks, created_by) VALUES
  (v_student_row_id, '2081', 'Baisakh', 5500, CURRENT_DATE - 60, 'BBES-2081-00001', 'cash',   'Monthly fee',           v_accountant_id),
  (v_student_row_id, '2081', 'Jestha',  5500, CURRENT_DATE - 30, 'BBES-2081-00002', 'cash',   'Monthly fee',           v_accountant_id),
  (v_student_row_id, '2081', 'Ashadh',  5500, CURRENT_DATE,      'BBES-2081-00003', 'online', 'Monthly fee via eSewa', v_accountant_id);

  RAISE NOTICE '3 fee payments recorded.';

  -- ==========================================
  -- DONE
  -- ==========================================
  RAISE NOTICE '';
  RAISE NOTICE '==========================================';
  RAISE NOTICE '  ALL DONE! Setup complete.';
  RAISE NOTICE '==========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'LOGIN CREDENTIALS (all use password: BBES@2024)';
  RAISE NOTICE '';
  RAISE NOTICE '  it@bbes.edu.np         → IT Panel';
  RAISE NOTICE '  principal@bbes.edu.np  → Principal Panel';
  RAISE NOTICE '  accountant@bbes.edu.np → Accountant Panel';
  RAISE NOTICE '  teacher@bbes.edu.np    → Teacher Panel';
  RAISE NOTICE '  student@bbes.edu.np    → Student Panel';
  RAISE NOTICE '  parent@bbes.edu.np     → Parent Panel';
  RAISE NOTICE '';

END $$;

-- ==========================================
-- VERIFY
-- ==========================================
SELECT full_name, role, email, is_active FROM profiles
ORDER BY CASE role WHEN 'it' THEN 1 WHEN 'principal' THEN 2 WHEN 'accountant' THEN 3
                   WHEN 'teacher' THEN 4 WHEN 'parent' THEN 5 WHEN 'student' THEN 6 END;
