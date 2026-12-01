import crypto from 'crypto';
import pool from '../config/database.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { success } from '../utils/response.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { createNotification } from './notificationController.js';
import { broadcastToUser } from '../services/socketService.js';
import { assertManagerTargetInScope } from './organizationController.js';
import {
  assertProjectAccess,
  assertProjectManager,
  getProject,
  logProjectActivity,
  parseAssignedIds,
  recomputeProjectProgress,
  safeName
} from '../services/companyProjectService.js';

const ALLOWED_PRIORITIES = new Set(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
const MODULE_STATUS_MAP = {
  PLANNING: 'PLANNING',
  PLANNED: 'PLANNING',
  'IN PROGRESS': 'IN_PROGRESS',
  IN_PROGRESS: 'IN_PROGRESS',
  'ON HOLD': 'ON_HOLD',
  ON_HOLD: 'ON_HOLD',
  COMPLETED: 'COMPLETED'
};
const FEATURE_STATUS_MAP = {
  PLANNING: 'PLANNING',
  PLANNED: 'PLANNING',
  'IN PROGRESS': 'IN_PROGRESS',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED'
};

const normalizePriority = (val) => {
  const upper = String(val || 'MEDIUM').trim().toUpperCase();
  return ALLOWED_PRIORITIES.has(upper) ? upper : 'MEDIUM';
};

const toDateStr = (val) => {
  if (!val) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
};

const deriveAssignmentStatus = (mod) => {
  if (!mod.assignment_task_id) return 'UNASSIGNED';
  const taskStatus = String(mod.task_status || 'PENDING').toUpperCase();
  const rejCount = Number(mod.task_rejection_count || 0);
  if (taskStatus === 'COMPLETED') return 'APPROVED';
  if (taskStatus === 'UNDER_REVIEW') return 'SUBMITTED';
  if (taskStatus === 'IN_PROGRESS' && rejCount > 0) return 'CHANGES_REQUESTED';
  if (taskStatus === 'IN_PROGRESS') return 'IN_PROGRESS';
  return 'ASSIGNED';
};

const buildFeaturesSnapshot = (features) =>
  features.map((f) => ({
    id: f.id,
    name: f.name,
    description: f.description || '',
    expected_deliverables: f.expected_deliverables || '',
    priority: f.priority || 'MEDIUM',
    deadline: f.deadline ? String(f.deadline).slice(0, 10) : null,
    dependencies: f.dependencies || '',
    status: f.status || 'PLANNING'
  }));

const buildExpectedDeliverablesText = (features, fallback = null) => {
  const lines = features
    .map((f) => {
      const deliv = String(f.expected_deliverables || '').trim();
      return deliv ? `${f.name}: ${deliv}` : f.name;
    })
    .filter(Boolean);
  return lines.length > 0 ? lines.join('\n') : fallback;
};

const syncAssignedModuleTaskFeatures = async (connection, moduleId) => {
  const [[mod]] = await connection.execute(
    'SELECT id, assignment_task_id FROM project_modules WHERE id = ? LIMIT 1',
    [moduleId]
  );
  if (!mod?.assignment_task_id) return;
  const [features] = await connection.execute(
    'SELECT * FROM project_features WHERE module_id = ? ORDER BY created_at ASC',
    [moduleId]
  );
  const snapshot = buildFeaturesSnapshot(features);
  const deliverables = buildExpectedDeliverablesText(features, null);
  await connection.execute(
    'UPDATE tasks SET module_features_snapshot = ?, expected_deliverables = COALESCE(?, expected_deliverables) WHERE id = ?',
    [JSON.stringify(snapshot), deliverables, mod.assignment_task_id]
  );
};

export const listProjectModules = asyncHandler(async (req, res) => {
  const project = await getProject(req.params.id);
  await assertProjectAccess(req.user, project);

  const [moduleRows] = await pool.execute(
    `SELECT pm.*,
            u.full_name AS assigned_to_name,
            u.email AS assigned_to_email,
            t.status AS task_status,
            t.progress_percent AS task_progress_percent,
            t.due_date AS task_due_date,
            t.submitted_at AS task_submitted_at,
            t.reviewed_at AS task_reviewed_at,
            t.review_note AS task_review_note,
            t.rejection_count AS task_rejection_count
       FROM project_modules pm
       LEFT JOIN users u ON u.id = pm.assigned_to
       LEFT JOIN tasks t ON t.id = pm.assignment_task_id
      WHERE pm.project_id = ?
      ORDER BY pm.created_at ASC`,
    [project.id]
  );

  const [featureRows] = await pool.execute(
    'SELECT * FROM project_features WHERE project_id = ? ORDER BY created_at ASC',
    [project.id]
  );

  const featuresByModule = new Map();
  for (const feat of featureRows) {
    if (!featuresByModule.has(feat.module_id)) featuresByModule.set(feat.module_id, []);
    featuresByModule.get(feat.module_id).push(feat);
  }

  const modules = moduleRows.map((row) => {
    const modFeatures = featuresByModule.get(row.id) || [];
    return {
      ...row,
      assigned_to_name: row.assigned_to_name ? safeName(row.assigned_to_name, 'Assigned employee') : null,
      assigned_to_email: row.assigned_to_email ? safeName(row.assigned_to_email, null) : null,
      assignment_status: deriveAssignmentStatus(row),
      progress_percent: row.assignment_task_id ? Number(row.task_progress_percent ?? 0) : 0,
      feature_count: modFeatures.length,
      features: modFeatures
    };
  });

  return success(res, 200, modules);
});

export const createProjectModule = asyncHandler(async (req, res) => {
  const project = await getProject(req.params.id);
  if (!project) throw new NotFoundError('Project not found');
  assertProjectManager(req.user, project);

  const name = String(req.body.name || '').trim();
  if (!name) throw new ValidationError('Module name is required.');

  const description = String(req.body.description || '').trim() || null;
  const priority = normalizePriority(req.body.priority);
  const deadline = req.body.deadline ? String(req.body.deadline).slice(0, 10) : null;
  const rawStatus = String(req.body.status || 'PLANNING').trim().toUpperCase();
  const status = MODULE_STATUS_MAP[rawStatus] || 'PLANNING';
  const employeeUserId = String(req.body.employee_user_id || req.body.assigned_to || '').trim() || null;
  const instructions = String(req.body.assignment_instructions || req.body.instructions || '').trim() || null;

  let assignee = null;
  if (employeeUserId) {
    if (req.user.role === 'PROJECT_MANAGER') {
      await assertManagerTargetInScope(req.user.id, employeeUserId);
    }
    const [[found]] = await pool.execute(
      `SELECT u.id, u.full_name, u.role, u.is_active
         FROM users u
        WHERE u.id = ? AND u.is_active = 1 AND u.role IN ('EMPLOYEE', 'INTERN')
          AND (EXISTS (SELECT 1 FROM employees e WHERE e.user_id = u.id)
               OR EXISTS (SELECT 1 FROM interns i WHERE i.user_id = u.id))
        LIMIT 1`,
      [employeeUserId]
    );
    if (!found) throw new ValidationError('Selected user must be an active HR-created employee or intern.');
    assignee = found;
  }

  const id = crypto.randomUUID();
  const taskId = employeeUserId ? crypto.randomUUID() : null;
  const taskDueDate = toDateStr(deadline)
    || toDateStr(project.expected_end_date)
    || toDateStr(project.due_date)
    || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Insert module first (assignment_task_id set to NULL initially so FK order is valid, then updated after task insert)
    await connection.execute(
      `INSERT INTO project_modules
         (id, project_id, name, description, priority, deadline, status,
          assigned_to, assignment_status, assignment_instructions, assigned_at, assigned_by, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        project.id,
        name,
        description,
        priority,
        deadline,
        employeeUserId && status === 'PLANNING' ? 'IN_PROGRESS' : status,
        employeeUserId,
        employeeUserId ? 'ASSIGNED' : 'UNASSIGNED',
        instructions,
        employeeUserId ? new Date() : null,
        employeeUserId ? req.user.id : null,
        req.user.id
      ]
    );

    if (employeeUserId && taskId) {
      await connection.execute(
        `INSERT INTO tasks
           (id, description, due_date, status, assigned_to, project_id, priority, created_by,
            module_id, module_name, module_description, module_features_snapshot, expected_deliverables, assignment_instructions)
         VALUES (?, ?, ?, 'PENDING', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          taskId,
          name,
          taskDueDate,
          employeeUserId,
          project.id,
          priority,
          req.user.id,
          id,
          name,
          description,
          JSON.stringify([]),
          description || name,
          instructions
        ]
      );

      await connection.execute(
        'UPDATE project_modules SET assignment_task_id = ? WHERE id = ?',
        [taskId, id]
      );

      await connection.execute(
        `INSERT INTO task_history (task_id, actor_user_id, event_type, from_status, to_status, note)
         VALUES (?, ?, 'TASK_CREATED', NULL, 'PENDING', ?)`,
        [taskId, req.user.id, `Module task assigned: ${name}`]
      );

      await connection.execute(
        `INSERT INTO project_module_assignments
           (id, module_id, project_id, task_id, employee_user_id, previous_employee_user_id, assigned_by, action_type, instructions, is_active)
         VALUES (?, ?, ?, ?, ?, NULL, ?, 'ASSIGNED', ?, 1)`,
        [crypto.randomUUID(), id, project.id, taskId, employeeUserId, req.user.id, instructions]
      );

      const teamIds = parseAssignedIds(project.assigned_user_ids);
      if (!teamIds.includes(employeeUserId)) {
        teamIds.push(employeeUserId);
        await connection.execute(
          'UPDATE student_projects SET assigned_user_ids = ? WHERE id = ?',
          [JSON.stringify(teamIds), project.id]
        );
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  await logProjectActivity(project.id, req.user.id, 'MODULE_CREATED', `Module created: ${name}`, { moduleId: id });
  if (employeeUserId && taskId && assignee) {
    broadcastToUser(employeeUserId, 'task_assigned', { id: taskId, description: name, module_id: id });
    await createNotification(
      employeeUserId,
      'TASK_ASSIGNED',
      'New module assigned',
      `Module "${name}" in project "${project.name}" has been assigned to you.`,
      'TASK',
      taskId,
      { senderUserId: req.user.id, actionUrl: `/app/employee/tasks/${taskId}`, projectId: project.id, taskId }
    );
    await logProjectActivity(
      project.id,
      req.user.id,
      'MODULE_ASSIGNED',
      `Module "${name}" assigned to ${safeName(assignee.full_name, 'employee')}`,
      { moduleId: id, taskId, employeeUserId }
    );
  }
  await recomputeProjectProgress(project.id);

  const [[created]] = await pool.execute('SELECT * FROM project_modules WHERE id = ? LIMIT 1', [id]);
  return success(
    res,
    201,
    {
      ...created,
      assigned_to_name: assignee ? safeName(assignee.full_name, 'Assigned employee') : null,
      features: [],
      feature_count: 0,
      progress_percent: 0
    },
    employeeUserId ? 'Module created and assigned' : 'Module created'
  );
});

export const updateProjectModule = asyncHandler(async (req, res) => {
  const project = await getProject(req.params.id);
  if (!project) throw new NotFoundError('Project not found');
  assertProjectManager(req.user, project);

  const [[existing]] = await pool.execute(
    'SELECT * FROM project_modules WHERE id = ? AND project_id = ? LIMIT 1',
    [req.params.moduleId, project.id]
  );
  if (!existing) throw new NotFoundError('Module not found in this project');

  const name = req.body.name !== undefined ? String(req.body.name || '').trim() : existing.name;
  if (!name) throw new ValidationError('Module name is required.');
  const description = req.body.description !== undefined ? (String(req.body.description || '').trim() || null) : existing.description;
  const priority = req.body.priority !== undefined ? normalizePriority(req.body.priority) : existing.priority;
  const deadline = req.body.deadline !== undefined ? (req.body.deadline ? String(req.body.deadline).slice(0, 10) : null) : existing.deadline;
  const rawStatus = req.body.status !== undefined ? String(req.body.status || '').trim().toUpperCase() : existing.status;
  const status = MODULE_STATUS_MAP[rawStatus] || existing.status;

  await pool.execute(
    `UPDATE project_modules
        SET name = ?, description = ?, priority = ?, deadline = ?, status = ?
      WHERE id = ? AND project_id = ?`,
    [name, description, priority, deadline, status, existing.id, project.id]
  );

  if (existing.assignment_task_id) {
    await pool.execute(
      `UPDATE tasks
          SET description = ?, module_name = ?, module_description = ?, priority = ?,
              due_date = COALESCE(?, due_date)
        WHERE id = ?`,
      [name, name, description, priority, deadline, existing.assignment_task_id]
    );
  }

  await logProjectActivity(project.id, req.user.id, 'MODULE_UPDATED', `Module updated: ${name}`, { moduleId: existing.id });
  const [[updated]] = await pool.execute('SELECT * FROM project_modules WHERE id = ? LIMIT 1', [existing.id]);
  return success(res, 200, updated, 'Module updated');
});

export const listProjectFeatures = asyncHandler(async (req, res) => {
  const project = await getProject(req.params.id);
  await assertProjectAccess(req.user, project);

  const params = [project.id];
  let sql = `
    SELECT pf.*, pm.name AS module_name
      FROM project_features pf
      JOIN project_modules pm ON pm.id = pf.module_id
     WHERE pf.project_id = ?`;
  if (req.query.module_id) {
    sql += ' AND pf.module_id = ?';
    params.push(req.query.module_id);
  }
  sql += ' ORDER BY pf.created_at ASC';

  const [rows] = await pool.execute(sql, params);
  return success(res, 200, rows);
});

export const createModuleFeature = asyncHandler(async (req, res) => {
  const project = await getProject(req.params.id);
  if (!project) throw new NotFoundError('Project not found');
  assertProjectManager(req.user, project);

  const [[mod]] = await pool.execute(
    'SELECT * FROM project_modules WHERE id = ? AND project_id = ? LIMIT 1',
    [req.params.moduleId, project.id]
  );
  if (!mod) throw new NotFoundError('Module not found in this project');

  const name = String(req.body.name || '').trim();
  if (!name) throw new ValidationError('Feature name is required.');

  const description = String(req.body.description || '').trim() || null;
  const expectedDeliverables = String(req.body.expected_deliverables || '').trim() || null;
  const priority = normalizePriority(req.body.priority);
  const deadline = req.body.deadline ? String(req.body.deadline).slice(0, 10) : null;
  const dependencies = String(req.body.dependencies || '').trim() || null;
  const rawStatus = String(req.body.status || 'PLANNING').trim().toUpperCase();
  const status = FEATURE_STATUS_MAP[rawStatus] || 'PLANNING';
  const id = crypto.randomUUID();

  await pool.execute(
    `INSERT INTO project_features
       (id, project_id, module_id, name, description, expected_deliverables, priority, deadline, dependencies, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, project.id, mod.id, name, description, expectedDeliverables, priority, deadline, dependencies, status, req.user.id]
  );

  await syncAssignedModuleTaskFeatures(pool, mod.id);
  await logProjectActivity(project.id, req.user.id, 'FEATURE_CREATED', `Feature added to ${mod.name}: ${name}`, {
    moduleId: mod.id,
    featureId: id
  });

  const [[created]] = await pool.execute(
    `SELECT pf.*, pm.name AS module_name
       FROM project_features pf
       JOIN project_modules pm ON pm.id = pf.module_id
      WHERE pf.id = ? LIMIT 1`,
    [id]
  );
  return success(res, 201, created, 'Feature created');
});

export const updateModuleFeature = asyncHandler(async (req, res) => {
  const project = await getProject(req.params.id);
  if (!project) throw new NotFoundError('Project not found');
  assertProjectManager(req.user, project);

  const [[existing]] = await pool.execute(
    'SELECT * FROM project_features WHERE id = ? AND module_id = ? AND project_id = ? LIMIT 1',
    [req.params.featureId, req.params.moduleId, project.id]
  );
  if (!existing) throw new NotFoundError('Feature not found in this module');

  const name = req.body.name !== undefined ? String(req.body.name || '').trim() : existing.name;
  if (!name) throw new ValidationError('Feature name is required.');
  const description = req.body.description !== undefined ? (String(req.body.description || '').trim() || null) : existing.description;
  const expectedDeliverables = req.body.expected_deliverables !== undefined
    ? (String(req.body.expected_deliverables || '').trim() || null)
    : existing.expected_deliverables;
  const priority = req.body.priority !== undefined ? normalizePriority(req.body.priority) : existing.priority;
  const deadline = req.body.deadline !== undefined ? (req.body.deadline ? String(req.body.deadline).slice(0, 10) : null) : existing.deadline;
  const dependencies = req.body.dependencies !== undefined ? (String(req.body.dependencies || '').trim() || null) : existing.dependencies;
  const rawStatus = req.body.status !== undefined ? String(req.body.status || '').trim().toUpperCase() : existing.status;
  const status = FEATURE_STATUS_MAP[rawStatus] || existing.status;

  await pool.execute(
    `UPDATE project_features
        SET name = ?, description = ?, expected_deliverables = ?, priority = ?,
            deadline = ?, dependencies = ?, status = ?
      WHERE id = ? AND module_id = ? AND project_id = ?`,
    [name, description, expectedDeliverables, priority, deadline, dependencies, status, existing.id, existing.module_id, project.id]
  );

  await syncAssignedModuleTaskFeatures(pool, existing.module_id);
  const [[updated]] = await pool.execute(
    `SELECT pf.*, pm.name AS module_name
       FROM project_features pf
       JOIN project_modules pm ON pm.id = pf.module_id
      WHERE pf.id = ? LIMIT 1`,
    [existing.id]
  );
  return success(res, 200, updated, 'Feature updated');
});

export const assignProjectModule = asyncHandler(async (req, res) => {
  const project = await getProject(req.params.id);
  if (!project) throw new NotFoundError('Project not found');
  assertProjectManager(req.user, project);

  const employeeUserId = String(req.body.employee_user_id || req.body.assigned_to || '').trim();
  if (!employeeUserId) throw new ValidationError('An employee must be selected.');

  if (req.user.role === 'PROJECT_MANAGER') {
    await assertManagerTargetInScope(req.user.id, employeeUserId);
  }
  const [[assignee]] = await pool.execute(
    `SELECT u.id, u.full_name, u.role, u.is_active
       FROM users u
      WHERE u.id = ? AND u.is_active = 1 AND u.role IN ('EMPLOYEE', 'INTERN')
        AND (EXISTS (SELECT 1 FROM employees e WHERE e.user_id = u.id)
             OR EXISTS (SELECT 1 FROM interns i WHERE i.user_id = u.id))
      LIMIT 1`,
    [employeeUserId]
  );
  if (!assignee) throw new ValidationError('Selected user must be an active HR-created employee or intern.');

  const instructions = String(req.body.assignment_instructions || req.body.instructions || '').trim() || null;

  const connection = await pool.getConnection();
  let taskId = null;
  let actionType = 'ASSIGNED';
  let alreadyAssignedSameEmployee = false;
  let modName = '';
  let previousEmployeeId = null;

  try {
    await connection.beginTransaction();

    const [[mod]] = await connection.execute(
      'SELECT * FROM project_modules WHERE id = ? AND project_id = ? FOR UPDATE',
      [req.params.moduleId, project.id]
    );
    if (!mod) throw new NotFoundError('Module not found in this project');
    modName = mod.name;

    const [features] = await connection.execute(
      'SELECT * FROM project_features WHERE module_id = ? ORDER BY created_at ASC',
      [mod.id]
    );
    const featuresSnapshot = buildFeaturesSnapshot(features);
    const expectedDeliverables = buildExpectedDeliverablesText(features, mod.description || mod.name);
    const rawDeadline = req.body.deadline || mod.deadline || project.expected_end_date || project.due_date;
    const deadline = toDateStr(rawDeadline)
      || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const priority = req.body.priority ? normalizePriority(req.body.priority) : normalizePriority(mod.priority);

    if (mod.assignment_task_id) {
      const [[existingTask]] = await connection.execute(
        'SELECT id, assigned_to, status FROM tasks WHERE id = ? LIMIT 1',
        [mod.assignment_task_id]
      );
      if (existingTask) {
        taskId = existingTask.id;
        if (existingTask.assigned_to === employeeUserId) {
          alreadyAssignedSameEmployee = true;
          await connection.execute(
            `UPDATE tasks
                SET due_date = ?, priority = ?, module_name = ?, module_description = ?,
                    module_features_snapshot = ?, expected_deliverables = ?, assignment_instructions = COALESCE(?, assignment_instructions)
              WHERE id = ?`,
            [
              deadline, priority, mod.name, mod.description,
              JSON.stringify(featuresSnapshot), expectedDeliverables, instructions, taskId
            ]
          );
        } else {
          if (!req.body.reassign) {
            throw new ValidationError('This module is already assigned. Confirm reassignment to transfer it.');
          }
          actionType = 'REASSIGNED';
          previousEmployeeId = existingTask.assigned_to;
          await connection.execute(
            `UPDATE tasks
                SET assigned_to = ?, due_date = ?, priority = ?, module_name = ?, module_description = ?,
                    module_features_snapshot = ?, expected_deliverables = ?, assignment_instructions = ?
              WHERE id = ?`,
            [
              employeeUserId, deadline, priority, mod.name, mod.description,
              JSON.stringify(featuresSnapshot), expectedDeliverables, instructions, taskId
            ]
          );
          await connection.execute(
            `INSERT INTO task_history (task_id, actor_user_id, event_type, from_status, to_status, note)
             VALUES (?, ?, 'TASK_REASSIGNED', ?, ?, ?)`,
            [
              taskId, req.user.id, existingTask.status, existingTask.status,
              `Module reassigned from ${previousEmployeeId || 'unassigned'} to ${employeeUserId}${instructions ? `: ${instructions}` : ''}`
            ]
          );
          await connection.execute(
            'UPDATE project_module_assignments SET is_active = 0 WHERE module_id = ? AND is_active = 1',
            [mod.id]
          );
          await connection.execute(
            `INSERT INTO project_module_assignments
               (id, module_id, project_id, task_id, employee_user_id, previous_employee_user_id, assigned_by, action_type, instructions, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'REASSIGNED', ?, 1)`,
            [crypto.randomUUID(), mod.id, project.id, taskId, employeeUserId, previousEmployeeId, req.user.id, instructions]
          );
        }
      }
    }

    if (!taskId) {
      taskId = crypto.randomUUID();
      await connection.execute(
        `INSERT INTO tasks
           (id, description, due_date, status, assigned_to, project_id, priority, created_by,
            module_id, module_name, module_description, module_features_snapshot, expected_deliverables, assignment_instructions)
         VALUES (?, ?, ?, 'PENDING', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          taskId,
          mod.name,
          deadline,
          employeeUserId,
          project.id,
          priority,
          req.user.id,
          mod.id,
          mod.name,
          mod.description,
          JSON.stringify(featuresSnapshot),
          expectedDeliverables,
          instructions
        ]
      );
      await connection.execute(
        `INSERT INTO task_history (task_id, actor_user_id, event_type, from_status, to_status, note)
         VALUES (?, ?, 'TASK_CREATED', NULL, 'PENDING', ?)`,
        [taskId, req.user.id, `Module task assigned: ${mod.name}`]
      );
      await connection.execute(
        `INSERT INTO project_module_assignments
           (id, module_id, project_id, task_id, employee_user_id, previous_employee_user_id, assigned_by, action_type, instructions, is_active)
         VALUES (?, ?, ?, ?, ?, NULL, ?, 'ASSIGNED', ?, 1)`,
        [crypto.randomUUID(), mod.id, project.id, taskId, employeeUserId, req.user.id, instructions]
      );
    }

    await connection.execute(
      `UPDATE project_modules
          SET assigned_to = ?, assignment_task_id = ?, assignment_status = ?,
              assignment_instructions = COALESCE(?, assignment_instructions),
              assigned_at = COALESCE(assigned_at, NOW()), assigned_by = ?,
              deadline = ?, priority = ?,
              status = CASE WHEN status = 'PLANNING' THEN 'IN_PROGRESS' ELSE status END
        WHERE id = ?`,
      [
        employeeUserId,
        taskId,
        alreadyAssignedSameEmployee ? mod.assignment_status : 'ASSIGNED',
        instructions,
        req.user.id,
        deadline,
        priority,
        mod.id
      ]
    );

    const teamIds = parseAssignedIds(project.assigned_user_ids);
    if (!teamIds.includes(employeeUserId)) {
      teamIds.push(employeeUserId);
      await connection.execute(
        'UPDATE student_projects SET assigned_user_ids = ? WHERE id = ?',
        [JSON.stringify(teamIds), project.id]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  if (!alreadyAssignedSameEmployee) {
    broadcastToUser(employeeUserId, 'task_assigned', { id: taskId, description: modName, module_id: req.params.moduleId });
    await createNotification(
      employeeUserId,
      'TASK_ASSIGNED',
      'New module assigned',
      `Module "${modName}" in project "${project.name}" has been assigned to you.`,
      'TASK',
      taskId,
      { senderUserId: req.user.id, actionUrl: `/app/employee/tasks/${taskId}`, projectId: project.id, taskId }
    );
    await logProjectActivity(
      project.id,
      req.user.id,
      actionType === 'REASSIGNED' ? 'MODULE_REASSIGNED' : 'MODULE_ASSIGNED',
      `Module "${modName}" ${actionType === 'REASSIGNED' ? 'reassigned' : 'assigned'} to ${safeName(assignee.full_name, 'employee')}`,
      { moduleId: req.params.moduleId, taskId, employeeUserId }
    );
  }

  await AuditLog.create({
    user_id: req.user.id,
    action: actionType === 'REASSIGNED' ? 'REASSIGN_PROJECT_MODULE' : 'ASSIGN_PROJECT_MODULE',
    entity_type: 'PROJECT_MODULE',
    entity_id: req.params.moduleId,
    new_value: { project_id: project.id, employee_user_id: employeeUserId, task_id: taskId },
    ip_address: req.ip || req.headers['x-forwarded-for'] || 'unknown',
    user_agent: req.headers['user-agent']
  });

  await recomputeProjectProgress(project.id);

  return success(
    res,
    alreadyAssignedSameEmployee ? 200 : 201,
    {
      module_id: req.params.moduleId,
      task_id: taskId,
      assigned_to: employeeUserId,
      action_type: alreadyAssignedSameEmployee ? 'UNCHANGED' : actionType,
      already_assigned: alreadyAssignedSameEmployee
    },
    alreadyAssignedSameEmployee
      ? 'Module is already assigned to this employee.'
      : actionType === 'REASSIGNED'
        ? 'Module reassigned successfully.'
        : 'Module assigned successfully.'
  );
});
