--
-- Complete Production / Live SQL Seed Script
-- Primary Role Login Credentials (11 Roles) + Seeded Intern Accounts (7 Interns)
-- Generated on: 2026-11-30T05:23:15.381Z
--
SET FOREIGN_KEY_CHECKS = 0;

-- Ensure essential auth & profile tables exist in production
CREATE TABLE IF NOT EXISTS `user_credentials` (
  `user_id` char(36) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `password_algo` varchar(30) NOT NULL DEFAULT 'BCRYPT',
  `password_updated_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `failed_login_attempts` int(11) NOT NULL DEFAULT 0,
  `lockout_until` timestamp NULL DEFAULT NULL,
  `requires_password_change` tinyint(1) NOT NULL DEFAULT 0,
  `password_history` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `two_factor_secret` varchar(255) DEFAULT NULL,
  `two_factor_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_uc_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `interns` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `mentor_id` char(36) DEFAULT NULL,
  `college_name` varchar(255) DEFAULT NULL,
  `stipend` decimal(10,2) DEFAULT 0.00,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `project_target` varchar(255) DEFAULT NULL,
  `progress` int(11) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_intern_user` (`user_id`),
  KEY `idx_intern_mentor` (`mentor_id`),
  CONSTRAINT `fk_intern_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- [SUPER_ADMIN] admin@ethiroli.com (Super Administrator)
-- Password: Admin@123 | Portal: /auth/super-admin/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('47954d92-c730-45e6-9f7d-c4b8a1739a25', '723770bf76abc5aa33fdac9e:007bfd6c1ea06885d137d91d39c8b904:466ae9fcdd4f4bdc293b792d71aea1da1051', '$2b$12$W04B1rIMbMGmI6NSvNxbNOiNRtZNzLfYTEB9exhMAVi7aeWbQ0nvm', '03a1c2c0e2e83f0bd4568819:55535701a6c210615022ce119089f327:b1abb89aaf0f9adaa038afe2d99741f8fbf12b', NULL, 'SUPER_ADMIN', 1, '{"department":"Executive Operations","college":null,"seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'SUPER_ADMIN',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('47954d92-c730-45e6-9f7d-c4b8a1739a25', '$2b$12$W04B1rIMbMGmI6NSvNxbNOiNRtZNzLfYTEB9exhMAVi7aeWbQ0nvm', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$W04B1rIMbMGmI6NSvNxbNOiNRtZNzLfYTEB9exhMAVi7aeWbQ0nvm"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);

-- [ADMIN] orgadmin@ethiroli.com (Organization Admin)
-- Password: Admin@123 | Portal: /auth/admin/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('8c4637ee-3e58-4eff-b451-0992f86b4dc5', '096f2daf6bb8534451b7ca22:5a426eb67bb71d3ba91160101a989ee6:aaf0b97e98cf9531b796c4606f1d1d4e2da2755fbf', '$2b$12$irhoBSu9EvKuTnDsyZfk1uIx8bLz9bHkKR6fIwb3AsZ.RT6ae.SDy', '60df2a397b961264b15b7092:6251ede9e846398f4023e435c9993ea2:fe78d3048392b5d7f53c2d67334f33e287ac', NULL, 'ADMIN', 1, '{"department":"Administration","college":null,"seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'ADMIN',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('8c4637ee-3e58-4eff-b451-0992f86b4dc5', '$2b$12$irhoBSu9EvKuTnDsyZfk1uIx8bLz9bHkKR6fIwb3AsZ.RT6ae.SDy', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$irhoBSu9EvKuTnDsyZfk1uIx8bLz9bHkKR6fIwb3AsZ.RT6ae.SDy"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);

-- [HR] hr@ethiroli.com (HR Manager)
-- Password: Hr@123 | Portal: /auth/hr/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('9771acb4-75ae-4fed-a888-e2d0f054f350', '9944bc544d9ea138e00b990d:6752df129577bf9765678576a76d88ab:bc8fe3c3e65985b9bb2f6265dc4696', '$2b$12$ZzrfcpKusTUT5Nm73BcnCOz5ltI2PPnyG9Fq8zns4N6180T6O6dl.', '69a6ef53648be362f0a35996:635da4dc377746b03ff9d239aa939ce3:b5234d1c8d0817f52567', NULL, 'HR', 1, '{"department":"Human Resources","college":null,"seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'HR',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('9771acb4-75ae-4fed-a888-e2d0f054f350', '$2b$12$ZzrfcpKusTUT5Nm73BcnCOz5ltI2PPnyG9Fq8zns4N6180T6O6dl.', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$ZzrfcpKusTUT5Nm73BcnCOz5ltI2PPnyG9Fq8zns4N6180T6O6dl."]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO employees (id, user_id, employee_code, department, designation, date_of_joining)
VALUES ('108b5652-fcb2-4cb5-9b09-34cff49d7dd7', '9771acb4-75ae-4fed-a888-e2d0f054f350', 'EMP-102', 'Human Resources', 'HR Lead & Talent Ops', CURDATE())
ON DUPLICATE KEY UPDATE
  employee_code = VALUES(employee_code),
  department = VALUES(department),
  designation = VALUES(designation);

-- [TUTOR] tutor@ethiroli.com (Verified Senior Instructor)
-- Password: Tutor@123 | Portal: /auth/tutor/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('9504b723-d994-46a8-ab5a-33b95ff8dae0', '45d92b301139716fe1e12085:c1541362580c9ab576eceb378066740f:66c708e6c4fcd9beed740a725af6074af5ae', '$2b$12$XfSWHOsjF4RlLHqEhdL91e4hN3LNNJCisjz.lprx9swQ4CAB2WfiS', 'a9aa48d5e6eabd0cd7dd3004:9663a0c0b689947358970beee43282aa:64c0132e400e3eaa349006cf08f17a391b173a4a17b429969ad6', NULL, 'TUTOR', 1, '{"department":"Academics & Training","college":null,"seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'TUTOR',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('9504b723-d994-46a8-ab5a-33b95ff8dae0', '$2b$12$XfSWHOsjF4RlLHqEhdL91e4hN3LNNJCisjz.lprx9swQ4CAB2WfiS', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$XfSWHOsjF4RlLHqEhdL91e4hN3LNNJCisjz.lprx9swQ4CAB2WfiS"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);

-- [PROJECT_MANAGER] pm@ethiroli.com (Project Manager)
-- Password: Pm@123 | Portal: /auth/pm/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('f80a522f-dcb5-4c7e-b8a0-229ce49294b9', 'ef6bacbe5becc007bb0e63f4:d13f282fb80f2fc3f7ff980299976a69:7cfe6bf14c61ff97ef632a5ad586b5', '$2b$12$7houj.xgeBe94GcMYQb1vO2oYfmYUZt52qerlK72FDOaIqNIXMEtq', 'c7baa1098d5646b23978234e:70a807792438ca7e740481996d269cef:99c27c496d41bdfc3825e77a4ca5cd', NULL, 'PROJECT_MANAGER', 1, '{"department":"Project Delivery","college":null,"seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'PROJECT_MANAGER',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('f80a522f-dcb5-4c7e-b8a0-229ce49294b9', '$2b$12$7houj.xgeBe94GcMYQb1vO2oYfmYUZt52qerlK72FDOaIqNIXMEtq', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$7houj.xgeBe94GcMYQb1vO2oYfmYUZt52qerlK72FDOaIqNIXMEtq"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO employees (id, user_id, employee_code, department, designation, date_of_joining)
VALUES ('a8cf8705-04db-48f3-9426-df01f8ebb116', 'f80a522f-dcb5-4c7e-b8a0-229ce49294b9', 'EMP-103', 'Project Delivery', 'Technical Project Manager', CURDATE())
ON DUPLICATE KEY UPDATE
  employee_code = VALUES(employee_code),
  department = VALUES(department),
  designation = VALUES(designation);

-- [FINANCE] finance@ethiroli.com (Finance Lead)
-- Password: Finance@123 | Portal: /auth/finance/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('baf02915-f77d-4738-a0bf-e338192c344e', 'ba19cdc0a1bb6536e110630f:6b0ba665b60e2c09ee1ad3e4ec04e6f3:30f636551a2175eb0a605471f99b4b2610a1ef9c', '$2b$12$j3Uw.fs4x6CSgjztPB0OOefgaWO2oa8bSzgT.i3R9Wv0ZNQ6HdxCG', 'abb32541f72421df2aede229:032e43775bb9702d2073649f87932105:65005273c284bb93bc54c276', NULL, 'FINANCE', 1, '{"department":"Finance & Accounts","college":null,"seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'FINANCE',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('baf02915-f77d-4738-a0bf-e338192c344e', '$2b$12$j3Uw.fs4x6CSgjztPB0OOefgaWO2oa8bSzgT.i3R9Wv0ZNQ6HdxCG', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$j3Uw.fs4x6CSgjztPB0OOefgaWO2oa8bSzgT.i3R9Wv0ZNQ6HdxCG"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO employees (id, user_id, employee_code, department, designation, date_of_joining)
VALUES ('ca459b7f-cc8c-4079-8d89-5c82e4358e7d', 'baf02915-f77d-4738-a0bf-e338192c344e', 'EMP-104', 'Finance & Accounts', 'Finance & Accounts Specialist', CURDATE())
ON DUPLICATE KEY UPDATE
  employee_code = VALUES(employee_code),
  department = VALUES(department),
  designation = VALUES(designation);

-- [SALES] sales@ethiroli.com (Sales Executive)
-- Password: Sales@123 | Portal: /auth/sales/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('f4905d8e-5273-4902-8bdc-210f939a51ff', '074da5370a0fa5ebc734db45:f074dcf540e2782d681070043af72be5:6be0dd71721e079410bfbf5f4d302193e996', '$2b$12$pg11T1FwU.ouTJekGML8seyCJ23vjrJUd.dbfPVbJMcwi935cXoXq', 'ecfc886dad48255542ce4f96:1bc0672137321671b9c888a7cedcbb9a:a994c21ca21d88e1185ce4b5d1f36d', NULL, 'SALES', 1, '{"department":"Sales & Growth","college":null,"seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'SALES',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('f4905d8e-5273-4902-8bdc-210f939a51ff', '$2b$12$pg11T1FwU.ouTJekGML8seyCJ23vjrJUd.dbfPVbJMcwi935cXoXq', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$pg11T1FwU.ouTJekGML8seyCJ23vjrJUd.dbfPVbJMcwi935cXoXq"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO employees (id, user_id, employee_code, department, designation, date_of_joining)
VALUES ('232b78e5-4430-4976-a1f6-309c0a51480d', 'f4905d8e-5273-4902-8bdc-210f939a51ff', 'EMP-105', 'Sales & Growth', 'Business Development Executive', CURDATE())
ON DUPLICATE KEY UPDATE
  employee_code = VALUES(employee_code),
  department = VALUES(department),
  designation = VALUES(designation);

-- [RECEPTION] reception@ethiroli.com (Front Desk Officer)
-- Password: Reception@123 | Portal: /auth/reception/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('52c900ea-5e1c-4080-b257-6c568f83816d', 'd037976d6b670d8f6aaf7b11:9396e066973ed4993494058131d12dbd:c2af79bef3bbd641f50557da043dacbc45bfc8c8c662', '$2b$12$10UtupbXlmq5LASNRI9X1.P6Tiz461iTHyoICeJibQWk4mgS4dShe', '1277eb4ff26bc33308b6a46e:7974acf4f654e71145c5f710361bbd72:72db9e1fa0deb961550cdc0289b48053acc4', NULL, 'RECEPTION', 1, '{"department":"Front Desk & Operations","college":null,"seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'RECEPTION',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('52c900ea-5e1c-4080-b257-6c568f83816d', '$2b$12$10UtupbXlmq5LASNRI9X1.P6Tiz461iTHyoICeJibQWk4mgS4dShe', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$10UtupbXlmq5LASNRI9X1.P6Tiz461iTHyoICeJibQWk4mgS4dShe"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO employees (id, user_id, employee_code, department, designation, date_of_joining)
VALUES ('abd207f4-e8a8-4c48-9ba5-8a7bb7040625', '52c900ea-5e1c-4080-b257-6c568f83816d', 'EMP-106', 'Front Desk & Operations', 'Front Desk Officer', CURDATE())
ON DUPLICATE KEY UPDATE
  employee_code = VALUES(employee_code),
  department = VALUES(department),
  designation = VALUES(designation);

-- [EMPLOYEE] employee@ethiroli.com (Senior Engineer)
-- Password: Employee@123 | Portal: /auth/employee/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('fa510f7a-8d06-4131-95f6-894cbaa5eef1', 'f705510f6931e0c2bb53a848:e7308017bbb32b6500fd82c3d57211de:c65f172e877a86885a61a754c7068641455ef7d06c', '$2b$12$Lh1q.uZNIWbscJz5pTf2POI/X0GjHzdAx02uEbrsP3hG0v4MCEUc6', '6c75dc9ba6f09fd5fa6b08ed:501ad73d42e2c2cb7a9e914219f61e66:923d846993123bf6a02345b0055d41', NULL, 'EMPLOYEE', 1, '{"department":"Engineering","college":null,"seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'EMPLOYEE',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('fa510f7a-8d06-4131-95f6-894cbaa5eef1', '$2b$12$Lh1q.uZNIWbscJz5pTf2POI/X0GjHzdAx02uEbrsP3hG0v4MCEUc6', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$Lh1q.uZNIWbscJz5pTf2POI/X0GjHzdAx02uEbrsP3hG0v4MCEUc6"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO employees (id, user_id, employee_code, department, designation, date_of_joining)
VALUES ('ce5f5178-48b6-4e26-a371-02c14b291149', 'fa510f7a-8d06-4131-95f6-894cbaa5eef1', 'EMP-101', 'Engineering', 'Senior Full Stack Developer', CURDATE())
ON DUPLICATE KEY UPDATE
  employee_code = VALUES(employee_code),
  department = VALUES(department),
  designation = VALUES(designation);

-- [STUDENT] student@ethiroli.com (Ethiroli Student)
-- Password: Student@123 | Portal: /auth/student/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('679b8b09-f301-49c1-955e-87ab30e2d95d', '7f26bdc38553dd76c68db2d2:a7f4849e71daf368954638a171f32ba5:dcdedb61edc674bc7dc16e6af70406809bbad024', '$2b$12$N/xBrVv4yx6XC6kjhQBuk.AwcuQCG7Mq5iLMHZJCLIq/tEZADY4dK', 'e85b8c0427ba0427e6a1bf9a:401fdce5ffe477570f7fc10859c7d5ca:2446e46daebaefb1eed6bbdf21bf5fdb', NULL, 'STUDENT', 1, '{"department":"Computer Science","college":null,"seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'STUDENT',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('679b8b09-f301-49c1-955e-87ab30e2d95d', '$2b$12$N/xBrVv4yx6XC6kjhQBuk.AwcuQCG7Mq5iLMHZJCLIq/tEZADY4dK', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$N/xBrVv4yx6XC6kjhQBuk.AwcuQCG7Mq5iLMHZJCLIq/tEZADY4dK"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);

-- [INTERN] intern@ethiroli.com (Software Intern)
-- Password: Intern@123 | Portal: /auth/intern/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('9c4a8a20-b83e-493d-b7f7-d41cb2054e4c', '426e057d06ba50fefdedfe04:e0e32b27f2996dce949eb367294983c0:85736ea8d9715e681171175a6ef5359ab4a522', '$2b$12$8dzJzGuV4AsaMvWnOK5yyuRvuSzZjGTJAzA.rvIPUG4ftysNQhnyW', '8e27fab846ed2e9379779b1b:d7504820410170bbaf51ce95f9748add:03436da9b8efaf5388de79310f5e50', NULL, 'INTERN', 1, '{"department":"Software Engineering","college":"Anna University, Chennai","seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'INTERN',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('9c4a8a20-b83e-493d-b7f7-d41cb2054e4c', '$2b$12$8dzJzGuV4AsaMvWnOK5yyuRvuSzZjGTJAzA.rvIPUG4ftysNQhnyW', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$8dzJzGuV4AsaMvWnOK5yyuRvuSzZjGTJAzA.rvIPUG4ftysNQhnyW"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO interns (id, user_id, mentor_id, college_name, stipend, start_date, end_date, project_target, progress)
VALUES ('e1f4df1d-16b3-421f-b418-1af4f3b2cf04', '9c4a8a20-b83e-493d-b7f7-d41cb2054e4c', NULL, 'Anna University, Chennai', 15000, '2026-11-30', '2027-02-28', 'Full Stack Development', 10)
ON DUPLICATE KEY UPDATE
  college_name = VALUES(college_name),
  stipend = VALUES(stipend),
  project_target = VALUES(project_target);

-- [INTERN] gokulrajkumar2006@gmail.com (Gokul Rajkumar)
-- Password: Intern@123 | Portal: /auth/intern/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('acc0d979-9bd7-4420-9ddf-c3ae2a616054', '197c5d15592a43790ea15cb9:58464a31d6fa9a078d848cfe9c6298d2:81fcc97ac695b6bd416d46fd674186e4408062a944ec2d0966b185', '$2b$12$b36iGH7wrUM/J.Bm8q2UyuAcTpYT52G9ELZ5osMejQJh0PMlST0Qe', 'bb74b9027a89f2ef0b00d736:d75fb8777f582c42a90cb16984821573:d7012922531deb6bcde56191d5b9', NULL, 'INTERN', 1, '{"department":"Software Engineering","college":"Anna University","seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'INTERN',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('acc0d979-9bd7-4420-9ddf-c3ae2a616054', '$2b$12$b36iGH7wrUM/J.Bm8q2UyuAcTpYT52G9ELZ5osMejQJh0PMlST0Qe', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$b36iGH7wrUM/J.Bm8q2UyuAcTpYT52G9ELZ5osMejQJh0PMlST0Qe"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO interns (id, user_id, mentor_id, college_name, stipend, start_date, end_date, project_target, progress)
VALUES ('0783c374-4f75-4106-ac01-1173bf2e6b87', 'acc0d979-9bd7-4420-9ddf-c3ae2a616054', NULL, 'Anna University', 15000, '2026-11-30', '2027-02-28', 'Full Stack Development', 10)
ON DUPLICATE KEY UPDATE
  college_name = VALUES(college_name),
  stipend = VALUES(stipend),
  project_target = VALUES(project_target);

-- [INTERN] srinithikumar54@gmail.com (Srinithi Kumar)
-- Password: Intern@123 | Portal: /auth/intern/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('eb45a50a-a35d-4501-9807-2ca681d14bae', 'dce14f3cf7898a7c500f1773:c5ad8c3f21793af14706fdcd6458b555:c89f9a7eaaee849c9aac6f87212068f068ab4b739fe0dceadb', '$2b$12$CqesnIlrrAx1BR6V/qYdJOwQYH/wJfzdMlOY0Vs20WciN7ud.rSvW', '03f0b14a5e63175ea6a6f8b4:01090045e39017e957b1a765da70bdb7:b317de414069531404d056c1f08a', NULL, 'INTERN', 1, '{"department":"Full Stack Development","college":"PSG College of Technology","seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'INTERN',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('eb45a50a-a35d-4501-9807-2ca681d14bae', '$2b$12$CqesnIlrrAx1BR6V/qYdJOwQYH/wJfzdMlOY0Vs20WciN7ud.rSvW', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$CqesnIlrrAx1BR6V/qYdJOwQYH/wJfzdMlOY0Vs20WciN7ud.rSvW"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO interns (id, user_id, mentor_id, college_name, stipend, start_date, end_date, project_target, progress)
VALUES ('d52dc575-89eb-47b7-8dee-d078e32b4d1d', 'eb45a50a-a35d-4501-9807-2ca681d14bae', NULL, 'PSG College of Technology', 15000, '2026-11-30', '2027-02-28', 'Full Stack Development', 10)
ON DUPLICATE KEY UPDATE
  college_name = VALUES(college_name),
  stipend = VALUES(stipend),
  project_target = VALUES(project_target);

-- [INTERN] sloganathan0105@gmail.com (S Loganathan)
-- Password: Intern@123 | Portal: /auth/intern/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('832d1310-5980-4f16-a1fc-49e5e44b3f8e', 'f24dcded34523c67e52cccd7:4800e8130fb046f7b61c06c7038259d7:31cf0687367edd28527b1d3d04b9070aab1379e20326862229', '$2b$12$Pz3BQ8sg3uX.bt6GHTk/L.EC9tlYo9DouNP4Jn/8UCBubBZ8e89Xm', 'f5fbeb00cbdb084021db2cff:98db425703cccd47355fcc1847636a9d:0cf529595bcaf49d1749fbdb', NULL, 'INTERN', 1, '{"department":"Web Applications","college":"Coimbatore Institute of Technology","seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'INTERN',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('832d1310-5980-4f16-a1fc-49e5e44b3f8e', '$2b$12$Pz3BQ8sg3uX.bt6GHTk/L.EC9tlYo9DouNP4Jn/8UCBubBZ8e89Xm', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$Pz3BQ8sg3uX.bt6GHTk/L.EC9tlYo9DouNP4Jn/8UCBubBZ8e89Xm"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO interns (id, user_id, mentor_id, college_name, stipend, start_date, end_date, project_target, progress)
VALUES ('9346deb2-c38b-44c2-91be-9aa49d8c3a29', '832d1310-5980-4f16-a1fc-49e5e44b3f8e', NULL, 'Coimbatore Institute of Technology', 15000, '2026-11-30', '2027-02-28', 'Full Stack Development', 10)
ON DUPLICATE KEY UPDATE
  college_name = VALUES(college_name),
  stipend = VALUES(stipend),
  project_target = VALUES(project_target);

-- [INTERN] stephen862k7@gmail.com (Stephen)
-- Password: Intern@123 | Portal: /auth/intern/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('3330f57f-7ede-4d8f-b0ae-b1ab58276d22', '75a91c45b6b5d1682a950693:54ea8862f948e2ccb29db5fd3793ff5b:be99b92094e7ab860b64acf6b3070b05cc2d502b479b', '$2b$12$FRg76W7Rk1Aa0RMXFCk9tucihEaaz8VXWpAvhNIpaOR5JsSMe.Cw.', '6b402eb09612a23ec0b30ef0:e4b9e0ace2bd330e5974d6887db9ce70:749e7443c47cd1', NULL, 'INTERN', 1, '{"department":"Frontend Engineering","college":"Government College of Technology","seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'INTERN',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('3330f57f-7ede-4d8f-b0ae-b1ab58276d22', '$2b$12$FRg76W7Rk1Aa0RMXFCk9tucihEaaz8VXWpAvhNIpaOR5JsSMe.Cw.', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$FRg76W7Rk1Aa0RMXFCk9tucihEaaz8VXWpAvhNIpaOR5JsSMe.Cw."]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO interns (id, user_id, mentor_id, college_name, stipend, start_date, end_date, project_target, progress)
VALUES ('5121ac0f-1aa4-433d-8758-f5c03ab0619d', '3330f57f-7ede-4d8f-b0ae-b1ab58276d22', NULL, 'Government College of Technology', 15000, '2026-11-30', '2027-02-28', 'Full Stack Development', 10)
ON DUPLICATE KEY UPDATE
  college_name = VALUES(college_name),
  stipend = VALUES(stipend),
  project_target = VALUES(project_target);

-- [INTERN] Barathappu777@gmail.com (Barath Appu)
-- Password: Intern@123 | Portal: /auth/intern/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('edc857cd-8794-4a64-9fc7-643030a25bb3', 'f7972af8ac8555bf6a245a88:f00e23f1ac9d49b7c40045eb81613957:af1b110672a4890abf290beab3ec72ff82d82cdbc72399', '$2b$12$uz/7/eZxuucb32qYWM8.F.O6EGiebL0xvZMgU0y9qDWy6eDFxsyo6', 'a3fd7cb219a7b75575fb6a23:14ccf3f6872c603791f139dc5718bc2b:fd9407e1d30b64ce6dbe3e', NULL, 'INTERN', 1, '{"department":"Backend Engineering","college":"SRM Institute of Science and Technology","seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'INTERN',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('edc857cd-8794-4a64-9fc7-643030a25bb3', '$2b$12$uz/7/eZxuucb32qYWM8.F.O6EGiebL0xvZMgU0y9qDWy6eDFxsyo6', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$uz/7/eZxuucb32qYWM8.F.O6EGiebL0xvZMgU0y9qDWy6eDFxsyo6"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO interns (id, user_id, mentor_id, college_name, stipend, start_date, end_date, project_target, progress)
VALUES ('892db03c-e74b-4fd0-889e-80b2765fd2bd', 'edc857cd-8794-4a64-9fc7-643030a25bb3', NULL, 'SRM Institute of Science and Technology', 15000, '2026-11-30', '2027-02-28', 'Full Stack Development', 10)
ON DUPLICATE KEY UPDATE
  college_name = VALUES(college_name),
  stipend = VALUES(stipend),
  project_target = VALUES(project_target);

-- [INTERN] knandhinivnr@gmail.com (Nandhini K)
-- Password: Intern@123 | Portal: /auth/intern/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('0060139f-547b-4ae8-a75b-26932df81723', '3cb00bec9c3f1a7868692dc2:9b8da535f0e16142df06524a9ea98bc8:4922ef4709cae7006fc932ee0b985384e18a4143a2a0', '$2b$12$c7AKYaRzT91vF/AcJSN1s.asqoFo2AiWPQ2pzGbndKIo5gP5as8zK', 'f7d5c6f617ff902f484b11c7:86aa243f8274e67db02b622ba5aefdb5:006cc052fdecd5d6ffb3', NULL, 'INTERN', 1, '{"department":"Full Stack Web Development","college":"Anna University","seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'INTERN',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('0060139f-547b-4ae8-a75b-26932df81723', '$2b$12$c7AKYaRzT91vF/AcJSN1s.asqoFo2AiWPQ2pzGbndKIo5gP5as8zK', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$c7AKYaRzT91vF/AcJSN1s.asqoFo2AiWPQ2pzGbndKIo5gP5as8zK"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO interns (id, user_id, mentor_id, college_name, stipend, start_date, end_date, project_target, progress)
VALUES ('b812b15c-fb04-4e4d-adce-f8d6ab23d524', '0060139f-547b-4ae8-a75b-26932df81723', NULL, 'Anna University', 15000, '2026-11-30', '2027-02-28', 'Full Stack Development', 10)
ON DUPLICATE KEY UPDATE
  college_name = VALUES(college_name),
  stipend = VALUES(stipend),
  project_target = VALUES(project_target);

-- [INTERN] mathishree008@gmail.com (Mathishree)
-- Password: Intern@123 | Portal: /auth/intern/login
INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences)
VALUES ('6c7dd0d9-2092-4636-ba6d-3c1e0b86700e', 'd3ca4f4dfe0c1ad1f13a1b58:991c75643f547351c8e4eab5677ff36a:4fdbe3a9593c165d7f89675729e7c0f2c8e5f2364e8ce8', '$2b$12$W/7kjvLOtBE0xVQSnwfPo.2FKPqyRps.4iwdnrYpjR33s1sl0sHTy', 'dacfb8c13a3301aa4229c65a:f310bd1a9ffe2d656811cce14e38d3a7:c8aedd99a38045ae3dc8', NULL, 'INTERN', 1, '{"department":"Full Stack Web Development","college":"PSG College of Technology","seeded":true}')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = 'INTERN',
  is_active = 1,
  preferences = VALUES(preferences);
INSERT INTO user_credentials (user_id, password_hash, password_algo, password_updated_at, failed_login_attempts, lockout_until, requires_password_change, password_history)
VALUES ('6c7dd0d9-2092-4636-ba6d-3c1e0b86700e', '$2b$12$W/7kjvLOtBE0xVQSnwfPo.2FKPqyRps.4iwdnrYpjR33s1sl0sHTy', 'BCRYPT', NOW(), 0, NULL, 0, '["$2b$12$W/7kjvLOtBE0xVQSnwfPo.2FKPqyRps.4iwdnrYpjR33s1sl0sHTy"]')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  password_updated_at = NOW(),
  failed_login_attempts = 0,
  lockout_until = NULL,
  requires_password_change = 0,
  password_history = VALUES(password_history);
INSERT INTO interns (id, user_id, mentor_id, college_name, stipend, start_date, end_date, project_target, progress)
VALUES ('afd4b75c-c27e-400f-aa59-4ef9b569ea8a', '6c7dd0d9-2092-4636-ba6d-3c1e0b86700e', NULL, 'PSG College of Technology', 15000, '2026-11-30', '2027-02-28', 'Full Stack Development', 10)
ON DUPLICATE KEY UPDATE
  college_name = VALUES(college_name),
  stipend = VALUES(stipend),
  project_target = VALUES(project_target);

SET FOREIGN_KEY_CHECKS = 1;