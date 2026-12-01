import React, { useCallback, useEffect, useState } from 'react';
import managerPortalApi from '../../services/managerPortalApi.js';
import { ApplyLeaveModal } from './ApplyLeaveModal.jsx';

function formatDay(value) {
  if (!value) return '—';
  const raw = String(value);
  const dateOnly = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const d = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(raw);
  return Number.isNaN(d.getTime()) ? raw : d.toLocaleDateString();
}

function countDays(start, end) {
  if (!start || !end) return 1;
  const toDay = (v) => {
    const m = String(v).match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? new Date(`${m[1]}T00:00:00`) : new Date(v);
  };
  const a = toDay(start);
  const b = toDay(end);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 1;
  const diff = Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
  return diff > 0 ? diff : 1;
}

function humanise(value) {
  return String(value || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function LeaveStatusBadge({ status }) {
  const normalized = String(status || 'PENDING').toUpperCase();
  if (normalized === 'APPROVED') {
    return <span className="badge bg-success">Approved</span>;
  }
  if (normalized === 'REJECTED') {
    return <span className="badge bg-danger">Rejected</span>;
  }
  if (normalized === 'CANCELLED') {
    return <span className="badge bg-secondary">Cancelled</span>;
  }
  return <span className="badge bg-warning text-dark">Pending</span>;
}

/**
 * Displays the signed-in Project Manager's leave requests and lets them apply
 * for leave (routed to HR) or cancel pending requests. Live-updates via
 * `ethiroli:leave-event` when HR approves or rejects a request.
 */
export function ManagerLeaveSection({
  refreshKey = 0,
  onApplyLeave,
  onBalancesLoaded,
  showBalancesEmptyNotice = false,
}) {
  const [requests, setRequests] = useState([]);
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showInternalModal, setShowInternalModal] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [confirmCancelReq, setConfirmCancelReq] = useState(null);
  const [cancelError, setCancelError] = useState('');

  const loadLeaves = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const payload = await managerPortalApi.getMyLeaves();
      const nextRequests = Array.isArray(payload?.requests) ? payload.requests : [];
      const nextBalances = Array.isArray(payload?.balances) ? payload.balances : [];
      setRequests(nextRequests);
      setBalances(nextBalances);
      onBalancesLoaded?.(nextBalances);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load leave requests.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [onBalancesLoaded]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves, refreshKey]);

  useEffect(() => {
    const refresh = () => loadLeaves(true);
    window.addEventListener('ethiroli:leave-event', refresh);
    window.addEventListener('ethiroli:socket-reconnected', refresh);
    return () => {
      window.removeEventListener('ethiroli:leave-event', refresh);
      window.removeEventListener('ethiroli:socket-reconnected', refresh);
    };
  }, [loadLeaves]);

  const handleOpenApply = () => {
    if (onApplyLeave) {
      onApplyLeave();
    } else {
      setShowInternalModal(true);
    }
  };

  const handleConfirmCancel = async () => {
    if (!confirmCancelReq || cancellingId) return;
    setCancellingId(confirmCancelReq.id);
    setCancelError('');
    setSuccessMsg('');
    try {
      await managerPortalApi.cancelLeave(confirmCancelReq.id);
      setConfirmCancelReq(null);
      setSuccessMsg('Leave request cancelled.');
      await loadLeaves(true);
    } catch (err) {
      setCancelError(err.response?.data?.message || err.message || 'Failed to cancel leave request.');
    } finally {
      setCancellingId(null);
    }
  };

  const approvedCount = requests.filter((r) => String(r.status).toUpperCase() === 'APPROVED').length;
  const pendingCount = requests.filter((r) => String(r.status).toUpperCase() === 'PENDING').length;

  return (
    <section
      className="ut-section mt-4"
      aria-labelledby="pm-leaves-section-title"
      style={{
        backgroundColor: 'var(--cmp-surface, #ffffff)',
        border: '1px solid var(--cmp-border, #e2e8f0)',
        borderRadius: '14px',
        padding: '1.5rem',
      }}
    >
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <h2
            id="pm-leaves-section-title"
            className="mb-0"
            style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--cmp-heading, #0f172a)' }}
          >
            My Leave Requests
          </h2>
          <span className="badge bg-light text-dark border">
            {requests.length} total
          </span>
          {approvedCount > 0 && (
            <span className="badge bg-success">{approvedCount} Approved</span>
          )}
          {pendingCount > 0 && (
            <span className="badge bg-warning text-dark">{pendingCount} Pending HR</span>
          )}
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={handleOpenApply}
        >
          + Apply for Leave
        </button>
      </div>

      {showBalancesEmptyNotice && balances.length === 0 && (
        <div className="alert alert-light border d-flex align-items-center gap-2 py-2 mb-3">
          <i className="bi bi-info-circle text-primary" aria-hidden="true" />
          <span className="small mb-0">
            Requests submitted here go directly to HR and update to <strong>Approved</strong> or <strong>Rejected</strong> once reviewed.
          </span>
        </div>
      )}

      {successMsg && (
        <div className="alert alert-success alert-dismissible fade show py-2 mb-3" role="status">
          <span>{successMsg}</span>
          <button type="button" className="btn-close" aria-label="Dismiss" onClick={() => setSuccessMsg('')} />
        </div>
      )}

      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center py-2 mb-3" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => loadLeaves()}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-secondary small mb-0" role="status">Loading your leave requests…</p>
      ) : requests.length === 0 ? (
        <p className="text-secondary small mb-0">
          No leave requests submitted yet. Click <strong>+ Apply for Leave</strong> to send a request to HR.
        </p>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="small text-uppercase text-secondary">
              <tr>
                <th scope="col">Type</th>
                <th scope="col">From</th>
                <th scope="col">To</th>
                <th scope="col">Days</th>
                <th scope="col">Reason</th>
                <th scope="col">Status</th>
                <th scope="col">HR Decision</th>
                <th scope="col" className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => {
                const days = countDays(req.start_date, req.end_date);
                const statusUpper = String(req.status || 'PENDING').toUpperCase();
                return (
                  <tr key={req.id}>
                    <td>
                      <span className="badge bg-light text-dark border">{req.leave_type}</span>
                    </td>
                    <td>{formatDay(req.start_date)}</td>
                    <td>{formatDay(req.end_date)}</td>
                    <td>
                      {days} day{days === 1 ? '' : 's'}
                    </td>
                    <td style={{ maxWidth: 240 }} className="text-truncate" title={req.reason}>
                      {req.reason}
                    </td>
                    <td>
                      <LeaveStatusBadge status={statusUpper} />
                    </td>
                    <td className="small">
                      {statusUpper === 'PENDING' ? (
                        <span className="text-secondary">Awaiting HR review</span>
                      ) : statusUpper === 'CANCELLED' ? (
                        <span className="text-secondary">Cancelled by you</span>
                      ) : (
                        <div>
                          <div className="fw-semibold">
                            {req.reviewed_by_name || req.approved_by_name || 'HR'}
                            {req.reviewed_by_role ? ` (${humanise(req.reviewed_by_role)})` : ''}
                          </div>
                          {req.reviewed_at && (
                            <div className="text-secondary">{formatDay(req.reviewed_at)}</div>
                          )}
                          {req.review_note && (
                            <div className="text-secondary fst-italic">&ldquo;{req.review_note}&rdquo;</div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="text-end">
                      {statusUpper === 'PENDING' ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          disabled={cancellingId === req.id}
                          onClick={() => {
                            setCancelError('');
                            setConfirmCancelReq(req);
                          }}
                        >
                          {cancellingId === req.id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      ) : (
                        <span className="text-secondary small">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showInternalModal && (
        <ApplyLeaveModal
          onClose={() => setShowInternalModal(false)}
          onSuccess={() => {
            setShowInternalModal(false);
            setSuccessMsg('Leave request submitted to HR for approval.');
            loadLeaves(true);
          }}
        />
      )}

      {confirmCancelReq && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Cancel Leave Request</h5>
                <button
                  type="button"
                  className="btn-close"
                  disabled={Boolean(cancellingId)}
                  onClick={() => {
                    setCancelError('');
                    setConfirmCancelReq(null);
                  }}
                />
              </div>
              <div className="modal-body">
                <p className="mb-0">
                  Cancel your <strong>{confirmCancelReq.leave_type}</strong> leave from{' '}
                  <strong>{formatDay(confirmCancelReq.start_date)}</strong> to{' '}
                  <strong>{formatDay(confirmCancelReq.end_date)}</strong>?
                </p>
                {cancelError && (
                  <div className="alert alert-danger mt-2 mb-0" role="alert">
                    {cancelError}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-light"
                  disabled={Boolean(cancellingId)}
                  onClick={() => {
                    setCancelError('');
                    setConfirmCancelReq(null);
                  }}
                >
                  Keep Request
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={Boolean(cancellingId)}
                  onClick={handleConfirmCancel}
                >
                  {cancellingId ? 'Cancelling...' : 'Confirm Cancel'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default ManagerLeaveSection;
