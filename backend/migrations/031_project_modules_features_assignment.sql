-- ============================================================================
-- 031_project_modules_features_assignment.sql
--
-- Adds company project modules, module-scoped planning features, module
-- assignment history, and module linkage on `tasks` so one assigned module
-- creates exactly one module-level task for the assigned employee.
-- ============================================================================

CREATE TABLE IF NOT EXISTS project_modules (
  id CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL PRIMARY KEY,
  project_id CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  name VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  description TEXT COLLATE utf8mb4_unicode_ci NULL,
  priority VARCHAR(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MEDIUM',
  deadline DATE NULL,
  status VARCHAR(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PLANNING',
  assigned_to CHAR(36) COLLATE utf8mb4_unicode_ci NULL,
  assignment_task_id CHAR(36) COLLATE utf8mb4_unicode_ci NULL,
  assignment_status VARCHAR(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UNASSIGNED',
  assignment_instructions TEXT COLLATE utf8mb4_unicode_ci NULL,
  assigned_at DATETIME NULL,
  assigned_by CHAR(36) COLLATE utf8mb4_unicode_ci NULL,
  created_by CHAR(36) COLLATE utf8mb4_unicode_ci NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_pm_project (project_id),
  KEY idx_pm_assigned_to (assigned_to),
  UNIQUE KEY uq_pm_assignment_task (assignment_task_id),
  CONSTRAINT fk_pm_project FOREIGN KEY (project_id) REFERENCES student_projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_pm_assigned_to FOREIGN KEY (assigned_to) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_pm_assignment_task FOREIGN KEY (assignment_task_id) REFERENCES tasks (id) ON DELETE SET NULL,
  CONSTRAINT fk_pm_assigned_by FOREIGN KEY (assigned_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_pm_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_features (
  id CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL PRIMARY KEY,
  project_id CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  module_id CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  name VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  description TEXT COLLATE utf8mb4_unicode_ci NULL,
  expected_deliverables TEXT COLLATE utf8mb4_unicode_ci NULL,
  priority VARCHAR(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MEDIUM',
  deadline DATE NULL,
  dependencies TEXT COLLATE utf8mb4_unicode_ci NULL,
  status VARCHAR(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PLANNING',
  created_by CHAR(36) COLLATE utf8mb4_unicode_ci NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_pf_project (project_id),
  KEY idx_pf_module (module_id),
  CONSTRAINT fk_pf_project FOREIGN KEY (project_id) REFERENCES student_projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_pf_module FOREIGN KEY (module_id) REFERENCES project_modules (id) ON DELETE CASCADE,
  CONSTRAINT fk_pf_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_module_assignments (
  id CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL PRIMARY KEY,
  module_id CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  project_id CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  task_id CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  employee_user_id CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  previous_employee_user_id CHAR(36) COLLATE utf8mb4_unicode_ci NULL,
  assigned_by CHAR(36) COLLATE utf8mb4_unicode_ci NULL,
  action_type VARCHAR(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ASSIGNED',
  instructions TEXT COLLATE utf8mb4_unicode_ci NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_pma_module (module_id),
  KEY idx_pma_task (task_id),
  KEY idx_pma_employee (employee_user_id),
  CONSTRAINT fk_pma_module FOREIGN KEY (module_id) REFERENCES project_modules (id) ON DELETE CASCADE,
  CONSTRAINT fk_pma_project FOREIGN KEY (project_id) REFERENCES student_projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_pma_task FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE,
  CONSTRAINT fk_pma_employee FOREIGN KEY (employee_user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_pma_prev_employee FOREIGN KEY (previous_employee_user_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_pma_assigned_by FOREIGN KEY (assigned_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS module_id CHAR(36) COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS module_name VARCHAR(255) COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS module_description TEXT COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS module_features_snapshot JSON NULL DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS assignment_instructions TEXT COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_tasks_module_id ON tasks (module_id);
