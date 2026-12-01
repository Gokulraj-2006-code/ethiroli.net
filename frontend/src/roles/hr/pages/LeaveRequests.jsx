import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AdminPage from '../../../common/components/AdminPage/AdminPage.jsx';
import axiosInstance from '../../../services/api/axiosInstance.js';

const unwrap = (r) => r?.data?.data ?? r?.data;

const calcDays = (item) => {
  if (item?.days_count != null && Number.isFinite(Number(item.days_count))) {
    return Math.max(1, Number(item.days_count));
  }
  const s = String(item?.start_date || '').slice(0, 10);
  const e = String(item?.end_date || '').slice(0, 10);
  if (!s || !e) return 1;
  const diff = Math.round((new Date(`${e}T00:00:00`) - new Date(`${s}T00:00:00`)) / 86400000) + 1;
  return diff > 0 ? diff : 1;
};

const statusBadge = (status) => {
  switch (String(status || '').toUpperCase()) {
    case 'APPROVED':
      return <span className="badge bg-success">Approved</span>;
    case 'REJECTED':
      return <span className="badge bg-danger">Rejected</span>;
    case 'CANCELLED':
      return <span className="badge bg-secondary">Cancelled</span>;
    default:
      return <span className="badge bg-warning text-dark">Pending</span>;
  }
};

export default function LeaveRequests({ readOnly = false }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [people, setPeople] = useState([]);
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [branch, setBranch] = useState('ALL');
  const [department, setDepartment] = useState('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [approveItem, setApproveItem] = useState(null);
  const [approveSaving, setApproveSaving] = useState(false);
  const [rejectItem, setRejectItem] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectSaving, setRejectSaving] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [leaveResponse, directoryResponse] = await Promise.all([
        axiosInstance.get('/v1/leaves'),
        axiosInstance.get('/v1/org/directory')
      ]);
      setItems(unwrap(leaveResponse) || []);
      setPeople(unwrap(directoryResponse) || []);
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to load leave requests.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const refresh = () => load(true);
    window.addEventListener('ethiroli:leave-event', refresh);
    window.addEventListener('ethiroli:socket-reconnected', refresh);
    return () => {
      window.removeEventListener('ethiroli:leave-event', refresh);
      window.removeEventListener('ethiroli:socket-reconnected', refresh);
    };
  }, [load]);

  const confirmApprove = async () => {
    if (!approveItem || approveSaving) return;
    setApproveSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      await axiosInstance.patch(`/v1/leaves/${encodeURIComponent(approveItem.id)}/status`, {
        status: 'APPROVED',
        review_note: ''
      });
      setApproveItem(null);
      setViewItem(null);
      setSuccessMsg('Leave request approved successfully.');
      await load(true);
    } catch (e) {
      setError(e.response?.data?.message || 'Could not approve leave request.');
    } finally {
      setApproveSaving(false);
    }
  };

  const openReject = (item) => {
    setRejectItem(item);
    setRejectReason('');
  };
  const closeReject = () => {
    setRejectItem(null);
    setRejectReason('');
  };

  const confirmReject = async () => {
    if (!rejectItem || rejectSaving) return;
    if (!rejectReason.trim()) {
      setError('Rejection reason is required.');
      return;
    }
    setRejectSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      await axiosInstance.patch(`/v1/leaves/${encodeURIComponent(rejectItem.id)}/status`, {
        status: 'REJECTED',
        review_note: rejectReason.trim()
      });
      closeReject();
      setViewItem(null);
      setSuccessMsg('Leave request rejected with feedback.');
      await load(true);
    } catch (e) {
      setError(e.response?.data?.message || 'Could not reject leave request.');
    } finally {
      setRejectSaving(false);
    }
  };

  const peopleById = useMemo(() => new Map(people.map((p) => [p.user_id, p])), [people]);

  const counts = useMemo(() => ({
    pending: items.filter((x) => x.status === 'PENDING').length,
    approved: items.filter((x) => x.status === 'APPROVED').length,
    rejected: items.filter((x) => x.status === 'REJECTED').length,
    total: items.length
  }), [items]);

  const departmentOptions = useMemo(() => {
    const set = new Set();
    for (const item of items) {
      const dept = item.department_name || peopleById.get(item.user_id)?.department_name;
      if (dept) set.add(dept);
    }
    return [...set].sort();
  }, [items, peopleById]);

  const visible = useMemo(() => items.filter((x) => {
    const person = peopleById.get(x.user_id);
    const itemBranch = x.branch_id || person?.branch_id;
    const itemDept = x.department_name || person?.department_name || 'General';
    const empCode = x.employee_code || person?.employee_code || '';
    const q = search.trim().toLowerCase();
    return (
      (status === 'ALL' || x.status === status) &&
      (branch === 'ALL' || itemBranch === branch) &&
      (department === 'ALL' || itemDept === department) &&
      (!from || String(x.end_date).slice(0, 10) >= from) &&
      (!to || String(x.start_date).slice(0, 10) <= to) &&
      (!q || [x.employee_name, x.email, x.reason, empCode, itemDept].some((v) => String(v || '').toLowerCase().includes(q)))
    );
  }), [items, peopleById, status, branch, department, from, to, search]);

  return (
    <AdminPage
      title="Leave requests"
      subtitle="Review and decide leave requests submitted by employees and interns."
      loading={loading}
      error={error}
      onRetry={() => load()}
    >
      {successMsg && (
        <div className="alert alert-success alert-dismissible fade show d-flex align-items-center mb-3" role="status">
          <i className="bi bi-check-circle-fill me-2"></i>
          <div>{successMsg}</div>
          <button type="button" className="btn-close" onClick={() => setSuccessMsg('')} aria-label="Dismiss"></button>
        </div>
      )}

      {/* Summary Counts */}
      <div className="row g-3 mb-3">
        {[
          ['Pending', counts.pending, 'text-warning-emphasis bg-warning-subtle', 'PENDING'],
          ['Approved', counts.approved, 'text-success-emphasis bg-success-subtle', 'APPROVED'],
          ['Rejected', counts.rejected, 'text-danger-emphasis bg-danger-subtle', 'REJECTED'],
          ['All Requests', counts.total, 'text-primary-emphasis bg-primary-subtle', 'ALL'],
        ].map(([label, val, tone, targetStatus]) => (
          <div className="col-6 col-md-3" key={label}>
            <button
              type="button"
              className={`card w-100 text-start border-0 shadow-sm p-3 ${status === targetStatus ? 'ring-2 border border-primary' : ''}`}
              onClick={() => setStatus(targetStatus)}
            >
              <div className="small text-secondary fw-semibold">{label}</div>
              <div className="d-flex align-items-center justify-content-between mt-1">
                <span className="fs-3 fw-bold">{val}</span>
                <span className={`badge ${tone}`}>{targetStatus === 'ALL' ? 'Total' : label}</span>
              </div>
            </button>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="d-flex gap-2 mb-3 flex-wrap">
        <input
          className="form-control"
          style={{ maxWidth: 250 }}
          placeholder="Search name, ID, or reason"
          aria-label="Search leave requests"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select"
          style={{ maxWidth: 165 }}
          aria-label="Filter by leave status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].map((s) => (
            <option key={s} value={s}>{s === 'ALL' ? 'All statuses' : s}</option>
          ))}
        </select>
        <select
          className="form-select"
          style={{ maxWidth: 185 }}
          aria-label="Filter by department"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
        >
          <option value="ALL">All departments</option>
          {departmentOptions.map((dept) => (
            <option key={dept} value={dept}>{dept}</option>
          ))}
        </select>
        <select
          className="form-select"
          style={{ maxWidth: 185 }}
          aria-label="Filter by branch"
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
        >
          <option value="ALL">All branches</option>
          {[...new Map(people.filter((p) => p.branch_id).map((p) => [p.branch_id, p.branch_name])).entries()].map(([id, name]) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>
        <label className="input-group" style={{ maxWidth: 205 }}>
          <span className="input-group-text">From</span>
          <input className="form-control" aria-label="Leave date from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="input-group" style={{ maxWidth: 205 }}>
          <span className="input-group-text">To</span>
          <input className="form-control" aria-label="Leave date to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>

      {/* Table */}
      <div className="card shadow-sm border-0">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Type</th>
                <th>Dates &amp; Days</th>
                <th>Reason</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Reviewed by</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => {
                const person = peopleById.get(item.user_id);
                const empCode = item.employee_code || person?.employee_code || '';
                const dept = item.department_name || person?.department_name || 'General';
                const branchLabel = item.branch_name || person?.branch_name || 'Branch unassigned';
                const days = calcDays(item);
                return (
                  <tr key={item.id} style={{ cursor: 'pointer' }} onClick={() => setViewItem(item)}>
                    <td>
                      <div className="fw-semibold">{item.employee_name || item.user_name || '—'}</div>
                      <div className="small text-secondary">
                        {empCode ? `${empCode} · ` : ''}{branchLabel}
                        {item.requester_role ? ` · ${item.requester_role}` : ''}
                      </div>
                    </td>
                    <td>{dept}</td>
                    <td>{item.leave_type}</td>
                    <td>
                      <div>{String(item.start_date).slice(0, 10)} – {String(item.end_date).slice(0, 10)}</div>
                      <div className="small text-secondary">{days} day{days === 1 ? '' : 's'}</div>
                    </td>
                    <td style={{ maxWidth: 220 }} className="text-truncate" title={item.reason}>{item.reason}</td>
                    <td className="small text-secondary">
                      {item.created_at ? new Date(item.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td>{statusBadge(item.status)}</td>
                    <td>
                      {item.approved_by_name || '—'}
                      {item.review_note && <div className="small text-secondary">{item.review_note}</div>}
                    </td>
                    <td>
                      {!readOnly && item.status === 'PENDING' && (
                        <div className="d-flex gap-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="btn btn-sm btn-success"
                            onClick={() => setApproveItem(item)}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => openReject(item)}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!visible.length && (
                <tr>
                  <td colSpan="9" className="text-center text-secondary p-4">
                    No leave requests match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details Modal */}
      {viewItem && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={() => setViewItem(null)}>
          <div className="modal-dialog modal-dialog-centered modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Leave Request Details</h5>
                <button className="btn-close" onClick={() => setViewItem(null)} aria-label="Close"></button>
              </div>
              <div className="modal-body">
                <h6>Employee Information</h6>
                <p className="mb-1"><strong>Name:</strong> {viewItem.employee_name || viewItem.user_name || '—'}</p>
                <p className="mb-1"><strong>Employee ID:</strong> {viewItem.employee_code || peopleById.get(viewItem.user_id)?.employee_code || viewItem.user_id}</p>
                <p className="mb-1"><strong>Email:</strong> {viewItem.email || '—'}</p>
                <p className="mb-1"><strong>Role / Type:</strong> {viewItem.requester_role || peopleById.get(viewItem.user_id)?.employment_type || '—'}</p>
                <p className="mb-1"><strong>Branch:</strong> {viewItem.branch_name || peopleById.get(viewItem.user_id)?.branch_name || '—'}</p>
                <p className="mb-1"><strong>Department:</strong> {viewItem.department_name || peopleById.get(viewItem.user_id)?.department_name || 'General'}</p>
                <hr />
                <h6>Leave Information</h6>
                <p className="mb-1"><strong>Type:</strong> {viewItem.leave_type}</p>
                <p className="mb-1"><strong>Start Date:</strong> {String(viewItem.start_date).slice(0, 10)}</p>
                <p className="mb-1"><strong>End Date:</strong> {String(viewItem.end_date).slice(0, 10)}</p>
                <p className="mb-1"><strong>Total Days:</strong> {calcDays(viewItem)}</p>
                <p className="mb-1"><strong>Submitted:</strong> {viewItem.created_at ? new Date(viewItem.created_at).toLocaleString() : '—'}</p>
                <p className="mb-1"><strong>Reason:</strong> {viewItem.reason}</p>
                <p className="mb-1"><strong>Status:</strong> {statusBadge(viewItem.status)}</p>
                {viewItem.review_note && <p className="mb-1"><strong>HR Remarks:</strong> {viewItem.review_note}</p>}
                {viewItem.approved_by_name && <p className="mb-1"><strong>Reviewed by:</strong> {viewItem.approved_by_name}</p>}
                {!readOnly && viewItem.status === 'PENDING' && (
                  <div className="d-flex gap-2 mt-3">
                    <button
                      type="button"
                      className="btn btn-success"
                      onClick={() => { setApproveItem(viewItem); }}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger"
                      onClick={() => { openReject(viewItem); }}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setViewItem(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Approve Confirmation Modal */}
      {approveItem && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,0.55)' }} onClick={() => !approveSaving && setApproveItem(null)}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Confirm Leave Approval</h5>
                <button className="btn-close" onClick={() => !approveSaving && setApproveItem(null)} aria-label="Close"></button>
              </div>
              <div className="modal-body">
                <p>Approve this leave request?</p>
                <p className="mb-1"><strong>Employee:</strong> {approveItem.employee_name || approveItem.user_name || '—'}</p>
                <p className="mb-1"><strong>Leave Type:</strong> {approveItem.leave_type}</p>
                <p className="mb-0"><strong>Dates:</strong> {String(approveItem.start_date).slice(0, 10)} – {String(approveItem.end_date).slice(0, 10)} ({calcDays(approveItem)} day{calcDays(approveItem) === 1 ? '' : 's'})</p>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setApproveItem(null)} disabled={approveSaving}>Cancel</button>
                <button className="btn btn-success" onClick={confirmApprove} disabled={approveSaving}>
                  {approveSaving ? 'Approving…' : 'Confirm Approval'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectItem && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,0.55)' }} onClick={() => !rejectSaving && closeReject()}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Reject Leave Request</h5>
                <button className="btn-close" onClick={() => !rejectSaving && closeReject()} aria-label="Close"></button>
              </div>
              <div className="modal-body">
                <p className="mb-1"><strong>Employee:</strong> {rejectItem.employee_name || rejectItem.user_name || '—'}</p>
                <p className="mb-1"><strong>Leave type:</strong> {rejectItem.leave_type}</p>
                <p className="mb-1"><strong>Dates:</strong> {String(rejectItem.start_date).slice(0, 10)} – {String(rejectItem.end_date).slice(0, 10)}</p>
                <p className="mb-2"><strong>Reason:</strong> {rejectItem.reason}</p>
                <label className="form-label mt-2" htmlFor="hr-reject-reason">Reason for rejection (required)</label>
                <textarea
                  id="hr-reject-reason"
                  className="form-control"
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Provide a clear reason for the employee…"
                  required
                />
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={closeReject} disabled={rejectSaving}>Cancel</button>
                <button className="btn btn-danger" onClick={confirmReject} disabled={rejectSaving || !rejectReason.trim()}>
                  {rejectSaving ? 'Saving…' : 'Confirm Rejection'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminPage>
  );
}
