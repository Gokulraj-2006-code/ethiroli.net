import React, { useMemo, useState } from 'react';

function formatMoneyCompact(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function DeltaPill({ stat, unit = '' }) {
  if (!stat) return null;
  const { delta = 0, growthPct = 0, hasBaseline = false } = stat;
  const sign = delta > 0 ? '+' : '';
  const cls = delta > 0 ? 'text-bg-success' : delta < 0 ? 'text-bg-danger' : 'text-bg-secondary';
  const pctText = hasBaseline ? ` (${sign}${growthPct}%)` : '';
  return (
    <span className={`badge ${cls}`}>
      {sign}
      {delta}
      {unit}
      {pctText}
    </span>
  );
}

const CHART_METRICS = [
  { key: 'cumulativeHeadcount', label: 'Workforce', format: (v) => String(v) },
  { key: 'newHires', label: 'New Hires', format: (v) => String(v) },
  { key: 'tasksCompleted', label: 'Tasks Completed', format: (v) => String(v) },
  { key: 'attendancePresent', label: 'Attendance Logs', format: (v) => String(v) },
  {
    key: 'valueCombined',
    label: 'Projects & Orders Value',
    format: (v) => formatMoneyCompact(v),
  },
];

/**
 * Displays Monthly and Yearly Company Growth statistics (workforce growth,
 * task delivery, company projects, attendance, leaves, expenses, and client order value)
 * from live `/v1/org/growth`.
 */
export default function CompanyGrowthSection({
  growth,
  loading,
  periodMode: controlledPeriodMode,
  onPeriodModeChange,
  title = 'Company growth statistics (Monthly & Yearly)',
  className = 'card mt-4 shadow-sm',
}) {
  const [internalPeriodMode, setInternalPeriodMode] = useState('monthly'); // 'monthly' | 'yearly'
  const periodMode = controlledPeriodMode || internalPeriodMode;
  const setPeriodMode = onPeriodModeChange || setInternalPeriodMode;
  const [metricKey, setMetricKey] = useState('cumulativeHeadcount');

  const summary = growth?.summary || null;

  const series = useMemo(() => {
    const raw = periodMode === 'yearly' ? (growth?.yearly || []) : (growth?.monthly || []);
    return raw.map((row) => ({
      ...row,
      valueCombined: Number(row.projectValue || 0) + Number(row.orderRevenue || 0),
    }));
  }, [growth, periodMode]);

  const activeMetric = CHART_METRICS.find((m) => m.key === metricKey) || CHART_METRICS[0];
  const maxVal = useMemo(() => {
    const m = Math.max(1, ...series.map((r) => Number(r[activeMetric.key] || 0)));
    return m;
  }, [series, activeMetric.key]);

  return (
    <section className={className} aria-labelledby="ceo-growth-heading">
      <div className="card-header bg-white d-flex align-items-center justify-content-between flex-wrap gap-2">
        <div>
          <h2 id="ceo-growth-heading" className="h6 mb-0">
            {title}
          </h2>
          <p className="text-secondary small mb-0">
            Workforce expansion, task completion velocity, and project/order value over time.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <div className="btn-group btn-group-sm" role="group" aria-label="Growth metric">
            {CHART_METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`btn ${metricKey === m.key ? 'btn-secondary' : 'btn-outline-secondary'}`}
                onClick={() => setMetricKey(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="btn-group btn-group-sm" role="tablist" aria-label="Growth timeframe">
            <button
              type="button"
              role="tab"
              aria-selected={periodMode === 'monthly'}
              className={`btn ${periodMode === 'monthly' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setPeriodMode('monthly')}
            >
              Monthly
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={periodMode === 'yearly'}
              className={`btn ${periodMode === 'yearly' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setPeriodMode('yearly')}
            >
              Yearly
            </button>
          </div>
        </div>
      </div>

      <div className="card-body">
        {/* Monthly & Yearly Growth Highlight Row */}
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-6 col-xl-3">
            <div className="border rounded p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-secondary small fw-semibold">Monthly Workforce</span>
                <DeltaPill stat={summary?.monthlyWorkforce} />
              </div>
              <div className="h4 mb-1">
                {loading ? '…' : (summary?.monthlyWorkforce?.current ?? 0)}
              </div>
              <div className="small text-secondary">
                +{summary?.monthlyNewHires?.current ?? 0} joined in {summary?.currentMonthLabel || 'this month'}
              </div>
            </div>
          </div>

          <div className="col-12 col-md-6 col-xl-3">
            <div className="border rounded p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-secondary small fw-semibold">Yearly Workforce</span>
                <DeltaPill stat={summary?.yearlyWorkforce} />
              </div>
              <div className="h4 mb-1">
                {loading ? '…' : (summary?.yearlyWorkforce?.current ?? 0)}
              </div>
              <div className="small text-secondary">
                +{summary?.yearlyNewHires?.current ?? 0} joined in {summary?.currentYearLabel || 'this year'}
              </div>
            </div>
          </div>

          <div className="col-12 col-md-6 col-xl-3">
            <div className="border rounded p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-secondary small fw-semibold">Tasks Completed</span>
                <DeltaPill
                  stat={periodMode === 'yearly' ? summary?.yearlyTasksCompleted : summary?.monthlyTasksCompleted}
                />
              </div>
              <div className="h4 mb-1">
                {loading
                  ? '…'
                  : (periodMode === 'yearly'
                    ? (summary?.yearlyTasksCompleted?.current ?? 0)
                    : (summary?.monthlyTasksCompleted?.current ?? 0))}
              </div>
              <div className="small text-secondary">
                {periodMode === 'yearly'
                  ? `Annual YTD (${summary?.currentYearLabel || 'Current Year'})`
                  : `Month (${summary?.currentMonthLabel || 'Current Month'}) · YTD: ${summary?.yearlyTasksCompleted?.current ?? 0}`}
              </div>
            </div>
          </div>

          <div className="col-12 col-md-6 col-xl-3">
            <div className="border rounded p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-secondary small fw-semibold">Projects &amp; Order Value</span>
                <span className="badge text-bg-info">
                  {periodMode === 'yearly' ? (summary?.currentYearLabel || 'Yearly') : (summary?.currentMonthLabel || 'Monthly')}
                </span>
              </div>
              <div className="h4 mb-1">
                {loading
                  ? '…'
                  : formatMoneyCompact(
                    periodMode === 'yearly'
                      ? summary?.yearlyRevenueAndValue?.current
                      : summary?.monthlyRevenueAndValue?.current
                  )}
              </div>
              <div className="small text-secondary">
                {summary?.currentYearBudgetTotal > 0
                  ? `Annual Budget: ${formatMoneyCompact(summary.currentYearBudgetTotal)}`
                  : `YTD Value: ${formatMoneyCompact(summary?.yearlyRevenueAndValue?.current)}`}
              </div>
            </div>
          </div>
        </div>

        {/* Visual Bar Chart */}
        {series.length > 0 && (
          <div className="border rounded p-3 mb-4" aria-label={`${periodMode} ${activeMetric.label} bar chart`}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="small fw-semibold">
                {periodMode === 'yearly' ? '5-Year' : '12-Month'} {activeMetric.label} Trend
              </span>
              <span className="small text-secondary">Peak: {activeMetric.format(maxVal)}</span>
            </div>
            <div
              className="d-flex align-items-end gap-2 pt-3"
              style={{ height: 170, overflowX: 'auto' }}
            >
              {series.map((row, idx) => {
                const rawVal = Number(row[activeMetric.key] || 0);
                const heightPct = rawVal > 0 ? Math.max(8, Math.round((rawVal / maxVal) * 100)) : 2;
                const isLatest = idx === series.length - 1;
                return (
                  <div
                    key={row.period}
                    className="d-flex flex-column align-items-center flex-fill"
                    style={{ minWidth: periodMode === 'yearly' ? 68 : 48, height: '100%' }}
                    title={`${row.label}: ${activeMetric.format(rawVal)}`}
                  >
                    <span className="small text-secondary mb-1" style={{ fontSize: '0.7rem' }}>
                      {rawVal > 0 ? activeMetric.format(rawVal) : '0'}
                    </span>
                    <div className="w-100 d-flex align-items-end justify-content-center flex-grow-1">
                      <div
                        className="rounded-top"
                        style={{
                          width: '62%',
                          maxWidth: 36,
                          height: `${heightPct}%`,
                          background: isLatest
                            ? 'var(--panel-accent, var(--color-primary, #819E35))'
                            : 'rgba(129, 158, 53, 0.45)',
                          transition: 'height 0.25s ease',
                        }}
                      />
                    </div>
                    <span
                      className={`mt-1 text-nowrap ${isLatest ? 'fw-bold' : 'text-secondary'}`}
                      style={{ fontSize: '0.72rem' }}
                    >
                      {periodMode === 'yearly' ? row.label : row.label.replace(' 20', " '")}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Detailed Period Breakdown Table */}
        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>{periodMode === 'yearly' ? 'Year' : 'Month'}</th>
                <th>New Employees</th>
                <th>New Interns</th>
                <th>Total Workforce</th>
                <th>Tasks (Created / Done)</th>
                <th>Attendance</th>
                <th>Approved Leaves</th>
                <th>Projects (Started / Done)</th>
                <th>Project &amp; Order Value</th>
                <th>Approved Expenses</th>
              </tr>
            </thead>
            <tbody>
              {[...series].reverse().map((row) => (
                <tr key={row.period}>
                  <td className="fw-semibold">{row.label}</td>
                  <td>{row.newEmployees}</td>
                  <td>{row.newInterns}</td>
                  <td className="fw-semibold">{row.cumulativeHeadcount}</td>
                  <td>{row.tasksCreated} / {row.tasksCompleted}</td>
                  <td>{row.attendancePresent ?? 0}</td>
                  <td>{row.leavesApproved ?? 0}</td>
                  <td>{row.projectsStarted} / {row.projectsCompleted}</td>
                  <td>{formatMoneyCompact(row.valueCombined)}</td>
                  <td>{formatMoneyCompact(row.approvedExpenses)}</td>
                </tr>
              ))}
              {!series.length && !loading && (
                <tr>
                  <td colSpan="10" className="text-center text-secondary p-3">
                    No historical growth records available yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
