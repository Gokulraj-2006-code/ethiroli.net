/**
 * Seed a small, idempotent company-project demo on STAGING ONLY.
 *
 * Run only against the staging database after applying the company-project
 * migrations:
 *   STAGING=true DB_NAME=ethiroli_staging node scripts/seed-sales-demo.js
 *
 * This script refuses to run when STAGING is not exactly "true" or when the
 * selected database is not ethiroli_staging. It never creates external
 * resources and does not change production credentials or data.
 */
import 'dotenv/config';
import pool from '../src/config/database.js';

const PROJECT_ID = 'demo-sales-company-project-001';
const CLIENT_ORDER_ID = 'demo-sales-client-order-001';
const PROJECT_NAME = 'Demo Company Website Delivery';
const CLIENT_PROJECT_NAME = 'Demo Client Website Project';
const CLIENT_NAME = 'Demo Client Pvt Ltd';
const PROJECT_VALUE = 150000;
const CURRENCY = 'INR';

const EXPENSES = [
  {
    id: 'demo-sales-expense-approved-001',
    category: 'SOFTWARE_LICENSE',
    description: 'Approved hosting renewal (demo)',
    amount: 25000,
    status: 'APPROVED',
    vendor: 'Demo Hosting',
    reference_no: 'DEMO-APP-001',
    expense_date: '2026-12-01',
  },
  {
    id: 'demo-sales-expense-pending-001',
    category: 'CONTRACTOR_FEE',
    description: 'Pending QA contractor invoice (demo)',
    amount: 10000,
    status: 'PENDING',
    vendor: 'Demo QA',
    reference_no: 'DEMO-PENDING-001',
    expense_date: '2026-12-02',
  },
  {
    id: 'demo-sales-expense-rejected-001',
    category: 'TRAVEL',
    description: 'Rejected duplicate travel claim (demo)',
    amount: 5000,
    status: 'REJECTED',
    vendor: 'Demo Travel',
    reference_no: 'DEMO-REJECTED-001',
    expense_date: '2026-12-02',
  },
];

async function main() {
  if (process.env.STAGING !== 'true') {
    throw new Error('Refusing to seed demo data: STAGING=true is required.');
  }
  if ((process.env.DB_NAME || '') !== 'ethiroli_staging') {
    throw new Error('Refusing to seed demo data: DB_NAME=ethiroli_staging is required.');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [salesRows] = await connection.execute(
      "SELECT id FROM users WHERE role = 'SALES' AND is_active = 1 ORDER BY id LIMIT 1"
    );
    const [managerRows] = await connection.execute(
      "SELECT id FROM users WHERE role = 'PROJECT_MANAGER' AND is_active = 1 ORDER BY id LIMIT 1"
    );
    const [adminRows] = await connection.execute(
      "SELECT id FROM users WHERE role IN ('ADMIN','SUPER_ADMIN') AND is_active = 1 ORDER BY id LIMIT 1"
    );

    const salesOwnerId = salesRows[0]?.id || adminRows[0]?.id || null;
    if (!salesOwnerId) throw new Error('No active SALES or admin user found.');
    const managerId = managerRows[0]?.id || salesOwnerId;

    await connection.execute(
      `INSERT INTO student_projects
         (id, student_id, name, description, github_repo_url, repo_owner, repo_name, branch,
          is_active, manager_id, assigned_user_ids, priority, due_date, status, project_code,
          project_type, client_id, client_name, client_email, client_phone, category,
          project_value, estimated_cost, currency, start_date, expected_end_date,
          sales_owner_id, updated_by, progress_percent)
       VALUES
         (?, ?, ?, ?, ?, ?, ?, 'main',
          1, ?, ?, 'MEDIUM', '2026-12-15', 'ACTIVE', 'DEMO-PRJ-001',
          'COMPANY', NULL, ?, NULL, NULL, 'WEB',
          ?, 40000, ?, '2026-12-01', '2026-12-15',
          ?, ?, 65)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         description = VALUES(description),
         is_active = 1,
         manager_id = VALUES(manager_id),
         assigned_user_ids = VALUES(assigned_user_ids),
         status = VALUES(status),
         project_type = VALUES(project_type),
         client_name = VALUES(client_name),
         category = VALUES(category),
         project_value = VALUES(project_value),
         estimated_cost = VALUES(estimated_cost),
         currency = VALUES(currency),
         start_date = VALUES(start_date),
         expected_end_date = VALUES(expected_end_date),
         sales_owner_id = VALUES(sales_owner_id),
         updated_by = VALUES(updated_by),
         progress_percent = VALUES(progress_percent)`,
      [
        PROJECT_ID,
        salesOwnerId,
        PROJECT_NAME,
        'Demo company project showing client project name, company project name, expenses, approval state, pending expenses, rejected expenses, and profit.',
        'https://example.invalid/ethiroli-demo/company-website-delivery',
        'ethiroli-demo',
        'company-website-delivery',
        managerId,
        JSON.stringify(managerId === salesOwnerId ? [] : [managerId]),
        CLIENT_NAME,
        PROJECT_VALUE,
        CURRENCY,
        salesOwnerId,
        salesOwnerId,
      ]
    );

    await connection.execute(
      `INSERT INTO client_orders
         (id, order_number, client_id, client_name, title, description, order_value, currency,
          status, order_date, expected_delivery_date, sales_owner_id, converted_project_id, notes)
       VALUES
         (?, 'DEMO-CLIENT-001', NULL, ?, ?, ?, ?, ?,
          'CONVERTED', '2026-11-20', '2026-12-15', ?, ?, 'Demo client project for testing.')
       ON DUPLICATE KEY UPDATE
         client_name = VALUES(client_name),
         title = VALUES(title),
         description = VALUES(description),
         order_value = VALUES(order_value),
         currency = VALUES(currency),
         status = VALUES(status),
         order_date = VALUES(order_date),
         expected_delivery_date = VALUES(expected_delivery_date),
         sales_owner_id = VALUES(sales_owner_id),
         converted_project_id = VALUES(converted_project_id),
         notes = VALUES(notes)`,
      [
        CLIENT_ORDER_ID,
        CLIENT_NAME,
        CLIENT_PROJECT_NAME,
        'Demo client order converted into a company project.',
        PROJECT_VALUE,
        CURRENCY,
        salesOwnerId,
        PROJECT_ID,
      ]
    );

    for (const expense of EXPENSES) {
      await connection.execute(
        `INSERT INTO project_expenses
           (id, project_id, logged_by, category, description, amount, currency, expense_date,
            receipt_url, is_billable, status, approved_by, approved_at, vendor, reference_no)
         VALUES
           (?, ?, ?, ?, ?, ?, ?, ?,
            NULL, 1, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           category = VALUES(category),
           description = VALUES(description),
           amount = VALUES(amount),
           currency = VALUES(currency),
           expense_date = VALUES(expense_date),
           is_billable = VALUES(is_billable),
           status = VALUES(status),
           approved_by = VALUES(approved_by),
           approved_at = VALUES(approved_at),
           vendor = VALUES(vendor),
           reference_no = VALUES(reference_no)`,
        [
          expense.id,
          PROJECT_ID,
          salesOwnerId,
          expense.category,
          expense.description,
          expense.amount,
          CURRENCY,
          expense.expense_date,
          expense.status,
          expense.status === 'APPROVED' ? salesOwnerId : null,
          expense.status === 'APPROVED' ? `${expense.expense_date} 10:00:00` : null,
          expense.vendor,
          expense.reference_no,
        ]
      );
    }

    await connection.commit();

    console.log(`Staging demo seeded: project="${PROJECT_NAME}" clientProject="${CLIENT_PROJECT_NAME}" projectValue=${PROJECT_VALUE} ${CURRENCY}`);
    console.log('Approved expense: 25000; pending expense: 10000; rejected expense: 5000; profit after approved expenses: 125000');
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

main()
  .then(() => pool.end())
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error(`Sales demo seed failed: ${error.message}`);
    await pool.end().catch(() => {});
    process.exit(1);
  });
