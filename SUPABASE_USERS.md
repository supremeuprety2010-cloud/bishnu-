# Creating Initial Users for BBES

## Step 1: Create Auth Users in Supabase Dashboard

Go to **Supabase Dashboard** → **Authentication** → **Users** → **Add User**

Create these 6 users with the following credentials:

| Email | Password | Role |
|-------|----------|------|
| it@bbes.edu.np | BBES@2024 | IT Administrator |
| principal@bbes.edu.np | BBES@2024 | Principal |
| accountant@bbes.edu.np | BBES@2024 | Accountant |
| teacher@bbes.edu.np | BBES@2024 | Teacher |
| student@bbes.edu.np | BBES@2024 | Student |
| parent@bbes.edu.np | BBES@2024 | Parent |

**Important:** Uncheck "Auto Confirm User" or check it depending on your needs.

---

## Step 2: Get the User IDs

After creating users, go to **Authentication** → **Users** and copy each user's UUID.

You'll see something like:
- it@bbes.edu.np → `a1b2c3d4-e5f6-7890-abcd-ef1234567890`
- etc.

---

## Step 3: Run this SQL (Replace UUIDs with actual values)

```sql
-- ============================================
-- INSERT PROFILE RECORDS
-- Replace the UUIDs below with actual user IDs from Supabase Auth
-- ============================================

-- IT Administrator
INSERT INTO profiles (id, full_name, role, email, phone, address, is_active) VALUES
('REPLACE_WITH_IT_USER_UUID', 'System Administrator', 'it', 'it@bbes.edu.np', '+977-9800000001', 'Birtamod-10, Jhapa', true);

-- Principal
INSERT INTO profiles (id, full_name, role, email, phone, address, is_active) VALUES
('REPLACE_WITH_PRINCIPAL_USER_UUID', 'Mr. Bishnu Prasad Gautam', 'principal', 'principal@bbes.edu.np', '+977-9800000002', 'Birtamod-10, Jhapa', true);

-- Accountant
INSERT INTO profiles (id, full_name, role, email, phone, address, is_active) VALUES
('REPLACE_WITH_ACCOUNTANT_USER_UUID', 'Mrs. Sita Sharma', 'accountant', 'accountant@bbes.edu.np', '+977-9800000003', 'Birtamod-10, Jhapa', true);

-- Teacher (will also need teachers table entry)
INSERT INTO profiles (id, full_name, role, email, phone, address, is_active) VALUES
('REPLACE_WITH_TEACHER_USER_UUID', 'Mr. Ram Kumar Thapa', 'teacher', 'teacher@bbes.edu.np', '+977-9800000004', 'Birtamod-5, Jhapa', true);

-- Parent (will be linked to student)
INSERT INTO profiles (id, full_name, role, email, phone, address, is_active) VALUES
('REPLACE_WITH_PARENT_USER_UUID', 'Mr. Hari Bahadur Rai', 'parent', 'parent@bbes.edu.np', '+977-9800000006', 'Birtamod-8, Jhapa', true);

-- Student (will also need students table entry)
INSERT INTO profiles (id, full_name, role, email, phone, address, is_active) VALUES
('REPLACE_WITH_STUDENT_USER_UUID', 'Anish Rai', 'student', 'student@bbes.edu.np', '+977-9800000005', 'Birtamod-8, Jhapa', true);

-- ============================================
-- INSERT TEACHER RECORD
-- Replace UUIDs accordingly
-- ============================================
INSERT INTO teachers (profile_id, employee_id, subjects, classes_assigned, qualification, joined_date, salary) VALUES
('REPLACE_WITH_TEACHER_USER_UUID', 'BBES-T-001', ARRAY['Mathematics', 'Science'], ARRAY['Class 9', 'Class 10'], 'M.Sc. Mathematics', '2020-04-15', 35000);

-- ============================================
-- INSERT STUDENT RECORD
-- Replace UUIDs accordingly
-- ============================================
INSERT INTO students (profile_id, student_id, class, section, roll_number, date_of_birth, gender, parent_profile_id, blood_group, emergency_contact) VALUES
('REPLACE_WITH_STUDENT_USER_UUID', 'BBES-S-0001', 'Class 10', 'A', 1, '2008-05-15', 'Male', 'REPLACE_WITH_PARENT_USER_UUID', 'B+', '+977-9800000006');
```

---

## Quick Copy-Paste Version

If you want a quick way, here's a template. Just find-replace the UUIDs:

```sql
-- Find and replace these placeholders with real UUIDs:
-- IT_UUID, PRINCIPAL_UUID, ACCOUNTANT_UUID, TEACHER_UUID, STUDENT_UUID, PARENT_UUID

INSERT INTO profiles (id, full_name, role, email, phone, address, is_active) VALUES
('IT_UUID', 'System Administrator', 'it', 'it@bbes.edu.np', '+977-9800000001', 'Birtamod-10, Jhapa', true),
('PRINCIPAL_UUID', 'Mr. Bishnu Prasad Gautam', 'principal', 'principal@bbes.edu.np', '+977-9800000002', 'Birtamod-10, Jhapa', true),
('ACCOUNTANT_UUID', 'Mrs. Sita Sharma', 'accountant', 'accountant@bbes.edu.np', '+977-9800000003', 'Birtamod-10, Jhapa', true),
('TEACHER_UUID', 'Mr. Ram Kumar Thapa', 'teacher', 'teacher@bbes.edu.np', '+977-9800000004', 'Birtamod-5, Jhapa', true),
('PARENT_UUID', 'Mr. Hari Bahadur Rai', 'parent', 'parent@bbes.edu.np', '+977-9800000006', 'Birtamod-8, Jhapa', true),
('STUDENT_UUID', 'Anish Rai', 'student', 'student@bbes.edu.np', '+977-9800000005', 'Birtamod-8, Jhapa', true);

INSERT INTO teachers (profile_id, employee_id, subjects, classes_assigned, qualification, joined_date, salary) VALUES
('TEACHER_UUID', 'BBES-T-001', ARRAY['Mathematics', 'Science'], ARRAY['Class 9', 'Class 10'], 'M.Sc. Mathematics', '2020-04-15', 35000);

INSERT INTO students (profile_id, student_id, class, section, roll_number, date_of_birth, gender, parent_profile_id, blood_group, emergency_contact) VALUES
('STUDENT_UUID', 'BBES-S-0001', 'Class 10', 'A', 1, '2008-05-15', 'Male', 'PARENT_UUID', 'B+', '+977-9800000006');
```

---

## Login Credentials Summary

| Role | Email | Password | Panel URL |
|------|-------|----------|-----------|
| IT Admin | it@bbes.edu.np | BBES@2024 | /#/panels/it |
| Principal | principal@bbes.edu.np | BBES@2024 | /#/panels/principal |
| Accountant | accountant@bbes.edu.np | BBES@2024 | /#/panels/accountant |
| Teacher | teacher@bbes.edu.np | BBES@2024 | /#/panels/teacher |
| Student | student@bbes.edu.np | BBES@2024 | /#/panels/student |
| Parent | parent@bbes.edu.np | BBES@2024 | /#/panels/parent |

---

## Storage Buckets (Optional)

Create these storage buckets in **Supabase Dashboard** → **Storage**:

1. `profile-photos` - Public (for user profile pictures)
2. `homework-attachments` - Public (for homework files)
3. `expense-receipts` - Private (for expense receipt scans)
4. `school-photos` - Public (for website popup images)

---

## Testing the System

1. Go to your website URL
2. Click "Login" button
3. Enter `it@bbes.edu.np` and `BBES@2024`
4. You should be redirected to the IT Panel
5. From IT Panel, you can create more users, manage admissions, etc.
