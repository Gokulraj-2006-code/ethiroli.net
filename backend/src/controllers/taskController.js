import crypto from 'crypto';
import Task from '../models/Task.js';
import AuditLog from '../models/AuditLog.js';
import pool from '../config/database.js';
import { broadcastToUser } from '../services/socketService.js';
import { createNotification } from './notificationController.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { success } from '../utils/response.js';
import { AuthorizationError, NotFoundError, ValidationError } from '../utils/errors.js';
import { assertManagerTargetInScope } from './organizationController.js';
import { canEmployeeTransition, canManagerTransition } from '../services/taskWorkflow.js';
import { getProject, assertProjectAccess, assertProjectManager, logProjectActivity, recomputeProjectProgress, safeName } from '../services/companyProjectService.js';
import { notifyOversight } from '../services/notificationTargets.js';
import { insertTaskAttachment } from './taskCollaborationController.js';

const ALLOWED_STATUSES = ['PENDING', 'IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED', 'BLOCKED', 'CANCELLED'];
const isAdmin = (user) => ['ADMIN', 'SUPER_ADMIN'].includes(user?.role);
const isWorker = (user) => ['EMPLOYEE', 'INTERN'].includes(user?.role);

export const resolveTaskWatchers = async (task, connection = pool) => {
  const watchers = new Set();
  if (task?.assigned_to) watchers.add(task.assigned_to);
  if (task?.created_by) watchers.add(task.created_by);
  if (task?.project_id) {
    const project = await getProject(task.project_id, connection);
    if (project?.manager_id) watchers.add(project.manager_id);
  }
  if (task?.assigned_to) {
    const [scopeManagers] = await connection.execute(
      `SELECT DISTINCT s.manager_user_id
         FROM manager_scopes s
         LEFT JOIN employees e ON e.user_id = ?
         LEFT JOIN interns i ON i.user_id = ?
        WHERE COALESCE(e.branch_id, i.branch_id) = s.branch_id
          AND (s.department_id IS NULL OR COALESCE(e.department_id, i.department_id) = s.department_id)`,
      [task.assigned_to, task.assigned_to]
    );
    for (const row of scopeManagers) {
      if (row.manager_user_id) watchers.add(row.manager_user_id);
    }
  }
  return [...watchers];
};

export const emitTaskLifecycleEvent = async (eventName, task, actorId, extra = {}) => {
  if (!task?.id) return;
  try {
    const watchers = Array.isArray(extra.recipients)
      ? [...new Set(extra.recipients.filter(Boolean))]
      : await resolveTaskWatchers(task);
    const payload = {
      eventId: crypto.randomUUID(),
      eventType: eventName,
      id: task.id,
      taskId: task.id,
      projectId: task.project_id || null,
      description: task.description || null,
      status: extra.status ?? task.status ?? null,
      progress_percent: extra.progress_percent ?? task.progress_percent ?? 0,
      assigned_to: task.assigned_to || null,
      submission_note: extra.submission_note ?? task.submission_note ?? null,
      review_note: extra.review_note ?? task.review_note ?? null,
      actorId: actorId || null,
      timestamp: new Date().toISOString()
    };
    for (const userId of watchers) {
      broadcastToUser(userId, eventName, payload);
      if (eventName !== 'task_updated') {
        broadcastToUser(userId, 'task_updated', payload);
      }
    }
  } catch (err) {
    console.error(`Failed to emit ${eventName} for task ${task.id}:`, err.message);
  }
};

const parseEvidence = (value) => {
  if (!value) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const formatTaskRow = (row) => {
  if (!row) return null;
  return {
    ...row,
    assigned_to_name: row.assigned_to_name ? safeName(row.assigned_to_name, 'Team member') : null,
    created_by_name: row.created_by_name ? safeName(row.created_by_name, 'Manager') : null,
    reviewed_by_name: row.reviewed_by_name ? safeName(row.reviewed_by_name, 'Manager') : null,
    submission_evidence: parseEvidence(row.submission_evidence),
    module_features_snapshot: parseEvidence(row.module_features_snapshot)
  };
};

const findTask = async (id, connection = pool) => {
  const [rows] = await connection.execute('SELECT * FROM tasks WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
};

/**
 * Task access follows the real project assignment. A Manager can act only on
 * their own projects (or legacy in-scope assignments); an employee can only see
 * work assigned to them.
 */
export const assertTaskAccess = async (user, task, { write = false } = {}) => {
  if (!task) throw new NotFoundError('Task not found');
  if (isAdmin(user)) return true;
  if (isWorker(user)) {
    if (task.assigned_to !== user.id) throw new AuthorizationError('You are not assigned to this task.');
    return true;
  }
  if (task.project_id) {
    const project = await getProject(task.project_id);
    await assertProjectAccess(user, project, { write });
    if (user.role === 'PROJECT_MANAGER' && write) assertProjectManager(user, project);
    return true;
  }
  if (user.role === 'PROJECT_MANAGER') {
    if (task.created_by === user.id) return true;
    if (!task.assigned_to) throw new AuthorizationError('This task is not in your scope.');
    await assertManagerTargetInScope(user.id, task.assigned_to);
    return true;
  }
  throw new AuthorizationError('Your role cannot access this task.');
};

const reviewRecipients = async (task, actorId, connection = pool) => {
  const recipients = new Set();
  if (task.assigned_to && task.assigned_to !== actorId) recipients.add(task.assigned_to);
  if (task.project_id) {
    const project = await getProject(task.project_id, connection);
    if (project?.manager_id && project.manager_id !== actorId) recipients.add(project.manager_id);
  }
  if (task.created_by && task.created_by !== actorId) recipients.add(task.created_by);
  return [...recipients];
};

const notifyManagerOfSubmission = async (task, actor) => {
  const actionUrl = task.id ? `/app/manager/tasks/${task.id}` : null;
  let recipients = [];
  if (task.project_id) {
    const project = await getProject(task.project_id);
    if (project?.manager_id) recipients = [project.manager_id];
  }
  if (!recipients.length && task.created_by) {
    const [rows] = await pool.execute('SELECT role FROM users WHERE id = ? LIMIT 1', [task.created_by]);
    if (rows[0]?.role === 'PROJECT_MANAGER') recipients = [task.created_by];
  }
  if (!recipients.length) {
    const [managerRows] = await pool.execute("SELECT id FROM users WHERE role = 'PROJECT_MANAGER' AND is_active = 1");
    recipients = managerRows.map((r) => r.id);
  }
  for (const recipient of recipients) {
    if (recipient === actor.id) continue;
    await createNotification(
      recipient, 'TASK_SUBMITTED', 'Task submitted for review',
      `${actor.full_name || 'A team member'} submitted “${task.description}” for review.`,
      'TASK', task.id,
      { senderUserId: actor.id, actionUrl, projectId: task.project_id, taskId: task.id }
    );
  }
  await notifyOversight(createNotification, {
    type: 'TASK_SUBMITTED',
    title: 'Task awaiting manager review',
    message: `“${task.description}” has been submitted for review.`,
    entityType: 'TASK',
    entityId: task.id,
    senderUserId: actor.id,
    actionUrl,
    projectId: task.project_id,
    taskId: task.id,
    excludeUserId: actor.id
  });
};

const writeHistory = async (connection, taskId, actorId, eventType, from, to, note) => {
  await connection.execute(
    `INSERT INTO task_history (task_id, actor_user_id, event_type, from_status, to_status, note)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [taskId, actorId, eventType, from, to, note || null]
  );
};

const postTransition = async (task, previousStatus, nextStatus, actor) => {
  if (task.module_id) {
    const [[freshTask]] = await pool.execute('SELECT progress_percent FROM tasks WHERE id = ? LIMIT 1', [task.id]);
    const pct = Number(freshTask?.progress_percent ?? task.progress_percent ?? 0);
    const assignStatus = nextStatus === 'COMPLETED'
      ? 'APPROVED'
      : nextStatus === 'UNDER_REVIEW'
        ? 'SUBMITTED'
        : nextStatus === 'IN_PROGRESS' && previousStatus === 'UNDER_REVIEW'
          ? 'CHANGES_REQUESTED'
          : nextStatus === 'IN_PROGRESS'
            ? 'IN_PROGRESS'
            : 'ASSIGNED';
    const modStatus = nextStatus === 'COMPLETED' && pct >= 100 ? 'COMPLETED' : 'IN_PROGRESS';
    await pool.execute(
      'UPDATE project_modules SET assignment_status = ?, status = ? WHERE id = ? AND assignment_task_id = ?',
      [assignStatus, modStatus, task.module_id, task.id]
    );
  }
  if (task.project_id) {
    await recomputeProjectProgress(task.project_id);
    await logProjectActivity(
      task.project_id, actor.id,
      nextStatus === 'COMPLETED' ? 'TASK_COMPLETED' : nextStatus === 'UNDER_REVIEW' ? 'TASK_SUBMITTED' : 'TASK_STATUS_CHANGED',
      `Task “${task.description}” moved from ${previousStatus} to ${nextStatus}.`,
      { taskId: task.id }
    );
  }
  await AuditLog.create({
    user_id: actor.id,
    action: 'UPDATE_TASK_STATUS',
    entity_type: 'TASK',
    entity_id: task.id,
    old_value: { status: previousStatus },
    new_value: { status: nextStatus },
    ip_address: actor.ip || actor.headers?.['x-forwarded-for'] || 'unknown',
    user_agent: actor.headers?.['user-agent']
  });
};

export const listTasks = asyncHandler(async (req, res) => {
  const role = req.user.role;
  const baseSelect = `
    SELECT DISTINCT t.*,
           p.name AS project_name,
           ua.full_name AS assigned_to_name,
           uc.full_name AS created_by_name,
           ur.full_name AS reviewed_by_name
      FROM tasks t
      LEFT JOIN student_projects p ON p.id = t.project_id
      LEFT JOIN users ua ON ua.id = t.assigned_to
      LEFT JOIN users uc ON uc.id = t.created_by
      LEFT JOIN users ur ON ur.id = t.reviewed_by`;

  let rows = [];
  if (isAdmin(req.user)) {
    const where = ['1=1'];
    const params = [];
    if (req.query.assigned_to) { where.push('t.assigned_to = ?'); params.push(req.query.assigned_to); }
    if (req.query.subscription_id) { where.push('t.subscription_id = ?'); params.push(req.query.subscription_id); }
    if (req.query.project_id) { where.push('t.project_id = ?'); params.push(req.query.project_id); }
    if (req.query.feature_id) { where.push('t.feature_id = ?'); params.push(req.query.feature_id); }
    if (req.query.status) { where.push('t.status = ?'); params.push(req.query.status); }
    [rows] = await pool.execute(`${baseSelect} WHERE ${where.join(' AND ')} ORDER BY t.due_date ASC LIMIT 500`, params);
  } else if (isWorker(req.user)) {
    const where = ['t.assigned_to = ?'];
    const params = [req.user.id];
    if (req.query.status) { where.push('t.status = ?'); params.push(req.query.status); }
    if (req.query.project_id) { where.push('t.project_id = ?'); params.push(req.query.project_id); }
    if (req.query.feature_id) { where.push('t.feature_id = ?'); params.push(req.query.feature_id); }
    [rows] = await pool.execute(`${baseSelect} WHERE ${where.join(' AND ')} ORDER BY t.due_date ASC LIMIT 500`, params);
  } else if (role === 'PROJECT_MANAGER') {
    const where = [
      `(p.manager_id = ? OR t.created_by = ?
        OR (t.assigned_to IS NOT NULL
            AND COALESCE(e.branch_id, i.branch_id) = s.branch_id
            AND (s.department_id IS NULL OR COALESCE(e.department_id, i.department_id) = s.department_id)))`
    ];
    const params = [req.user.id, req.user.id, req.user.id];
    if (req.query.status) { where.push('t.status = ?'); params.push(req.query.status); }
    if (req.query.project_id) { where.push('t.project_id = ?'); params.push(req.query.project_id); }
    if (req.query.feature_id) { where.push('t.feature_id = ?'); params.push(req.query.feature_id); }
    if (req.query.assigned_to) { where.push('t.assigned_to = ?'); params.push(req.query.assigned_to); }
    [rows] = await pool.execute(
      `${baseSelect}
         LEFT JOIN manager_scopes s ON s.manager_user_id = ?
         LEFT JOIN employees e ON e.user_id = t.assigned_to
         LEFT JOIN interns i ON i.user_id = t.assigned_to
        WHERE ${where.join(' AND ')}
        ORDER BY t.due_date ASC LIMIT 500`,
      params
    );
  }
  return success(res, 200, rows.map(formatTaskRow));
});

export const createTask = asyncHandler(async (req, res) => {
  const description = String(req.body.description || '').trim();
  if (!description) throw new ValidationError('A task description is required.');
  if (!req.body.due_date) throw new ValidationError('A due date is required.');
  const assignedTo = req.body.assigned_to || null;
  if (!assignedTo) throw new ValidationError('A team member must be assigned');

  let project = null;
  if (req.body.project_id) {
    project = await getProject(req.body.project_id);
    await assertTaskAccess(req.user, { project_id: project?.id, assigned_to: assignedTo }, { write: true });
  } else if (req.user.role === 'PROJECT_MANAGER') {
    const [scopes] = await pool.execute('SELECT 1 FROM manager_scopes WHERE manager_user_id = ? LIMIT 1', [req.user.id]);
    if (scopes.length > 0) {
      await assertManagerTargetInScope(req.user.id, assignedTo);
    } else {
      const [targets] = await pool.execute(
        "SELECT id FROM users WHERE id = ? AND is_active = 1 AND role IN ('EMPLOYEE', 'INTERN') LIMIT 1",
        [assignedTo]
      );
      if (!targets.length) throw new ValidationError('Assigned user must be an active employee or intern.');
    }
  }
  if (req.user.role === 'SALES') throw new AuthorizationError('Sales cannot create delivery tasks.');
  if (req.body.due_date) {
    const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    if (req.body.due_date < todayStr) throw new ValidationError('Due date cannot be in the past');
  }
  const id = crypto.randomUUID();
  const initialStatus = ALLOWED_STATUSES.includes(req.body.status) ? req.body.status : 'PENDING';
  const featureId = req.body.feature_id ? String(req.body.feature_id).trim() : null;
  const featureName = req.body.feature_name ? String(req.body.feature_name).trim() : null;
  const expectedDeliverables = req.body.expected_deliverables ? String(req.body.expected_deliverables).trim() : null;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      `INSERT INTO tasks
         (id, description, due_date, status, assigned_to, project_id, task_list_id, priority, created_by, feature_id, feature_name, expected_deliverables)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, description, String(req.body.due_date).slice(0, 10),
        initialStatus,
        assignedTo, project?.id || null, req.body.task_list_id || null,
        String(req.body.priority || 'MEDIUM').toUpperCase(), req.user.id,
        featureId, featureName, expectedDeliverables
      ]
    );
    await writeHistory(connection, id, req.user.id, 'TASK_CREATED', null, initialStatus, assignedTo);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  await AuditLog.create({
    user_id: req.user.id,
    action: 'CREATE_TASK',
    entity_type: 'TASK',
    entity_id: id,
    new_value: req.body,
    ip_address: req.ip || req.headers['x-forwarded-for'] || 'unknown',
    user_agent: req.headers['user-agent']
  });
  const createdTask = {
    id,
    description,
    due_date: String(req.body.due_date).slice(0, 10),
    status: initialStatus,
    assigned_to: assignedTo,
    project_id: project?.id || null,
    progress_percent: 0,
    created_by: req.user.id
  };
  await emitTaskLifecycleEvent('task_assigned', createdTask, req.user.id);
  await createNotification(
    assignedTo, 'TASK_ASSIGNED', 'New task assigned', `A new task has been assigned to you: ${description}`,
    'TASK', id,
    { senderUserId: req.user.id, actionUrl: `/app/employee/tasks/${id}`, projectId: project?.id || null, taskId: id }
  );
  if (project) {
    await logProjectActivity(project.id, req.user.id, 'TASK_CREATED', `Task created: ${description}`, { taskId: id });
  }
  return success(res, 201, { id, status: initialStatus, feature_id: featureId, feature_name: featureName, expected_deliverables: expectedDeliverables }, 'Task created successfully');
});

export const getTask = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT t.*,
            p.name AS project_name,
            ua.full_name AS assigned_to_name,
            uc.full_name AS created_by_name,
            ur.full_name AS reviewed_by_name
       FROM tasks t
       LEFT JOIN student_projects p ON p.id = t.project_id
       LEFT JOIN users ua ON ua.id = t.assigned_to
       LEFT JOIN users uc ON uc.id = t.created_by
       LEFT JOIN users ur ON ur.id = t.reviewed_by
      WHERE t.id = ? LIMIT 1`,
    [req.params.id]
  );
  const task = rows[0] || null;
  await assertTaskAccess(req.user, task);
  const [comments] = await pool.execute(
    `SELECT c.*, u.full_name AS author_name FROM task_comments c
       LEFT JOIN users u ON u.id = c.author_id
      WHERE c.task_id = ? ORDER BY c.created_at ASC`,
    [task.id]
  );
  const [attachments] = await pool.execute(
    `SELECT a.*, u.full_name AS uploader_name FROM task_attachments a
       LEFT JOIN users u ON u.id = a.uploaded_by
      WHERE a.task_id = ? ORDER BY a.created_at ASC`,
    [task.id]
  );
  return success(res, 200, {
    ...formatTaskRow(task),
    comments: comments.map((c) => ({ ...c, author_name: safeName(c.author_name, 'Team member') })),
    attachments: attachments.map((a) => ({ ...a, uploader_name: safeName(a.uploader_name, 'Team member') }))
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await findTask(req.params.id);
  await assertTaskAccess(req.user, task, { write: true });
  if (isWorker(req.user)) throw new ValidationError('Use the employee task workflow to update assigned work');
  if (Object.prototype.hasOwnProperty.call(req.body, 'status')) {
    throw new ValidationError('Use the review workflow to change task status');
  }
  const parts = [];
  const values = [];
  for (const field of ['description', 'due_date', 'assigned_to', 'priority', 'project_id', 'task_list_id', 'feature_id', 'feature_name', 'expected_deliverables']) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      parts.push(`${field} = ?`);
      values.push(req.body[field] || null);
    }
  }
  if (!parts.length) throw new ValidationError('No changes supplied.');
  values.push(req.params.id);
  await pool.execute(`UPDATE tasks SET ${parts.join(', ')} WHERE id = ?`, values);
  if (req.body.assigned_to && req.body.assigned_to !== task.assigned_to) {
    await writeHistory(pool, req.params.id, req.user.id, 'TASK_REASSIGNED', null, null, `${task.assigned_to || 'unassigned'} -> ${req.body.assigned_to}`);
    await createNotification(
      req.body.assigned_to, 'TASK_ASSIGNED', 'Task reassigned to you', `You were assigned: ${req.body.description || task.description}`,
      'TASK', task.id,
      { senderUserId: req.user.id, actionUrl: `/app/employee/tasks/${task.id}`, projectId: task.project_id, taskId: task.id }
    );
  }
  await AuditLog.create({
    user_id: req.user.id,
    action: 'UPDATE_TASK',
    entity_type: 'TASK',
    entity_id: req.params.id,
    old_value: task,
    new_value: req.body,
    ip_address: req.ip || req.headers['x-forwarded-for'] || 'unknown',
    user_agent: req.headers['user-agent']
  });
  return success(res, 200, null, 'Task updated');
});

export const bulkUpdateTasks = asyncHandler(async (req, res) => {
  if (req.user.role === 'PROJECT_MANAGER') throw new ValidationError('Bulk task updates are disabled; use the scoped review workflow');
  const { ids, updates } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) throw new ValidationError('No task ids provided for bulk update');
  const updated = [];
  for (const id of ids) {
    const task = await findTask(id);
    if (!task) continue;
    await pool.execute('UPDATE tasks SET description = ?, due_date = ?, priority = ? WHERE id = ?', [
      updates.description || task.description,
      updates.due_date || task.due_date,
      updates.priority || task.priority,
      id
    ]);
    updated.push(id);
  }
  return success(res, 200, { updated }, 'Tasks updated');
});

/**
 * Shared status patch. It preserves the existing Employee/Manager UI calls
 * while enforcing the real review lifecycle and persisting review feedback.
 */
export const updateTaskStatusCore = async (req, res) => {
  const task = await findTask(req.params.id);
  await assertTaskAccess(req.user, task, { write: true });
  const status = String(req.body.status || '').toUpperCase();
  if (!ALLOWED_STATUSES.includes(status)) throw new ValidationError('Invalid task status');
  if (status === task.status) return success(res, 200, { id: task.id, status }, 'Task status unchanged');

  const note = String(req.body.review_note || req.body.note || req.body.completion_note || '').trim() || null;
  const appreciation = String(req.body.appreciation || '').trim() || null;
  const submissionNote = String(req.body.submission_note || req.body.completion_note || '').trim() || null;
  let setSql = 'status = ?';
  let setValues = [status];
  let eventType = isWorker(req.user) ? 'EMPLOYEE_UPDATE' : 'MANAGER_REVIEW';
  let recipients = [];

  if (isWorker(req.user)) {
    if (task.assigned_to !== req.user.id) throw new AuthorizationError('You are not assigned to this task');
    if (!canEmployeeTransition(task.status, status, task.progress_percent)) throw new ValidationError('That task transition is not allowed');
    if (status === 'IN_PROGRESS') {
      setSql += ', started_at = COALESCE(started_at, NOW())';
    }
    if (status === 'UNDER_REVIEW') {
      setSql += ', submitted_at = NOW(), submission_note = ?';
      setValues.push(submissionNote || note);
      await notifyManagerOfSubmission(task, req.user);
    }
  } else {
    if (task.project_id) {
      const project = await getProject(task.project_id);
      assertProjectManager(req.user, project);
    }
    if (!canManagerTransition(task.status, status)) throw new ValidationError('That manager task transition is not allowed');
    if (status === 'COMPLETED') {
      setSql += ', completed_at = NOW(), reviewed_by = ?, reviewed_at = ?, review_note = ?';
      setValues.push(req.user.id, new Date(), [note, appreciation && `Appreciation: ${appreciation}`].filter(Boolean).join(' | ') || null);
      recipients = await reviewRecipients(task, req.user.id);
    } else if (status === 'IN_PROGRESS' && task.status === 'UNDER_REVIEW') {
      setSql += ', rejection_count = rejection_count + 1, last_rejected_at = NOW(), reviewed_by = ?, reviewed_at = ?, review_note = ?';
      setValues.push(req.user.id, new Date(), note || 'Correction requested');
      recipients = await reviewRecipients(task, req.user.id);
    } else if (status === 'IN_PROGRESS' && task.status === 'BLOCKED') {
      setSql += ', reviewed_by = ?, reviewed_at = ?, review_note = ?';
      setValues.push(req.user.id, new Date(), note);
      recipients = await reviewRecipients(task, req.user.id);
    }
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(`UPDATE tasks SET ${setSql} WHERE id = ?`, [...setValues, task.id]);
    await writeHistory(
      connection, task.id, req.user.id, eventType, task.status, status,
      [note, appreciation && `Appreciation: ${appreciation}`].filter(Boolean).join(' | ') || null
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  for (const recipient of recipients) {
    const approved = status === 'COMPLETED';
    await createNotification(
      recipient,
      approved ? 'TASK_APPROVED' : 'TASK_CORRECTION',
      approved ? 'Task approved' : 'Correction requested',
      approved ? `Your task “${task.description}” was approved.` : `Feedback on “${task.description}”: ${note || 'Please revise and resubmit.'}`,
      'TASK', task.id,
      {
        senderUserId: req.user.id,
        actionUrl: `/app/employee/tasks/${task.id}`,
        projectId: task.project_id,
        taskId: task.id
      }
    );
  }
  if (status === 'BLOCKED' || status === 'CANCELLED') {
    const targets = await reviewRecipients(task, req.user.id);
    for (const recipient of targets) {
      await createNotification(
        recipient, `TASK_${status}`, `Task ${status.toLowerCase()}`,
        `“${task.description}” is now ${status.toLowerCase()}.`,
        'TASK', task.id,
        { senderUserId: req.user.id, actionUrl: `/app/employee/tasks/${task.id}`, projectId: task.project_id, taskId: task.id }
      );
    }
  }
  await postTransition(task, task.status, status, req.user);
  const refreshedTask = await findTask(task.id);
  const lifecycleEvent =
    status === 'IN_PROGRESS' && task.status === 'PENDING'
      ? 'task_started'
      : status === 'UNDER_REVIEW'
        ? 'task_submitted'
        : status === 'COMPLETED'
          ? 'task_approved'
          : status === 'IN_PROGRESS' && task.status === 'UNDER_REVIEW'
            ? 'task_rejected'
            : 'task_updated';
  await emitTaskLifecycleEvent(lifecycleEvent, refreshedTask || { ...task, status }, req.user.id);
  return success(res, 200, { id: task.id, status }, 'Task status updated');
};

export const updateTaskStatus = asyncHandler(updateTaskStatusCore);

export const getTaskHistory = asyncHandler(async (req, res) => {
  const task = await findTask(req.params.id);
  await assertTaskAccess(req.user, task);
  const [history] = await pool.execute(
    `SELECT h.id, h.event_type, h.from_status, h.to_status, h.note, h.created_at, u.full_name AS actor_name
       FROM task_history h
       LEFT JOIN users u ON u.id = h.actor_user_id
      WHERE h.task_id = ? ORDER BY h.created_at ASC, h.id ASC`,
    [req.params.id]
  );
  return success(res, 200, history.map((row) => ({
    ...row,
    actor_name: safeName(row.actor_name, 'Team member')
  })));
});

export const startTask = asyncHandler(async (req, res) => {
  const task = await findTask(req.params.id);
  await assertTaskAccess(req.user, task, { write: true });
  if (!isWorker(req.user) || task.assigned_to !== req.user.id) throw new AuthorizationError('Only the assignee can start this task.');
  if (task.status !== 'PENDING') throw new ValidationError('Only pending tasks can be started.');
  req.body.status = 'IN_PROGRESS';
  return updateTaskStatus(req, res);
});

export const updateTaskProgress = asyncHandler(async (req, res) => {
  const task = await findTask(req.params.id);
  await assertTaskAccess(req.user, task, { write: true });
  if (!isWorker(req.user) || task.assigned_to !== req.user.id) throw new AuthorizationError('Only the assignee can update progress.');
  const canEditPartialCompleted = task.status === 'COMPLETED' && Number(task.progress_percent ?? 0) < 100;
  if (!['IN_PROGRESS', 'BLOCKED'].includes(task.status) && !canEditPartialCompleted) {
    throw new ValidationError('Progress can only be updated while work is in progress.');
  }
  const progress = Number(req.body.progress_percent);
  if (!Number.isFinite(progress) || progress < 0 || progress > 100) throw new ValidationError('Progress must be between 0 and 100.');
  const percent = Math.round(progress * 100) / 100;
  await pool.execute('UPDATE tasks SET progress_percent = ?, actual_hours = ? WHERE id = ?', [
    percent, req.body.actual_hours !== undefined ? Number(req.body.actual_hours) || 0 : task.actual_hours, task.id
  ]);
  await emitTaskLifecycleEvent('task_progress_updated', { ...task, progress_percent: percent }, req.user.id, {
    progress_percent: percent
  });
  if (task.project_id) {
    await recomputeProjectProgress(task.project_id);
  }
  return success(res, 200, { progress_percent: percent }, 'Progress updated');
});

export const submitTaskForReview = asyncHandler(async (req, res) => {
  const task = await findTask(req.params.id);
  await assertTaskAccess(req.user, task, { write: true });
  if (!isWorker(req.user) || task.assigned_to !== req.user.id) throw new AuthorizationError('Only the assignee can submit this task.');
  if (!canEmployeeTransition(task.status, 'UNDER_REVIEW', task.progress_percent)) throw new ValidationError('This task cannot be submitted for review.');
  const note = String(req.body.submission_note || '').trim() || null;
  const rawEvidence = req.body.submission_evidence;
  const evidenceJson = rawEvidence && typeof rawEvidence === 'object' ? JSON.stringify(rawEvidence) : null;
  const rawAttachments = Array.isArray(req.body.attachments) ? req.body.attachments.slice(0, 10) : [];
  const hasProgress = req.body.progress_percent !== undefined && req.body.progress_percent !== null;
  const nextProgress = hasProgress ? Math.max(0, Math.min(100, Number(req.body.progress_percent) || 0)) : task.progress_percent;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      `UPDATE tasks
          SET status = 'UNDER_REVIEW', submitted_at = NOW(), submission_note = ?,
              submission_evidence = COALESCE(?, submission_evidence), progress_percent = ?
        WHERE id = ?`,
      [note, evidenceJson, nextProgress, task.id]
    );
    for (const att of rawAttachments) {
      if (!att || !att.file_name) continue;
      await insertTaskAttachment(connection, {
        taskId: task.id,
        uploadedBy: req.user.id,
        fileName: att.file_name,
        fileUrl: att.file_url,
        fileBase64: att.file_base64,
        mimeType: att.mime_type,
        fileSizeBytes: att.file_size_bytes
      });
    }
    await writeHistory(connection, task.id, req.user.id, 'TASK_SUBMITTED', task.status, 'UNDER_REVIEW', note);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  await notifyManagerOfSubmission({ ...task, status: 'UNDER_REVIEW' }, req.user);
  await postTransition(task, task.status, 'UNDER_REVIEW', req.user);
  await emitTaskLifecycleEvent(
    'task_submitted',
    { ...task, status: 'UNDER_REVIEW', submission_note: note, progress_percent: nextProgress },
    req.user.id,
    { status: 'UNDER_REVIEW', submission_note: note, progress_percent: nextProgress }
  );
  return success(res, 200, { id: task.id, status: 'UNDER_REVIEW', progress_percent: nextProgress }, 'Task submitted for review');
});

const managerReview = (approve) => asyncHandler(async (req, res) => {
  const task = await findTask(req.params.id);
  await assertTaskAccess(req.user, task, { write: true });
  if (task.status !== 'UNDER_REVIEW') throw new ValidationError('Only submitted tasks can be reviewed.');
  if (task.project_id) {
    const project = await getProject(task.project_id);
    assertProjectManager(req.user, project);
  }
  const note = String(req.body.review_note || req.body.note || '').trim();
  if (!approve && !note) throw new ValidationError('Feedback is required when rejecting a task.');
  const status = approve ? 'COMPLETED' : 'IN_PROGRESS';
  const appreciation = approve ? String(req.body.appreciation || '').trim() : '';
  const finalNote = [note, appreciation && `Appreciation: ${appreciation}`].filter(Boolean).join(' | ') || null;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      `UPDATE tasks
          SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = NOW(),
              completed_at = ?,
              rejection_count = rejection_count + ?, last_rejected_at = ?
        WHERE id = ?`,
      [
        status,
        finalNote,
        req.user.id,
        approve ? new Date() : null,
        approve ? 0 : 1,
        approve ? null : new Date(),
        task.id
      ]
    );
    await writeHistory(connection, task.id, req.user.id, approve ? 'TASK_APPROVED' : 'TASK_REJECTED', 'UNDER_REVIEW', status, note);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  const recipients = await reviewRecipients(task, req.user.id);
  for (const recipient of recipients) {
    await createNotification(
      recipient,
      approve ? 'TASK_APPROVED' : 'TASK_REJECTED',
      approve ? 'Task approved' : 'Task returned for correction',
      approve
        ? `Your task “${task.description}” was approved${note ? `: ${note}` : ''}.`
        : `Feedback on “${task.description}”: ${note}`,
      'TASK', task.id,
      { senderUserId: req.user.id, actionUrl: `/app/employee/tasks/${task.id}`, projectId: task.project_id, taskId: task.id }
    );
  }
  await postTransition(task, 'UNDER_REVIEW', status, req.user);
  const refreshedTask = await findTask(task.id);
  await emitTaskLifecycleEvent(
    approve ? 'task_approved' : 'task_rejected',
    refreshedTask || { ...task, status },
    req.user.id,
    {
      status,
      progress_percent: refreshedTask?.progress_percent ?? (approve ? 100 : 0),
      review_note: finalNote
    }
  );
  return success(res, 200, { id: task.id, status }, approve ? 'Task approved' : 'Task returned for correction');
});

export const approveTask = managerReview(true);
export const rejectTask = managerReview(false);

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await findTask(req.params.id);
  await assertTaskAccess(req.user, task, { write: true });
  if (req.user.role === 'PROJECT_MANAGER') throw new ValidationError('Tasks are retained for historical reporting; cancel the task instead');
  await pool.execute('DELETE FROM tasks WHERE id = ?', [req.params.id]);
  await AuditLog.create({
    user_id: req.user.id,
    action: 'DELETE_TASK',
    entity_type: 'TASK',
    entity_id: req.params.id,
    old_value: task,
    ip_address: req.ip || req.headers['x-forwarded-for'] || 'unknown',
    user_agent: req.headers['user-agent']
  });
  return success(res, 200, null, 'Task deleted successfully');
});

export const moveTask = asyncHandler(async (req, res) => {
  req.body.status = req.body.status || req.body.newStatus;
  return updateTaskStatus(req, res);
});

export default {
  listTasks,
  createTask,
  getTask,
  updateTask,
  bulkUpdateTasks,
  updateTaskStatus,
  getTaskHistory,
  deleteTask,
  moveTask,
  startTask,
  updateTaskProgress,
  submitTaskForReview,
  approveTask,
  rejectTask
};
