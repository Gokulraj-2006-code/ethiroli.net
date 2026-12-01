import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminPage from '../../../common/components/AdminPage/AdminPage.jsx';
import companyProjectApi from '../../../services/api/companyProjectApi.js';
import { salesErrorMessage } from '../../../services/api/salesPortalApi.js';
import { EmptyState, StatusBadge } from '../components/SalesUi.jsx';
import { asArray, formatMoney, labelize } from '../utils/salesFormat.js';

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const hasProjectValue = (project) => (
  project?.project_value !== null
  && project?.project_value !== undefined
  && project?.project_value !== ''
  && Number.isFinite(Number(project.project_value))
);

const expenseStatus = (expense) => String(expense?.status || 'PENDING').toUpperCase();

const Stat = ({ label, value, tone = '', hint = null }) => (
  <div className={`sales-stat ${tone}`}>
    <span className="sales-stat__label">{label}</span>
    <span className="sales-stat__value">{value}</span>
    {hint ? <span className="sales-stat__hint">{hint}</span> : null}
  </div>
);

export default function Accountance() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [warnings, setWarnings] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setWarnings([]);
    try {
      const projectRows = asArray(await companyProjectApi.listProjects());
      setProjects(projectRows);

      if (projectRows.length === 0) return;

      const results = await Promise.allSettled(
        projectRows.map((project) => companyProjectApi.listExpenses(project.id))
      );
      const failed = results.filter((result) => result.status === 'rejected');
      if (failed.length === results.length) {
        setError(salesErrorMessage(failed[0].reason));
        return;
      }
      if (failed.length) {
        setWarnings([`${failed.length} project expense feed(s) could not be loaded; showing available totals.`]);
      }

      const expensesByProject = results.map((result, index) => ({
        project: projectRows[index],
        expenses: result.status === 'fulfilled' ? asArray(result.value) : [],
      }));

      setProjects(expensesByProject.map(({ project, expenses }) => ({
        ...project,
        __expenses: expenses,
      })));
    } catch (err) {
      setError(salesErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const rows = useMemo(() => projects.map((project) => {
    const expenses = asArray(project.__expenses);
    const approvedExpenses = expenses.length
      ? expenses.reduce((total, expense) => (
        expenseStatus(expense) === 'APPROVED' ? total + toNumber(expense.amount) : total
      ), 0)
      : toNumber(project.approved_expenses);
    const pendingExpenses = expenses.reduce((total, expense) => (
      expenseStatus(expense) === 'PENDING' ? total + toNumber(expense.amount) : total
    ), 0);
    const rejectedExpenses = expenses.reduce((total, expense) => (
      expenseStatus(expense) === 'REJECTED' ? total + toNumber(expense.amount) : total
    ), 0);
    const totalExpenses = expenses.reduce((total, expense) => (
      expenseStatus(expense) === 'REJECTED' ? total : total + toNumber(expense.amount)
    ), 0);
    const projectValue = hasProjectValue(project) ? toNumber(project.project_value) : null;
    const profitAfterExpenses = projectValue === null ? null : projectValue - approvedExpenses;

    return {
      ...project,
      expenses,
      approvedExpenses,
      pendingExpenses,
      rejectedExpenses,
      totalExpenses: expenses.length ? totalExpenses : approvedExpenses,
      projectValue,
      profitAfterExpenses,
      currency: project.currency || project.project_currency || project.client_order_currency || null,
    };
  }).sort((a, b) => toNumber(b.profitAfterExpenses) - toNumber(a.profitAfterExpenses)), [projects]);

  const summary = useMemo(() => rows.reduce((acc, row) => {
    acc.totalApprovedExpenses += row.approvedExpenses;
    acc.totalPendingExpenses += row.pendingExpenses;
    acc.totalRejectedExpenses += row.rejectedExpenses;
    acc.totalExpenses += row.totalExpenses;
    if (row.projectValue !== null) {
      acc.totalProjectValue += row.projectValue;
      acc.totalProfit += row.profitAfterExpenses || 0;
      acc.projectsWithValue += 1;
      if ((row.profitAfterExpenses || 0) >= 0) acc.profitableProjects += 1;
      else acc.lossProjects += 1;
    }
    return acc;
  }, {
    totalProjectValue: 0,
    totalApprovedExpenses: 0,
    totalPendingExpenses: 0,
    totalRejectedExpenses: 0,
    totalExpenses: 0,
    totalProfit: 0,
    projectsWithValue: 0,
    profitableProjects: 0,
    lossProjects: 0,
  }), [rows]);

  const summaryCurrency = rows.find((row) => row.currency)?.currency || null;
  const profitTone = summary.totalProfit < 0 ? 'sales-stat--warning' : 'sales-stat--accent';

  return (
    <AdminPage
      title="Accountance"
      subtitle="Profit after project expenses. Profit = project value − approved project expenses."
      loading={loading}
      error={error}
      onRetry={load}
      actions={
        <>
          <Link className="btn btn-outline-secondary" to="/app/sales/client-orders">Client orders</Link>
          <Link className="btn btn-outline-secondary" to="/app/sales/expenses">Project expenses</Link>
        </>
      }
    >
      {warnings.length > 0 && (
        <div className="alert alert-warning py-2 small" role="status">
          <i className="bi bi-exclamation-circle me-2" aria-hidden="true"></i>
          {warnings.join(' ')}
        </div>
      )}

      <div className="row g-3 mb-3">
        <div className="col-12 col-sm-6 col-lg-3">
          <Stat
            label="Profit after expenses"
            value={formatMoney(summary.totalProfit, summaryCurrency)}
            tone={profitTone}
            hint={`${summary.profitableProjects} profitable / ${summary.lossProjects} loss`}
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <Stat label="Project value" value={formatMoney(summary.totalProjectValue, summaryCurrency)} tone="sales-stat--info" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <Stat label="Approved expenses" value={formatMoney(summary.totalApprovedExpenses, summaryCurrency)} tone="sales-stat--warning" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <Stat label="Pending expenses" value={formatMoney(summary.totalPendingExpenses, summaryCurrency)} hint="Not deducted from profit yet" />
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <h6 className="sales-section-title mb-0">Project profitability</h6>
            <small className="text-muted">Profit after approved project expenses</small>
          </div>
          <small className="text-muted">{summary.projectsWithValue} project(s) with value</small>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon="bi-calculator"
            title="No sales projects"
            message="Create a company project from a client order before tracking profit after expenses."
          />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Project</th>
                  <th>Client order</th>
                  <th>Client</th>
                  <th>Status</th>
                  <th className="text-end">Project value</th>
                  <th className="text-end">Approved expenses</th>
                  <th className="text-end">Pending</th>
                  <th className="text-end">Profit after expenses</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((project) => {
                  const profit = project.profitAfterExpenses;
                  const profitClass = profit === null ? 'text-muted' : profit >= 0 ? 'text-success' : 'text-danger';
                  return (
                    <tr key={project.id}>
                      <td>
                        <Link className="fw-semibold" to={`/app/sales/projects/${project.id}`}>
                          {project.name || 'Untitled project'}
                        </Link>
                        <small className="text-muted d-block">{project.project_code || '—'}</small>
                      </td>
                      <td>
                        {project.client_order_number || '—'}
                        {project.client_order_value !== undefined && project.client_order_value !== null ? (
                          <small className="text-muted d-block">{formatMoney(project.client_order_value, project.client_order_currency || project.currency)}</small>
                        ) : null}
                      </td>
                      <td>{project.client_name || project.client_record_name || '—'}</td>
                      <td><StatusBadge status={project.status} /></td>
                      <td className="text-end">{formatMoney(project.projectValue, project.currency)}</td>
                      <td className="text-end">{formatMoney(project.approvedExpenses, project.currency)}</td>
                      <td className="text-end">{formatMoney(project.pendingExpenses, project.currency)}</td>
                      <td className={`text-end fw-semibold ${profitClass}`}>
                        {formatMoney(profit, project.currency)}
                        <small className="d-block text-muted fw-normal">
                          {project.expenses.length} expense(s)
                          {project.rejectedExpenses ? ` · ${labelize('REJECTED')} ${formatMoney(project.rejectedExpenses, project.currency)}` : ''}
                        </small>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="small text-muted mt-3 mb-0">
        Pending expenses are shown separately and are not deducted until a manager approves them.
        Rejected expenses are ignored. Total expenses shown include pending expenses but exclude rejected expenses.
      </p>
    </AdminPage>
  );
}
