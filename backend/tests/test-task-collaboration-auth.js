import test, { after, before, mock } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import express from 'express';
import pool from '../src/config/database.js';
import Session from '../src/models/Session.js';
import taskCollaborationRoutes from '../src/routes/taskCollaborationRoutes.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

// Isolated in-memory fixtures (no live DB or production data)
const USERS = {
  empA: { user_id: 'emp-a', role: 'EMPLOYEE', email: 'empa@example.com', full_name: 'Employee A', is_active: 1, branch_id: 'b1', department_id: 'd1' },
  empB: { user_id: 'emp-b', role: 'EMPLOYEE', email: 'empb@example.com', full_name: 'Employee B', is_active: 1, branch_id: 'b1', department_id: 'd1' },
  internA: { user_id: 'int-a', role: 'INTERN', email: 'inta@example.com', full_name: 'Intern A', is_active: 1, branch_id: 'b1', department_id: 'd1' },
  internB: { user_id: 'int-b', role: 'INTERN', email: 'intb@example.com', full_name: 'Intern B', is_active: 1, branch_id: 'b1', department_id: 'd1' },
  mgrOwner: { user_id: 'mgr-1', role: 'PROJECT_MANAGER', email: 'mgr1@example.com', full_name: 'Manager 1', is_active: 1 },
  mgrOther: { user_id: 'mgr-2', role: 'PROJECT_MANAGER', email: 'mgr2@example.com', full_name: 'Manager 2', is_active: 1 },
  admin: { user_id: 'adm-1', role: 'SUPER_ADMIN', email: 'admin@example.com', full_name: 'Super Admin', is_active: 1 }
};

const PROJECTS = {
  'proj-1': {
    id: 'proj-1',
    name: 'Shared Project',
    project_type: 'COMPANY',
    manager_id: 'mgr-1',
    // All workers and mgr-2 are listed in assigned_user_ids to verify membership does NOT grant cross-task or non-owner manager access
    assigned_user_ids: JSON.stringify(['emp-a', 'emp-b', 'int-a', 'int-b', 'mgr-2'])
  }
};

const TASKS = {
  'task-emp-a': { id: 'task-emp-a', project_id: 'proj-1', assigned_to: 'emp-a', created_by: 'mgr-1', description: 'Emp A project task' },
  'task-emp-b': { id: 'task-emp-b', project_id: 'proj-1', assigned_to: 'emp-b', created_by: 'mgr-1', description: 'Emp B project task' },
  'task-int-a': { id: 'task-int-a', project_id: 'proj-1', assigned_to: 'int-a', created_by: 'mgr-1', description: 'Intern A project task' },
  'task-int-b': { id: 'task-int-b', project_id: 'proj-1', assigned_to: 'int-b', created_by: 'mgr-1', description: 'Intern B project task' },
  'task-scoped-no-proj': { id: 'task-scoped-no-proj', project_id: null, assigned_to: 'emp-a', created_by: 'mgr-1', description: 'Scoped non-project task' }
};

const COMMENTS = [
  { id: 'c-1', task_id: 'task-emp-b', author_id: 'emp-b', body: 'Private Emp B comment', author_name: 'Employee B', created_at: new Date().toISOString() }
];
const ATTACHMENTS = [
  { id: 'a-1', task_id: 'task-emp-b', uploaded_by: 'emp-b', file_name: 'spec.pdf', file_url: 'https://example.com/spec.pdf', uploader_name: 'Employee B', created_at: new Date().toISOString() }
];
const CHECKLISTS = [
  { id: 'chk-1', task_id: 'task-emp-b', title: 'Emp B checklist item', is_done: 0, sort_order: 0 }
];
const REMINDERS = [
  { id: 'rem-1', task_id: 'task-emp-b', user_id: 'emp-b', remind_at: '2026-12-01 10:00:00' }
];

let app;

function request(method, path, { token, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = path;
    req.originalUrl = path;
    req.headers = { 'content-type': 'application/json' };
    if (token) req.headers.authorization = `Bearer ${token}`;
    req.body = body || {};
    req.ip = '127.0.0.1';
    req.socket = { remoteAddress: '127.0.0.1' };
    req.connection = req.socket;

    const chunks = [];
    const res = new EventEmitter();
    res.statusCode = 200;
    res.headers = {};
    res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
    res.getHeader = (k) => res.headers[k.toLowerCase()];
    res.removeHeader = (k) => { delete res.headers[k.toLowerCase()]; };
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (payload) => {
      resolve({ status: res.statusCode, body: payload });
      return res;
    };
    res.send = (payload) => {
      let parsed = payload;
      if (typeof payload === 'string') {
        try { parsed = JSON.parse(payload); } catch { /* keep raw */ }
      }
      resolve({ status: res.statusCode, body: parsed });
      return res;
    };
    res.end = (chunk) => {
      if (chunk) chunks.push(Buffer.from(chunk));
      const raw = Buffer.concat(chunks).toString('utf8');
      let parsed = raw;
      try { parsed = JSON.parse(raw); } catch { /* keep raw */ }
      resolve({ status: res.statusCode, body: parsed });
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
      else resolve({ status: res.statusCode, body: null });
    });
  });
}

before(async () => {
  mock.method(Session, 'findByToken', async (token) => USERS[token] || null);
  mock.method(pool, 'execute', async (sql, params = []) => {
    const q = String(sql).replace(/\s+/g, ' ').trim();
    if (q.startsWith('SELECT * FROM tasks WHERE id = ?')) {
      return [[TASKS[params[0]]].filter(Boolean), []];
    }
    if (q.startsWith('SELECT * FROM student_projects WHERE id = ?')) {
      return [[PROJECTS[params[0]]].filter(Boolean), []];
    }
    if (q.includes('FROM manager_scopes s')) {
      const [mgrId, targetId] = params;
      // mgr-1 manages branch b1 / dept d1; mgr-2 has no scope over emp-a
      const inScope = mgrId === 'mgr-1' && ['emp-a', 'emp-b', 'int-a', 'int-b'].includes(targetId);
      return [inScope ? [{ 1: 1 }] : [], []];
    }
    if (q.includes('FROM task_comments c')) {
      return [COMMENTS.filter((c) => c.task_id === params[0]), []];
    }
    if (q.startsWith('INSERT INTO task_comments')) {
      COMMENTS.push({ id: params[0], task_id: params[1], author_id: params[2], body: params[3], author_name: 'Author', created_at: new Date().toISOString() });
      return [{ affectedRows: 1 }, []];
    }
    if (q.includes('FROM task_attachments a')) {
      return [ATTACHMENTS.filter((a) => a.task_id === params[0]), []];
    }
    if (q.startsWith('INSERT INTO task_attachments')) {
      ATTACHMENTS.push({ id: params[0], task_id: params[1], uploaded_by: params[2], file_name: params[3], file_url: params[4] });
      return [{ affectedRows: 1 }, []];
    }
    if (q.startsWith('SELECT * FROM task_checklist_items WHERE task_id = ?')) {
      return [CHECKLISTS.filter((c) => c.task_id === params[0]), []];
    }
    if (q.includes('MAX(sort_order)')) {
      return [[{ next_order: 1 }], []];
    }
    if (q.startsWith('INSERT INTO task_checklist_items')) {
      CHECKLISTS.push({ id: params[0], task_id: params[1], title: params[2], is_done: 0, sort_order: params[3] });
      return [{ affectedRows: 1 }, []];
    }
    if (q.startsWith('SELECT * FROM task_reminders WHERE task_id = ?')) {
      return [REMINDERS.filter((r) => r.task_id === params[0]), []];
    }
    if (q.startsWith('SELECT id FROM users WHERE id = ? AND is_active = 1')) {
      const found = Object.values(USERS).find((u) => u.user_id === params[0] && u.is_active === 1);
      return [found ? [{ id: found.user_id }] : [], []];
    }
    if (q.startsWith('INSERT INTO task_reminders')) {
      REMINDERS.push({ id: params[0], task_id: params[1], user_id: params[2], remind_at: params[3] });
      return [{ affectedRows: 1 }, []];
    }
    if (q.startsWith('INSERT INTO notifications') || q.startsWith('INSERT INTO activity_feeds') || q.startsWith('INSERT INTO push_notifications')) {
      return [{ affectedRows: 1 }, []];
    }
    return [[], []];
  });

  app = express();
  // Body is already populated on the synthetic req object above
  app.use('/v1/task-collaboration', taskCollaborationRoutes);
  app.use(errorHandler);
});

after(() => {
  mock.restoreAll();
});

test('1. Employee A accessing and collaborating on their own task is allowed', async () => {
  const cGet = await request('GET', '/v1/task-collaboration/tasks/task-emp-a/comments', { token: 'empA' });
  assert.equal(cGet.status, 200);
  const cPost = await request('POST', '/v1/task-collaboration/tasks/task-emp-a/comments', { token: 'empA', body: { body: 'My progress note' } });
  assert.equal(cPost.status, 201);
  const aPost = await request('POST', '/v1/task-collaboration/tasks/task-emp-a/attachments', { token: 'empA', body: { file_name: 'PR', file_url: 'https://github.com/org/repo/pull/1' } });
  assert.equal(aPost.status, 201);
  const chkPost = await request('POST', '/v1/task-collaboration/tasks/task-emp-a/checklist', { token: 'empA', body: { title: 'Verify build' } });
  assert.equal(chkPost.status, 201);
  const remPost = await request('POST', '/v1/task-collaboration/tasks/task-emp-a/reminders', { token: 'empA', body: { remind_at: '2026-12-10T10:00:00Z' } });
  assert.equal(remPost.status, 201);
});

test('2. Employee A accessing Employee B task in the same project returns 403', async () => {
  const res = await request('GET', '/v1/task-collaboration/tasks/task-emp-b/comments', { token: 'empA' });
  assert.equal(res.status, 403);
});

test('3. Intern A accessing another intern task in the same project returns 403', async () => {
  const res = await request('GET', '/v1/task-collaboration/tasks/task-int-b/comments', { token: 'internA' });
  assert.equal(res.status, 403);
});

test('4. Intern accessing an employee task returns 403', async () => {
  const res = await request('GET', '/v1/task-collaboration/tasks/task-emp-a/comments', { token: 'internA' });
  assert.equal(res.status, 403);
});

test('5. Employee accessing another employee comments returns 403', async () => {
  const res = await request('GET', '/v1/task-collaboration/tasks/task-emp-b/comments', { token: 'empA' });
  assert.equal(res.status, 403);
});

test('6. Employee adding comments to another employee task returns 403', async () => {
  const res = await request('POST', '/v1/task-collaboration/tasks/task-emp-b/comments', { token: 'empA', body: { body: 'Unauthorized comment' } });
  assert.equal(res.status, 403);
});

test('7. Employee accessing or adding another employee attachments returns 403', async () => {
  const getRes = await request('GET', '/v1/task-collaboration/tasks/task-emp-b/attachments', { token: 'empA' });
  assert.equal(getRes.status, 403);
  const postRes = await request('POST', '/v1/task-collaboration/tasks/task-emp-b/attachments', { token: 'empA', body: { file_name: 'x', file_url: 'https://example.com/x' } });
  assert.equal(postRes.status, 403);
});

test('8. Employee accessing or adding another employee checklist and reminders returns 403', async () => {
  const chkGet = await request('GET', '/v1/task-collaboration/tasks/task-emp-b/checklist', { token: 'empA' });
  assert.equal(chkGet.status, 403);
  const chkPost = await request('POST', '/v1/task-collaboration/tasks/task-emp-b/checklist', { token: 'empA', body: { title: 'Tamper' } });
  assert.equal(chkPost.status, 403);
  const remGet = await request('GET', '/v1/task-collaboration/tasks/task-emp-b/reminders', { token: 'empA' });
  assert.equal(remGet.status, 403);
  const remPost = await request('POST', '/v1/task-collaboration/tasks/task-emp-b/reminders', { token: 'empA', body: { remind_at: '2026-12-10T10:00:00Z' } });
  assert.equal(remPost.status, 403);
});

test('9. Authorized manager accessing in-scope project and non-project tasks is allowed', async () => {
  const projTask = await request('GET', '/v1/task-collaboration/tasks/task-emp-b/comments', { token: 'mgrOwner' });
  assert.equal(projTask.status, 200);
  const scopedTask = await request('GET', '/v1/task-collaboration/tasks/task-scoped-no-proj/comments', { token: 'mgrOwner' });
  assert.equal(scopedTask.status, 200);
});

test('10. Unauthorized manager accessing non-owned project (even as team member) or out-of-scope task returns 403', async () => {
  const nonOwnedProj = await request('GET', '/v1/task-collaboration/tasks/task-emp-b/comments', { token: 'mgrOther' });
  assert.equal(nonOwnedProj.status, 403);
  const outOfScope = await request('GET', '/v1/task-collaboration/tasks/task-scoped-no-proj/comments', { token: 'mgrOther' });
  assert.equal(outOfScope.status, 403);
});

test('11. Unauthenticated request returns 401', async () => {
  const res = await request('GET', '/v1/task-collaboration/tasks/task-emp-a/comments');
  assert.equal(res.status, 401);
});

test('12. SUPER_ADMIN retains authorized administrative access', async () => {
  const res = await request('GET', '/v1/task-collaboration/tasks/task-emp-b/comments', { token: 'admin' });
  assert.equal(res.status, 200);
});
