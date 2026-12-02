import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AdminPage from '../../../common/components/AdminPage/AdminPage.jsx';
import axiosInstance from '../../../services/api/axiosInstance.js';
import CompanyGrowthSection from '../components/CompanyGrowthSection.jsx';

const formatInr = (value) => {
  const num = Number(value || 0);
  return `₹${(Number.isFinite(num) ? num : 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};

function csvEscape(value) {
  const str = String(value ?? '');
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export default function Reports() {
  const [branchId, setBranchId] = useState('');
  const [periodMode, setPeriodMode] = useState('monthly');
  const [growth, setGrowth] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = branchId ? `?branch_id=${encodeURIComponent(branchId)}` : '';
      const [growthRes, overviewRes] = await Promise.all([
        axiosInstance.get(`/v1/org/growth${query}`),
        axiosInstance.get(`/v1/org/overview${query}`),
      ]);
      setGrowth(growthRes?.data?.data || growthRes?.data || null);
      setOverview(overviewRes?.data?.data || overviewRes?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load reports and analytics.');
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => { load(); }, [load]);

  const branches = overview?.branches || [];
  const departments = overview?.departments || [];
  const summary = growth?.summary || null;

  const activeSeries = useMemo(
    () => (periodMode === 'yearly' ? (growth?.yearly || []) : (growth?.monthly || [])),
    [growth, periodMode]
  );

  const exportCsv = () => {
    const headers = [
      periodMode === 'yearly' ? 'Year' : 'Month',
      'New Employees',
      'New Interns',
      'New Hires',
      'Cumulative Workforce',
      'Tasks Created',
      'Tasks Completed',
      'Attendance Present',
      'Approved Leaves',
      'Projects Started',
      'Projects Completed',
      'Project Value',
      'Orders Count',
      'Order Revenue',
      'Approved Expenses',
    ];
    const rows = activeSeries.map((r) => [
      r.label,
      r.newEmployees,
      r.newInterns,
      r.newHires,
      r.cumulativeHeadcount,
      r.tasksCreated,
      r.tasksCompleted,
      r.attendancePresent ?? 0,
      r.leavesApproved ?? 0,
      r.projectsStarted,
      r.projectsCompleted,
      r.projectValue ?? 0,
      r.ordersCount ?? 0,
      r.orderRevenue ?? 0,
      r.approvedExpenses ?? 0,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ethiroli-company-${periodMode}-statistics.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const taskTotals = useMemo(() => {
    const list = overview?.tasks || [];
    const total = list.reduce((s, r) => s + Number(r.count || 0), 0);
    const completed = Number(list.find((r) => r.status === 'COMPLETED')?.count || 0);
    return {
      total,
      completed,
      rate: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }, [overview]);

  return (
    <AdminPage
      title="Reports & analytics"
      subtitle="Live monthly and yearly company performance, workforce growth, attendance, and financial statistics."
      loading={loading && !growth}
      error={error}
      onRetry={load}
      actions={
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <select
            className="form-select form-select-sm"
            style={{ width: 'auto' }}
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            aria-label="Filter analytics by branch"
          >
            <option value="">All branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={exportCsv}
            disabled={!activeSeries.length}
          >
            <i className="bi bi-filetype-csv me-1" aria-hidden="true" />
            Export {periodMode === 'yearly' ? 'Yearly' : 'Monthly'} CSV
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={load}
            disabled={loading}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      }
    >
      {/* Executive Monthly & Yearly Summary Cards */}
      <div className="row g-3 mb-2">
        <div className="col-6 col-md-4 col-xl-2">
          <section className="card h-100 shadow-sm">
            <div className="card-body">
              <p className="text-secondary small mb-1">Active Workforce</p>
              <p className="h4 mb-0">{Number(overview?.employees || 0) + Number(overview?.interns || 0)}</p>
              <span className="small text-secondary">
                {overview?.employees || 0} Emp · {overview?.interns || 0} Interns
              </span>
            </div>
          </section>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <section className="card h-100 shadow-sm">
            <div className="card-body">
              <p className="text-secondary small mb-1">Monthly New Hires</p>
              <p className="h4 mb-0">+{summary?.monthlyNewHires?.current ?? 0}</p>
              <span className="small text-secondary">{summary?.currentMonthLabel || 'This month'}</span>
            </div>
          </section>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <section className="card h-100 shadow-sm">
            <div className="card-body">
              <p className="text-secondary small mb-1">Yearly New Hires</p>
              <p className="h4 mb-0">+{summary?.yearlyNewHires?.current ?? 0}</p>
              <span className="small text-secondary">{summary?.currentYearLabel || 'This year'}</span>
            </div>
          </section>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <section className="card h-100 shadow-sm">
            <div className="card-body">
              <p className="text-secondary small mb-1">Task Completion Rate</p>
              <p className="h4 mb-0">{taskTotals.rate}%</p>
              <span className="small text-secondary">{taskTotals.completed} / {taskTotals.total} tasks</span>
            </div>
          </section>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <section className="card h-100 shadow-sm">
            <div className="card-body">
              <p className="text-secondary small mb-1">
                {periodMode === 'yearly' ? 'Yearly Attendance' : 'Monthly Attendance'}
              </p>
              <p className="h4 mb-0">
                {periodMode === 'yearly'
                  ? (summary?.yearlyAttendance?.current ?? 0)
                  : (summary?.monthlyAttendance?.current ?? 0)}
              </p>
              <span className="small text-secondary">Present logs recorded</span>
            </div>
          </section>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <section className="card h-100 shadow-sm">
            <div className="card-body">
              <p className="text-secondary small mb-1">
                {periodMode === 'yearly' ? 'Yearly Expenses' : 'Monthly Expenses'}
              </p>
              <p className="h4 mb-0">
                {formatInr(
                  periodMode === 'yearly'
                    ? summary?.yearlyApprovedExpenses?.current
                    : summary?.monthlyApprovedExpenses?.current
                )}
              </p>
              <span className="small text-secondary">Approved project spend</span>
            </div>
          </section>
        </div>
      </div>

      {/* Interactive Monthly & Yearly Company Growth Trends + Period Breakdown */}
      <CompanyGrowthSection
        growth={growth}
        loading={loading}
        periodMode={periodMode}
        onPeriodModeChange={setPeriodMode}
        title="Monthly & yearly company growth breakdown"
      />

      {/* Branch & Division Distribution */}
      <div className="row g-3 mt-2">
        <div className="col-12 col-lg-6">
          <section className="card h-100 shadow-sm">
            <div className="card-header bg-white">
              <h2 className="h6 mb-0">Branch distribution</h2>
            </div>
            <div className="table-responsive">
              <table className="table table-sm mb-0 align-middle">
                <thead>
                  <tr>
                    <th>Branch</th>
                    <th>Employees</th>
                    <th>Interns</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {branches.map((branch) => (
                    <tr key={branch.id}>
                      <td className="fw-semibold">{branch.name}</td>
                      <td>{branch.employees}</td>
                      <td>{branch.interns}</td>
                      <td className="fw-semibold">{Number(branch.employees || 0) + Number(branch.interns || 0)}</td>
                    </tr>
                  ))}
                  {!branches.length && (
                    <tr><td colSpan="4" className="text-center text-secondary p-3">No branch records available.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="col-12 col-lg-6">
          <section className="card h-100 shadow-sm">
            <div className="card-header bg-white">
              <h2 className="h6 mb-0">Division distribution</h2>
            </div>
            <div className="table-responsive">
              <table className="table table-sm mb-0 align-middle">
                <thead>
                  <tr>
                    <th>Division</th>
                    <th>Employees</th>
                    <th>Interns</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((dept) => (
                    <tr key={dept.department}>
                      <td className="fw-semibold">{dept.department}</td>
                      <td>{dept.employees}</td>
                      <td>{dept.interns}</td>
                      <td className="fw-semibold">{Number(dept.employees || 0) + Number(dept.interns || 0)}</td>
                    </tr>
                  ))}
                  {!departments.length && (
                    <tr><td colSpan="4" className="text-center text-secondary p-3">No division records available.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </AdminPage>
  );
}
