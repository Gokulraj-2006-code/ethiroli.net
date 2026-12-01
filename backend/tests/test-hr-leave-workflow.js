import test, { after, before, mock } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import express from 'express';
import pool from '../src/config/database.js';
import Session from '../src/models/Session.js';
import leaveRoutes from '../src/routes/leaveRoutes.js';
import { applyLeave as empApplyLeave, getLeavesAndBalances } from '../src/controllers/employeePortalController.js';
import { authenticate } from '../src/middleware/auth.js';
import { requireRole } from '../src/middleware/rbac.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const USERS = {
  emp1: { user_id: 'emp-1', role: 'EMPLOYEE', email: 'emp1@example.com', full_name: 'Employee One', is_active: 1, branch_id: 'b1', department_id: 'd1' },
  emp2: { user_id: 'emp-2', role: 'EMPLOYEE', email: 'emp2@example.com', full_name: 'Employee Two', is_active: 1, branch_id: 'b2', department_id: 'd2' },
  intern1: { user_id: 'int-1', role: 'INTERN', email: 'int1@example.com', full_name: 'Intern One', is_active: 1, branch_id: 'b1', department_id: 'd1' },
  hrScoped: { user_id: 'hr-1', role: 'HR', email: 'hr1@example.com', full_name: 'HR Branch 1', is_active: 1 },
  hrGlobal: { user_id: 'hr-2', role: 'HR', email: 'hr2@example.com', full_name: 'HR Global', is_active: 1 },
  mgr: { user_id: 'mgr-1', role: 'PROJECT_MANAGER', email: 'mgr@example.com', full_name: 'Project Manager', is_active: 1 },
  sales: { user_id: 'sales-1', role: 'SALES', email: 'sales@example.com', full_name: 'Sales User', is_active: 1 }
};

const SCOPES = [
  { manager_user_id: 'hr-1', branch_id: 'b1', department_id: null }
];

const LEAVES = [];
const BALANCES = [
  { id: 'bal-1', user_id: 'emp-1', leave_type: 'CASUAL', total_credited: 12, consumed: 0, balance: 12, financial_year: '2026' }
];
const NOTIFICATIONS = [];
const FEEDS = [];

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

    const res = new EventEmitter();
    res.statusCode = 200;
    res.headers = {};
    res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
    res.getHeader = (k) => res.headers[k.toLowerCase()];
    res.removeHeader = (k) => { delete res.headers[k.toLowerCase()]; };
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (payload) => { resolve({ status: res.statusCode, body: payload }); return res; };
    res.send = (payload) => {
      let parsed = payload;
      if (typeof payload === 'string') { try { parsed = JSON.parse(payload); } catch { /* raw */ } }
      resolve({ status: res.statusCode, body: parsed });
      return res;
    };
    res.end = () => resolve({ status: res.statusCode, body: null });

    app.handle(req, res, (err) => {
      if (err) reject(err);
      else resolve({ status: res.statusCode, body: null });
    });
  });
}

function handleSql(sql, params = []) {
  const q = String(sql).replace(/\s+/g, ' ').trim();
  if (q.startsWith('SELECT branch_id, department_id FROM manager_scopes')) {
    return [SCOPES.filter((s) => s.manager_user_id === params[0]), []];
  }
  if (q.includes('FROM manager_scopes s')) {
    const [mgrId, targetId] = params;
    const u = Object.values(USERS).find((x) => x.user_id === targetId);
    const ok = SCOPES.some((s) => s.manager_user_id === mgrId && u && s.branch_id === u.branch_id);
    return [ok ? [{ 1: 1 }] : [], []];
  }
  if (q.startsWith("SELECT id FROM users WHERE role='HR'")) {
    return [Object.values(USERS).filter((u) => u.role === 'HR').map((u) => ({ id: u.user_id })), []];
  }
  if (q.startsWith('SELECT id, full_name, role FROM users WHERE id IN')) {
    return [params.map((id) => {
      const u = Object.values(USERS).find((x) => x.user_id === id);
      return u ? { id: u.user_id, full_name: u.full_name, role: u.role } : null;
    }).filter(Boolean), []];
  }
  if (q.startsWith('SELECT * FROM leave_balances WHERE user_id = ?')) {
    return [BALANCES.filter((b) => b.user_id === params[0] && b.financial_year === params[1]), []];
  }
  if (q.startsWith('UPDATE leave_balances SET consumed = consumed + ?')) {
    const [days, uid, ltype, fy] = params;
    const row = BALANCES.find((b) => b.user_id === uid && b.leave_type === ltype && b.financial_year === fy);
    if (row) {
      row.consumed += Number(days);
      row.balance = Math.max(0, row.total_credited - row.consumed);
    }
    return [{ affectedRows: row ? 1 : 0 }, []];
  }
  if (q.includes('FROM leaves') && q.includes('start_date <= ? AND end_date >= ?')) {
    const uid = params[0];
    const hasExclude = q.includes('id<>?');
    const excludeId = hasExclude ? params[1] : null;
    const end = hasExclude ? params[2] : params[1];
    const start = hasExclude ? params[3] : params[2];
    const matches = LEAVES.filter((l) =>
      l.user_id === uid &&
      (!excludeId || l.id !== excludeId) &&
      (hasExclude ? l.status === 'APPROVED' : ['PENDING', 'APPROVED'].includes(l.status)) &&
      l.start_date <= end && l.end_date >= start
    );
    return [matches, []];
  }
  if (q.startsWith('INSERT INTO leaves')) {
    const [id, user_id, leave_type, start_date, end_date, reason] = params;
    LEAVES.push({
      id, user_id, leave_type, start_date, end_date, reason,
      status: 'PENDING', approved_by: null, review_note: null,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    });
    return [{ affectedRows: 1 }, []];
  }
  if (q.startsWith('SELECT * FROM leaves WHERE id = ?')) {
    const found = LEAVES.find((l) => l.id === params[0]);
    if (!found) return [[], []];
    const u = Object.values(USERS).find((x) => x.user_id === found.user_id);
    return [[{ ...found, full_name: u?.full_name || null, email: u?.email || null }], []];
  }
  if (q.startsWith('SELECT user_id FROM leaves WHERE id=?')) {
    const found = LEAVES.find((l) => l.id === params[0]);
    return [found ? [{ user_id: found.user_id }] : [], []];
  }
  if (q.startsWith('SELECT id,status,leave_type,start_date,end_date,user_id FROM leaves WHERE id=? FOR UPDATE')) {
    const found = LEAVES.find((l) => l.id === params[0]);
    return [found ? [found] : [], []];
  }
  if (q.startsWith('UPDATE leaves SET status=?, approved_by=?, review_note=? WHERE id=?')) {
    const [status, approved_by, review_note, id] = params;
    const found = LEAVES.find((l) => l.id === id && l.status === 'PENDING');
    if (found) {
      found.status = status;
      found.approved_by = approved_by;
      found.review_note = review_note;
      found.updated_at = new Date().toISOString();
    }
    return [{ affectedRows: found ? 1 : 0 }, []];
  }
  if (q.startsWith('UPDATE leaves SET status = ? WHERE id = ?')) {
    const [status, id] = params;
    const found = LEAVES.find((l) => l.id === id);
    if (found) found.status = status;
    return [{ affectedRows: found ? 1 : 0 }, []];
  }
  if (q.includes('FROM leaves l JOIN users u')) {
    let list = [...LEAVES];
    let idx = 0;
    if (q.includes('AND l.status = ?')) { const st = params[idx++]; list = list.filter((l) => l.status === st); }
    if (q.includes('AND l.user_id = ?')) { const uid = params[idx++]; list = list.filter((l) => l.user_id === uid); }
    if (q.includes('COALESCE(e.branch_id, i.branch_id) = ?')) {
      const branchId = params[idx++];
      list = list.filter((l) => {
        const u = Object.values(USERS).find((x) => x.user_id === l.user_id);
        return u?.branch_id === branchId;
      });
    }
    return [list.map((l) => {
      const u = Object.values(USERS).find((x) => x.user_id === l.user_id);
      const rev = l.approved_by ? Object.values(USERS).find((x) => x.user_id === l.approved_by) : null;
      return {
        ...l,
        full_name: u?.full_name || null,
        email: u?.email || null,
        requester_role: u?.role || null,
        approved_by_name: rev?.full_name || null,
        branch_id: u?.branch_id || null,
        department_name: 'Engineering',
        days_count: 2
      };
    }), []];
  }
  if (q.startsWith('SELECT id FROM notifications')) return [[], []];
  if (q.startsWith('INSERT INTO notifications')) {
    NOTIFICATIONS.push({ id: params[0], recipient: params[1], type: params[2], title: params[3], message: params[4], action_url: params[8] });
    return [{ affectedRows: 1 }, []];
  }
  if (q.startsWith('INSERT INTO activity_feeds')) {
    FEEDS.push({ id: params[0], user_id: params[1], event_type: params[3] });
    return [{ affectedRows: 1 }, []];
  }
  if (q.startsWith('INSERT INTO audit_logs') || q.startsWith('SELECT id FROM users WHERE id=? FOR UPDATE')) {
    return [[{ id: params[0] }], []];
  }
  return [[], []];
}

before(() => {
  mock.method(Session, 'findByToken', async (token) => USERS[token] || null);
  mock.method(pool, 'execute', async (sql, params) => handleSql(sql, params));
  mock.method(pool, 'getConnection', async () => ({
    beginTransaction: async () => {},
    execute: async (sql, params) => handleSql(sql, params),
    commit: async () => {},
    rollback: async () => {},
    release: () => {}
  }));

  app = express();
  app.use('/v1', leaveRoutes);
  app.get('/v1/employee/leaves', authenticate, requireRole('EMPLOYEE', 'INTERN'), getLeavesAndBalances);
  app.post('/v1/employee/leaves', authenticate, requireRole('EMPLOYEE', 'INTERN'), empApplyLeave);
  app.use(errorHandler);
});

after(() => mock.restoreAll());

let empLeaveId;
let internLeaveId;
let emp2LeaveId;
let cancelLeaveId;

test('1. Employee submits a leave request successfully and notifies HR', async () => {
  const beforeNotifs = NOTIFICATIONS.length;
  const res = await request('POST', '/v1/employee/leaves', {
    token: 'emp1',
    body: { leave_type: 'CASUAL', start_date: '2026-12-10', end_date: '2026-12-11', reason: 'Family event' }
  });
  assert.equal(res.status, 201);
  empLeaveId = res.body.data.id;
  assert.ok(empLeaveId);
  const hrNotifs = NOTIFICATIONS.slice(beforeNotifs).filter((n) => n.type === 'LEAVE_REQUEST');
  assert.ok(hrNotifs.length >= 1);
  assert.equal(hrNotifs[0].action_url, '/app/hr/leaves');
});

test('2. Intern submits a leave request successfully and notifies HR', async () => {
  const res = await request('POST', '/v1/employee/leaves', {
    token: 'intern1',
    body: { leave_type: 'SICK', start_date: '2026-12-15', end_date: '2026-12-15', reason: 'Medical checkup' }
  });
  assert.equal(res.status, 201);
  internLeaveId = res.body.data.id;
  assert.ok(internLeaveId);
});

test('3. New requests appear in the HR Portal', async () => {
  const res = await request('GET', '/v1/leaves', { token: 'hrGlobal' });
  assert.equal(res.status, 200);
  const ids = res.body.data.map((l) => l.id);
  assert.ok(ids.includes(empLeaveId));
  assert.ok(ids.includes(internLeaveId));
});

test('4 & 13. HR approves pending request and updates leave balance once', async () => {
  const res = await request('PATCH', `/v1/leaves/${empLeaveId}/status`, {
    token: 'hrScoped',
    body: { status: 'APPROVED', review_note: 'Approved by HR' }
  });
  assert.equal(res.status, 200);
  assert.equal(BALANCES[0].consumed, 2);
});

test('5. HR rejects pending request with mandatory reason', async () => {
  const noReason = await request('PATCH', `/v1/leaves/${internLeaveId}/status`, {
    token: 'hrScoped',
    body: { status: 'REJECTED', review_note: '' }
  });
  assert.equal(noReason.status, 400);

  const ok = await request('PATCH', `/v1/leaves/${internLeaveId}/status`, {
    token: 'hrScoped',
    body: { status: 'REJECTED', review_note: 'Critical sprint deadline' }
  });
  assert.equal(ok.status, 200);
});

test('6. Employee and Intern see updated HR decision and reason', async () => {
  const empRes = await request('GET', '/v1/employee/leaves', { token: 'emp1' });
  assert.equal(empRes.status, 200);
  const myEmpLeave = empRes.body.data.requests.find((r) => r.id === empLeaveId);
  assert.equal(myEmpLeave.status, 'APPROVED');
  assert.equal(myEmpLeave.review_note, 'Approved by HR');

  const intRes = await request('GET', '/v1/employee/leaves', { token: 'intern1' });
  assert.equal(intRes.status, 200);
  const myIntLeave = intRes.body.data.requests.find((r) => r.id === internLeaveId);
  assert.equal(myIntLeave.status, 'REJECTED');
  assert.equal(myIntLeave.review_note, 'Critical sprint deadline');
});

test('7. Employee cannot view another employee leave request', async () => {
  const res = await request('GET', `/v1/leaves/${internLeaveId}`, { token: 'emp1' });
  assert.equal(res.status, 403);
});

test('8. Employee cannot approve or reject leave requests', async () => {
  const res = await request('PATCH', `/v1/leaves/${empLeaveId}/status`, {
    token: 'emp1',
    body: { status: 'APPROVED' }
  });
  assert.equal(res.status, 403);
});

test('9. Manager cannot list, approve, or reject HR-directed leave requests', async () => {
  const listRes = await request('GET', '/v1/leaves', { token: 'mgr' });
  assert.equal(listRes.status, 403);
  const approveRes = await request('PATCH', `/v1/leaves/${empLeaveId}/status`, {
    token: 'mgr',
    body: { status: 'APPROVED' }
  });
  assert.equal(approveRes.status, 403);
});

test('10. Unauthorized users cannot access HR leave APIs', async () => {
  const unauth = await request('GET', '/v1/leaves');
  assert.equal(unauth.status, 401);
  const salesRes = await request('GET', '/v1/leaves', { token: 'sales' });
  assert.equal(salesRes.status, 403);
});

test('11. HR cannot access or decide requests outside authorized organization scope', async () => {
  const createRes = await request('POST', '/v1/employee/leaves', {
    token: 'emp2',
    body: { leave_type: 'CASUAL', start_date: '2026-12-20', end_date: '2026-12-20', reason: 'Branch 2 leave' }
  });
  assert.equal(createRes.status, 201);
  emp2LeaveId = createRes.body.data.id;

  const listRes = await request('GET', '/v1/leaves', { token: 'hrScoped' });
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.data.some((l) => l.id === emp2LeaveId), false);

  const decideRes = await request('PATCH', `/v1/leaves/${emp2LeaveId}/status`, {
    token: 'hrScoped',
    body: { status: 'APPROVED' }
  });
  assert.equal(decideRes.status, 403);
});

test('12 & 14. Duplicate approvals/rejections prevented, cancellation works, and cancelled cannot be approved', async () => {
  const dupApprove = await request('PATCH', `/v1/leaves/${empLeaveId}/status`, {
    token: 'hrScoped',
    body: { status: 'APPROVED' }
  });
  assert.equal(dupApprove.status, 400);
  assert.equal(BALANCES[0].consumed, 2);

  const dupReject = await request('PATCH', `/v1/leaves/${internLeaveId}/status`, {
    token: 'hrScoped',
    body: { status: 'REJECTED', review_note: 'Again' }
  });
  assert.equal(dupReject.status, 400);

  const createCancel = await request('POST', '/v1/employee/leaves', {
    token: 'emp1',
    body: { leave_type: 'CASUAL', start_date: '2026-12-28', end_date: '2026-12-28', reason: 'To cancel' }
  });
  assert.equal(createCancel.status, 201);
  cancelLeaveId = createCancel.body.data.id;

  const cancelRes = await request('PATCH', `/v1/leaves/${cancelLeaveId}/cancel`, { token: 'emp1' });
  assert.equal(cancelRes.status, 200);

  const approveCancelled = await request('PATCH', `/v1/leaves/${cancelLeaveId}/status`, {
    token: 'hrScoped',
    body: { status: 'APPROVED' }
  });
  assert.equal(approveCancelled.status, 400);
});

test('15. Manager can apply for leave to HR, view own status, and see HR approval', async () => {
  const beforeNotifs = NOTIFICATIONS.length;
  const applyRes = await request('POST', '/v1/leaves', {
    token: 'mgr',
    body: { leave_type: 'CASUAL', start_date: '2026-12-22', end_date: '2026-12-23', reason: 'Family travel' }
  });
  assert.equal(applyRes.status, 201);
  const mgrLeaveId = applyRes.body.data.id;
  assert.ok(mgrLeaveId);

  const hrNotifs = NOTIFICATIONS.slice(beforeNotifs).filter((n) => n.type === 'LEAVE_REQUEST');
  assert.ok(hrNotifs.length >= 1);
  assert.equal(hrNotifs[0].action_url, '/app/hr/leaves');

  const myBefore = await request('GET', '/v1/leaves/my', { token: 'mgr' });
  assert.equal(myBefore.status, 200);
  const mgrReqsBefore = myBefore.body.data.requests;
  assert.equal(mgrReqsBefore.some((r) => r.id === empLeaveId), false);
  const myPending = mgrReqsBefore.find((r) => r.id === mgrLeaveId);
  assert.equal(myPending?.status, 'PENDING');

  const hrList = await request('GET', '/v1/leaves', { token: 'hrGlobal' });
  assert.equal(hrList.status, 200);
  assert.ok(hrList.body.data.some((r) => r.id === mgrLeaveId));

  const decisionBeforeNotifs = NOTIFICATIONS.length;
  const approveRes = await request('PATCH', `/v1/leaves/${mgrLeaveId}/status`, {
    token: 'hrGlobal',
    body: { status: 'APPROVED', review_note: 'Approved for PM' }
  });
  assert.equal(approveRes.status, 200);

  const mgrNotifs = NOTIFICATIONS.slice(decisionBeforeNotifs).filter((n) => n.recipient === 'mgr-1');
  assert.ok(mgrNotifs.length >= 1);
  assert.equal(mgrNotifs[0].action_url, '/app/manager/leaves');

  const myAfter = await request('GET', '/v1/leaves/my', { token: 'mgr' });
  assert.equal(myAfter.status, 200);
  const approvedLeave = myAfter.body.data.requests.find((r) => r.id === mgrLeaveId);
  assert.equal(approvedLeave?.status, 'APPROVED');
  assert.equal(approvedLeave?.review_note, 'Approved for PM');
});
