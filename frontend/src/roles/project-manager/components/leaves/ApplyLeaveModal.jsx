import React, { useState } from 'react';
import managerPortalApi from '../../services/managerPortalApi.js';

function countDays(start, end) {
  if (!start || !end) return 0;
  const toDay = (v) => {
    const m = String(v).match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? new Date(`${m[1]}T00:00:00`) : new Date(v);
  };
  const a = toDay(start);
  const b = toDay(end);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  const diff = Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
  return diff > 0 ? diff : 0;
}

/**
 * Modal allowing a Project Manager to apply for leave and submit it to HR.
 */
export function ApplyLeaveModal({ onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    leave_type: 'CASUAL',
    start_date: '',
    end_date: '',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const requestedDays = countDays(formData.start_date, formData.end_date);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!formData.start_date || !formData.end_date || !formData.reason.trim()) {
      setError('Leave type, dates, and reason are required.');
      return;
    }
    if (formData.end_date < formData.start_date) {
      setError('End date must be on or after the start date.');
      return;
    }

    setSubmitting(true);
    try {
      await managerPortalApi.applyLeave({
        leave_type: formData.leave_type,
        start_date: formData.start_date,
        end_date: formData.end_date,
        reason: formData.reason.trim(),
      });
      onSuccess?.();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to submit leave request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal show d-block"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}
      tabIndex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pm-apply-leave-title"
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow">
          <div className="modal-header">
            <h5 id="pm-apply-leave-title" className="modal-title fw-bold">
              Apply for Leave
            </h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={onClose} disabled={submitting} />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {error && (
                <div className="alert alert-danger py-2 mb-3" role="alert">
                  {error}
                </div>
              )}
              <div className="mb-3">
                <label htmlFor="pm-leave-type" className="form-label fw-semibold">
                  Leave Type
                </label>
                <select
                  id="pm-leave-type"
                  className="form-select"
                  value={formData.leave_type}
                  onChange={(e) => setFormData({ ...formData, leave_type: e.target.value })}
                >
                  <option value="CASUAL">Casual Leave</option>
                  <option value="SICK">Sick / Medical Leave</option>
                  <option value="EARNED">Earned / Privilege Leave</option>
                </select>
              </div>
              <div className="row g-2 mb-3">
                <div className="col-6">
                  <label htmlFor="pm-leave-start" className="form-label fw-semibold">
                    Start Date
                  </label>
                  <input
                    id="pm-leave-start"
                    type="date"
                    className="form-control"
                    required
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  />
                </div>
                <div className="col-6">
                  <label htmlFor="pm-leave-end" className="form-label fw-semibold">
                    End Date
                  </label>
                  <input
                    id="pm-leave-end"
                    type="date"
                    className="form-control"
                    required
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  />
                </div>
              </div>
              {requestedDays > 0 && (
                <div className="alert alert-info d-flex align-items-center gap-2 py-2 mb-3">
                  <i className="bi bi-calendar-range" aria-hidden="true" />
                  <span>
                    Requesting <strong>{requestedDays}</strong> day{requestedDays === 1 ? '' : 's'} of leave
                    {' '}({formData.start_date} &rarr; {formData.end_date}) — routed to HR for approval
                  </span>
                </div>
              )}
              <div className="mb-1">
                <label htmlFor="pm-leave-reason" className="form-label fw-semibold">
                  Reason
                </label>
                <textarea
                  id="pm-leave-reason"
                  className="form-control"
                  rows="3"
                  placeholder="Provide a brief reason for HR review..."
                  required
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-light" onClick={onClose} disabled={submitting}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Leave Request'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ApplyLeaveModal;
