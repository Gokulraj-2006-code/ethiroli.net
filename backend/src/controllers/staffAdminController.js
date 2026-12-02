import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import pool from '../config/database.js';
import { encrypt, encryptDeterministic, decrypt } from '../config/encryption.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { success } from '../utils/response.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';

export const ALLOWED_STAFF_ROLES = ['HR', 'PROJECT_MANAGER', 'SALES', 'EMPLOYEE', 'INTERN'];
const STAFF_ROLE_SQL = ALLOWED_STAFF_ROLES.map(() => '?').join(',');

const parsePreferences = (value) => {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch { return {}; }
};

const safeDecrypt = (value) => {
  if (!value) return null;
  const dec = decrypt(value);
  return String(value).includes(':') && dec === value ? null : dec;
};

const generateStaffCode = (prefix) =>
  `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

async function resolveOrgRefs(conn, { department, designation }) {
  let departmentId = null;
  let subRoleId = null;
  if (department) {
    const [deptRows] = await conn.execute(
      'SELECT department_id FROM departments WHERE LOWER(department_name) = LOWER(?) LIMIT 1',
      [department]
    );
    departmentId = deptRows[0]?.department_id ?? null;
  }
  if (designation) {
    const [subRows] = await conn.execute(
      'SELECT id FROM organizational_sub_roles WHERE LOWER(name) = LOWER(?) LIMIT 1',
      [designation]
    );
    subRoleId = subRows[0]?.id ?? null;
  }
  return { departmentId, subRoleId };
}

async function syncStaffRoleProfile(conn, { userId, role, branchId, department, designation, joiningDate, isActive }) {
  if (role === 'PROJECT_MANAGER') {
    if (branchId !== undefined) {
      await conn.execute('DELETE FROM manager_scopes WHERE manager_user_id=?', [userId]);
      if (branchId) {
        await conn.execute(
          'INSERT INTO manager_scopes (id, manager_user_id, branch_id, department_id) VALUES (?,?,?,NULL)',
          [crypto.randomUUID(), userId, branchId]
        );
      }
    }
    return;
  }

  await conn.execute('DELETE FROM manager_scopes WHERE manager_user_id=?', [userId]);

  if (role === 'EMPLOYEE') {
    const { departmentId, subRoleId } = await resolveOrgRefs(conn, { department, designation });
    const [existing] = await conn.execute('SELECT id FROM employees WHERE user_id=? LIMIT 1', [userId]);
    const accountStatus = isActive === 0 ? 'INACTIVE' : 'ACTIVE';
    if (existing.length) {
      const updates = ['account_status=?'];
      const params = [accountStatus];
      if (branchId !== undefined) { updates.push('branch_id=?'); params.push(branchId || null); }
      if (department !== undefined) { updates.push('department=?', 'department_id=?'); params.push(department || null, departmentId); }
      if (designation !== undefined) { updates.push('designation=?', 'sub_role_id=?'); params.push(designation || null, subRoleId); }
      if (joiningDate !== undefined) { updates.push('date_of_joining=?'); params.push(joiningDate || null); }
      params.push(userId);
      await conn.execute(`UPDATE employees SET ${updates.join(', ')} WHERE user_id=?`, params);
    } else {
      await conn.execute(
        `INSERT INTO employees (id, user_id, employee_code, department, designation, branch_id, department_id, sub_role_id, account_status, date_of_joining)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [
          crypto.randomUUID(),
          userId,
          generateStaffCode('ETH-EMP'),
          department || null,
          designation || null,
          branchId || null,
          departmentId,
          subRoleId,
          accountStatus,
          joiningDate || null,
        ]
      );
    }
  } else if (role === 'INTERN') {
    const { departmentId, subRoleId } = await resolveOrgRefs(conn, { department, designation });
    const [existing] = await conn.execute('SELECT id FROM interns WHERE user_id=? LIMIT 1', [userId]);
    const accountStatus = isActive === 0 ? 'INACTIVE' : 'ACTIVE';
    if (existing.length) {
      const updates = ['account_status=?', 'status=?'];
      const params = [accountStatus, accountStatus];
      if (branchId !== undefined) { updates.push('branch_id=?'); params.push(branchId || null); }
      if (department !== undefined) { updates.push('department_id=?'); params.push(departmentId); }
      if (designation !== undefined) { updates.push('sub_role_id=?', 'project_target=?'); params.push(subRoleId, designation || 'Full Stack Development'); }
      if (joiningDate !== undefined) { updates.push('start_date=?'); params.push(joiningDate || null); }
      params.push(userId);
      await conn.execute(`UPDATE interns SET ${updates.join(', ')} WHERE user_id=?`, params);
    } else {
      const startDate = joiningDate || new Date().toISOString().slice(0, 10);
      await conn.execute(
        `INSERT INTO interns (id, user_id, employee_code, branch_id, department_id, sub_role_id, project_target, account_status, status, start_date)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [
          crypto.randomUUID(),
          userId,
          generateStaffCode('ETH-INT'),
          branchId || null,
          departmentId,
          subRoleId,
          designation || 'Full Stack Development',
          accountStatus,
          accountStatus,
          startDate,
        ]
      );
    }
  }
}

export const listStaff = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT u.id, u.email, u.full_name, u.phone, u.role, u.is_active, u.created_at, u.preferences,
            (SELECT s.branch_id FROM manager_scopes s WHERE s.manager_user_id = u.id ORDER BY s.branch_id LIMIT 1) AS scope_branch_id,
            e.branch_id AS emp_branch_id, e.department AS emp_department, e.designation AS emp_designation,
            DATE_FORMAT(e.date_of_joining, '%Y-%m-%d') AS emp_joining_date,
            i.branch_id AS intern_branch_id, d.department_name AS intern_department,
            COALESCE(sr.name, i.project_target) AS intern_designation,
            DATE_FORMAT(i.start_date, '%Y-%m-%d') AS intern_start_date
     FROM users u
     LEFT JOIN employees e ON e.user_id = u.id
     LEFT JOIN interns i ON i.user_id = u.id
     LEFT JOIN departments d ON d.department_id = i.department_id
     LEFT JOIN organizational_sub_roles sr ON sr.id = i.sub_role_id
     WHERE u.role IN (${STAFF_ROLE_SQL})
     ORDER BY u.is_active DESC, FIELD(u.role, ${STAFF_ROLE_SQL}), u.created_at DESC`,
    [...ALLOWED_STAFF_ROLES, ...ALLOWED_STAFF_ROLES]
  );

  const result = rows.map((r) => {
    const prefs = parsePreferences(r.preferences);
    const branchId = r.scope_branch_id || r.emp_branch_id || r.intern_branch_id || prefs.branch_id || null;
    return {
      id: r.id,
      email: safeDecrypt(r.email),
      full_name: safeDecrypt(r.full_name),
      phone: safeDecrypt(r.phone),
      role: r.role,
      is_active: r.is_active,
      created_at: r.created_at,
      branch_id: branchId,
      branch_name: null,
      department: r.emp_department || r.intern_department || prefs.department || null,
      designation: r.emp_designation || r.intern_designation || prefs.designation || null,
      joining_date: r.emp_joining_date || r.intern_start_date || prefs.joining_date || null,
    };
  });

  const branchIds = [...new Set(result.map((r) => r.branch_id).filter(Boolean))];
  if (branchIds.length) {
    const placeholders = branchIds.map(() => '?').join(',');
    const [branches] = await pool.execute(`SELECT id, name FROM branches WHERE id IN (${placeholders})`, branchIds);
    const map = new Map(branches.map((b) => [b.id, b.name]));
    result.forEach((r) => { r.branch_name = r.branch_id ? (map.get(r.branch_id) || null) : null; });
  }
  return success(res, 200, result);
});

export const createStaff = asyncHandler(async (req, res) => {
  const fullName = String(req.body.full_name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const role = String(req.body.role || '').trim().toUpperCase();
  const branchId = req.body.branch_id;
  const department = String(req.body.department || '').trim();
  const designation = String(req.body.designation || '').trim();
  const joiningDate = req.body.joining_date || null;
  const password = String(req.body.password || '');
  const confirmPassword = String(req.body.confirm_password || '');

  if (!fullName || !email || !role || !branchId || !department || !designation || !password) {
    throw new BadRequestError('All required fields must be provided');
  }
  if (!ALLOWED_STAFF_ROLES.includes(role)) {
    throw new BadRequestError(`Role must be one of: ${ALLOWED_STAFF_ROLES.join(', ')}`);
  }
  if (password.length < 8) throw new BadRequestError('Password must be at least 8 characters');
  if (confirmPassword && password !== confirmPassword) throw new BadRequestError('Passwords do not match');

  const encEmail = encryptDeterministic(email);
  const [existing] = await pool.execute('SELECT id FROM users WHERE email=?', [encEmail]);
  if (existing.length) throw new BadRequestError('Email already registered');

  const userId = crypto.randomUUID();
  const hash = await bcrypt.hash(password, 12);
  const encName = encrypt(fullName);
  const encPhone = phone ? encrypt(phone) : null;
  const preferences = JSON.stringify({ department, designation, joining_date: joiningDate, branch_id: branchId });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(
      'INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active, preferences) VALUES (?,?,?,?,?,?,1,?)',
      [userId, encEmail, hash, encName, encPhone, role, preferences]
    );
    await conn.execute(
      `INSERT INTO user_credentials (user_id, password_hash, password_algo, failed_login_attempts, lockout_until, requires_password_change, password_history)
       VALUES (?,?, 'BCRYPT', 0, NULL, FALSE, ?)`,
      [userId, hash, JSON.stringify([hash])]
    );
    await syncStaffRoleProfile(conn, {
      userId,
      role,
      branchId,
      department,
      designation,
      joiningDate,
      isActive: 1,
    });
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  return success(res, 201, { id: userId, email, role }, 'Staff account created successfully');
});

export const updateStaff = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const [rows] = await pool.execute(
    `SELECT id, role, is_active, preferences FROM users WHERE id=? AND role IN (${STAFF_ROLE_SQL})`,
    [id, ...ALLOWED_STAFF_ROLES]
  );
  if (!rows.length) throw new NotFoundError('Staff account not found');
  const existingRole = rows[0].role;
  const existingActive = rows[0].is_active;
  const existingPrefs = parsePreferences(rows[0].preferences);

  const fullName = req.body.full_name !== undefined ? String(req.body.full_name || '').trim() : undefined;
  const email = req.body.email !== undefined ? String(req.body.email || '').trim().toLowerCase() : undefined;
  const phone = req.body.phone !== undefined ? String(req.body.phone || '').trim() : undefined;
  const role = req.body.role !== undefined ? String(req.body.role || '').trim().toUpperCase() : undefined;
  const branchId = req.body.branch_id !== undefined ? req.body.branch_id : undefined;
  const department = req.body.department !== undefined ? String(req.body.department || '').trim() : undefined;
  const designation = req.body.designation !== undefined ? String(req.body.designation || '').trim() : undefined;
  const joiningDate = req.body.joining_date !== undefined ? (req.body.joining_date || null) : undefined;
  const password = req.body.password !== undefined ? String(req.body.password || '') : undefined;
  const isActive = req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : undefined;

  if (role !== undefined && !ALLOWED_STAFF_ROLES.includes(role)) {
    throw new BadRequestError(`Role must be one of: ${ALLOWED_STAFF_ROLES.join(', ')}`);
  }
  if (password !== undefined && password !== '' && password.length < 8) throw new BadRequestError('Password must be at least 8 characters');
  if (password !== undefined && password !== '' && req.body.confirm_password !== undefined && password !== String(req.body.confirm_password || '')) throw new BadRequestError('Passwords do not match');

  if (email !== undefined && email !== '') {
    const encEmail = encryptDeterministic(email);
    const [existing] = await pool.execute('SELECT id FROM users WHERE email=? AND id<>?', [encEmail, id]);
    if (existing.length) throw new BadRequestError('Email already registered');
  }

  const prefs = { ...existingPrefs };
  if (department !== undefined) prefs.department = department;
  if (designation !== undefined) prefs.designation = designation;
  if (joiningDate !== undefined) prefs.joining_date = joiningDate;
  if (branchId !== undefined) prefs.branch_id = branchId;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const updates = [];
    const params = [];
    if (fullName !== undefined) { updates.push('full_name=?'); params.push(fullName ? encrypt(fullName) : null); }
    if (email !== undefined && email !== '') { updates.push('email=?'); params.push(encryptDeterministic(email)); }
    if (phone !== undefined) { updates.push('phone=?'); params.push(phone ? encrypt(phone) : null); }
    if (role !== undefined) { updates.push('role=?'); params.push(role); }
    if (isActive !== undefined) { updates.push('is_active=?'); params.push(isActive); }
    updates.push('preferences=?'); params.push(JSON.stringify(prefs));
    if (updates.length) {
      params.push(id);
      await conn.execute(`UPDATE users SET ${updates.join(', ')} WHERE id=?`, params);
    }
    if (password) {
      const hash = await bcrypt.hash(password, 12);
      await conn.execute('UPDATE users SET password_hash=? WHERE id=?', [hash, id]);
      await conn.execute(
        `INSERT INTO user_credentials (user_id, password_hash, password_algo, failed_login_attempts, lockout_until, requires_password_change, password_history)
         VALUES (?,?, 'BCRYPT', 0, NULL, FALSE, ?)
         ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash), password_updated_at=NOW(), requires_password_change=FALSE, password_history=VALUES(password_history)`,
        [id, hash, JSON.stringify([hash])]
      );
    }

    const newRole = role !== undefined ? role : existingRole;
    await syncStaffRoleProfile(conn, {
      userId: id,
      role: newRole,
      branchId: branchId !== undefined ? branchId : prefs.branch_id,
      department: department !== undefined ? department : prefs.department,
      designation: designation !== undefined ? designation : prefs.designation,
      joiningDate: joiningDate !== undefined ? joiningDate : prefs.joining_date,
      isActive: isActive !== undefined ? isActive : existingActive,
    });
    if (isActive === 0) await conn.execute('DELETE FROM sessions WHERE user_id=?', [id]);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  return success(res, 200, { id }, 'Staff account updated successfully');
});

async function setStaffActiveState(id, isActive) {
  const activeFlag = isActive ? 1 : 0;
  const accountStatus = isActive ? 'ACTIVE' : 'INACTIVE';
  await pool.execute(
    `UPDATE users SET is_active=? WHERE id=? AND role IN (${STAFF_ROLE_SQL})`,
    [activeFlag, id, ...ALLOWED_STAFF_ROLES]
  );
  await pool.execute('UPDATE employees SET account_status=? WHERE user_id=?', [accountStatus, id]).catch(() => {});
  await pool.execute('UPDATE interns SET account_status=?, status=? WHERE user_id=?', [accountStatus, accountStatus, id]).catch(() => {});
  if (!isActive) await pool.execute('DELETE FROM sessions WHERE user_id=?', [id]);
}

export const toggleStaffStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;
  await setStaffActiveState(id, Boolean(is_active));
  return success(res, 200, { id, is_active: Boolean(is_active) }, 'Status updated');
});

export const deactivateStaff = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await setStaffActiveState(id, false);
  return success(res, 200, { id, is_active: false }, 'Staff account deactivated');
});

export const activateStaff = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await setStaffActiveState(id, true);
  return success(res, 200, { id, is_active: true }, 'Staff account activated');
});

export default { listStaff, createStaff, updateStaff, toggleStaffStatus, deactivateStaff, activateStaff };
