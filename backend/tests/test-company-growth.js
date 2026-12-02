import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGrowthReport } from '../src/services/companyGrowthService.js';

test('buildGrowthReport computes monthly and yearly workforce, task, project, and order growth', () => {
  const report = buildGrowthReport({
    now: new Date('2026-12-02T10:00:00+05:30'),
    employeeEvents: [
      { joined_at: '2025-11-10' },
      { joined_at: '2026-11-15' },
      { joined_at: '2026-12-01' },
    ],
    internEvents: [
      { joined_at: '2026-11-20' },
      { joined_at: '2026-12-01' },
    ],
    taskEvents: [
      { status: 'COMPLETED', created_at: '2026-11-18', completed_at: '2026-11-22' },
      { status: 'COMPLETED', created_at: '2026-12-01', completed_at: '2026-12-02' },
      { status: 'IN_PROGRESS', created_at: '2026-12-02' },
    ],
    projectEvents: [
      { status: 'COMPLETED', project_value: 100000, started_at: '2025-10-01', completed_at: '2025-12-15' },
      { status: 'ACTIVE', project_value: 250000, started_at: '2026-12-01' },
    ],
    orderEvents: [
      { order_value: 50000, order_date: '2026-12-02' },
    ],
    attendanceEvents: [
      { status: 'PRESENT', date: '2026-11-28' },
      { status: 'PRESENT', date: '2026-12-01' },
      { status: 'HALF_DAY', date: '2026-12-02' },
    ],
    leaveEvents: [
      { status: 'APPROVED', start_date: '2026-12-01' },
    ],
    expenseEvents: [
      { status: 'APPROVED', amount: 12500, expense_date: '2026-12-02' },
    ],
    budgetRows: [
      { fiscal_year: '2026', total_amount: 1200000 },
    ],
  });

  assert.equal(report.monthly.length, 12);
  assert.equal(report.yearly.length, 5);

  const nov = report.monthly[10];
  const dec = report.monthly[11];
  assert.equal(nov.period, '2026-11');
  assert.equal(nov.newHires, 2);
  assert.equal(nov.cumulativeHeadcount, 3);
  assert.equal(dec.period, '2026-12');
  assert.equal(dec.newHires, 2);
  assert.equal(dec.cumulativeHeadcount, 5);
  assert.equal(dec.tasksCreated, 2);
  assert.equal(dec.tasksCompleted, 1);
  assert.equal(dec.projectValue, 250000);
  assert.equal(dec.orderRevenue, 50000);

  const y2025 = report.yearly[3];
  const y2026 = report.yearly[4];
  assert.equal(y2025.period, '2025');
  assert.equal(y2025.cumulativeHeadcount, 1);
  assert.equal(y2026.period, '2026');
  assert.equal(y2026.newHires, 4);
  assert.equal(y2026.cumulativeHeadcount, 5);

  assert.equal(report.summary.monthlyWorkforce.current, 5);
  assert.equal(report.summary.monthlyWorkforce.previous, 3);
  assert.equal(report.summary.monthlyWorkforce.delta, 2);
  assert.equal(report.summary.monthlyWorkforce.growthPct, 67);
  assert.equal(report.summary.yearlyWorkforce.delta, 4);
  assert.equal(report.summary.yearlyWorkforce.growthPct, 400);
  assert.equal(report.summary.monthlyAttendance.current, 2);
  assert.equal(report.summary.yearlyAttendance.current, 3);
  assert.equal(report.summary.monthlyApprovedExpenses.current, 12500);
  assert.equal(report.summary.currentYearBudgetTotal, 1200000);
});
