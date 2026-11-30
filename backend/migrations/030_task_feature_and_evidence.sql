-- ============================================================================
-- 030_task_feature_and_evidence.sql
--
-- Adds feature association, manager-defined expected deliverables, and
-- structured work submission evidence fields to `tasks`.
-- Preserves existing `tasks.status` enum values for backward compatibility.
-- ============================================================================

ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS feature_id VARCHAR(64) NULL DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS feature_name VARCHAR(255) NULL DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS expected_deliverables TEXT NULL DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS submission_evidence JSON NULL DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_tasks_feature_id ON tasks (feature_id);
