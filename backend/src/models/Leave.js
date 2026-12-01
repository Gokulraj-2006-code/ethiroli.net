import crypto from 'crypto';
import pool from '../config/database.js';
import { decrypt } from '../config/encryption.js';
import { dateOnly } from '../utils/dateOnly.js';

/** Safely decrypt an encrypted value, returning null if decryption fails
 *  (i.e. decrypt() returns the input unchanged). Prevents raw ciphertext
 *  from leaking into the UI. */
const safeDecryptName = (v) => {
  if (!v) return null;
  const decrypted = decrypt(v);
  return decrypted === v ? null : decrypted;
};

export default class Leave {
  static format(row) {
    if (!row) return null;
    const name = row.full_name ? safeDecryptName(row.full_name) : (row.user_name || null);
    return {
      ...row,
      start_date: dateOnly(row.start_date),
      end_date: dateOnly(row.end_date),
      full_name: name,
      user_name: name,
      employee_name: name,
      email: row.email ? safeDecryptName(row.email) : null,
      approved_by_name: row.approved_by_name ? safeDecryptName(row.approved_by_name) : null,
      employee_code: row.employee_code || null,
      department_name: row.department_name || 'General',
      branch_id: row.branch_id || null,
      branch_name: row.branch_name || null,
      requester_role: row.requester_role || null,
      days_count: row.days_count != null ? Number(row.days_count) : null
    };
  }

  static async findById(id) {
    const [rows] = await pool.execute('SELECT * FROM leaves WHERE id = ?', [id]);
    return rows.length > 0 ? this.format(rows[0]) : null;
  }

  static async create({ id = crypto.randomUUID(), user_id, leave_type, start_date, end_date, reason }) {
    await pool.execute(
      `INSERT INTO leaves (id, user_id, leave_type, start_date, end_date, reason)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, user_id, leave_type, start_date, end_date, reason]
    );
    return id;
  }

  static async update(id, updates) {
    const queryParts = [];
    const values = [];

    if (updates.leave_type !== undefined) { queryParts.push('leave_type = ?'); values.push(updates.leave_type); }
    if (updates.start_date !== undefined) { queryParts.push('start_date = ?'); values.push(updates.start_date); }
    if (updates.end_date !== undefined) { queryParts.push('end_date = ?'); values.push(updates.end_date); }
    if (updates.reason !== undefined) { queryParts.push('reason = ?'); values.push(updates.reason); }
    if (updates.status !== undefined) { queryParts.push('status = ?'); values.push(updates.status); }
    if (updates.approved_by !== undefined) { queryParts.push('approved_by = ?'); values.push(updates.approved_by); }
    if (updates.approval_chain_step !== undefined) { queryParts.push('approval_chain_step = ?'); values.push(updates.approval_chain_step); }
    // The reviewer's comment. Recorded so the employee sees WHY a request was
    // declined, rather than only that it was.
    if (updates.review_note !== undefined) { queryParts.push('review_note = ?'); values.push(updates.review_note); }

    if (queryParts.length === 0) return;
    values.push(id);
    await pool.execute(`UPDATE leaves SET ${queryParts.join(', ')} WHERE id = ?`, values);
  }

  static async delete(id) {
    await pool.execute('DELETE FROM leaves WHERE id = ?', [id]);
  }

  static async list({ status, user_id, scopeClauses = [], scopeParams = [], limit = 50, offset = 0 } = {}) {
    let query = `
      SELECT l.*, u.full_name, u.email, u.role AS requester_role,
             reviewer.full_name AS approved_by_name,
             COALESCE(e.employee_code, i.employee_code) AS employee_code,
             COALESCE(d.department_name, e.department, 'General') AS department_name,
             COALESCE(e.branch_id, i.branch_id) AS branch_id,
             b.name AS branch_name,
             DATEDIFF(l.end_date, l.start_date) + 1 AS days_count
      FROM leaves l
      JOIN users u ON l.user_id = u.id
      LEFT JOIN users reviewer ON reviewer.id = l.approved_by
      LEFT JOIN employees e ON e.user_id = l.user_id
      LEFT JOIN interns i ON i.user_id = l.user_id
      LEFT JOIN departments d ON d.department_id = COALESCE(e.department_id, i.department_id)
      LEFT JOIN branches b ON b.id = COALESCE(e.branch_id, i.branch_id)
      WHERE 1=1
    `;
    const values = [];

    if (status) { query += ' AND l.status = ?'; values.push(status); }
    if (user_id) { query += ' AND l.user_id = ?'; values.push(user_id); }
    if (Array.isArray(scopeClauses) && scopeClauses.length > 0) {
      query += ` AND (${scopeClauses.join(' OR ')})`;
      values.push(...scopeParams);
    }

    query += ' ORDER BY l.created_at DESC LIMIT ? OFFSET ?';
    values.push(limit, offset);

    const [rows] = await pool.execute(query, values);
    return rows.map(row => this.format(row));
  }

  static async count({ status, user_id } = {}) {
    let query = 'SELECT COUNT(*) as total FROM leaves WHERE 1=1';
    const values = [];

    if (status) { query += ' AND status = ?'; values.push(status); }
    if (user_id) { query += ' AND user_id = ?'; values.push(user_id); }

    const [rows] = await pool.execute(query, values);
    return rows[0].total;
  }

  static async updateStatus(id, status, approved_by) {
    await pool.execute(
      `UPDATE leaves SET status = ?, approved_by = ? WHERE id = ?`,
      [status, approved_by, id]
    );
  }
}
