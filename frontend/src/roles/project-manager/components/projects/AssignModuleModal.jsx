import React, { useMemo, useState } from 'react';
import managerPortalApi from '../../services/managerPortalApi.js';
import { useManagerPortal } from '../../context/useManagerPortal.js';
import './ProjectModal.css';

const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export function AssignModuleModal({ project, module, onAssigned, onClose }) {
  const { members, refreshPortalData } = useManagerPortal();
  const activeEmployees = useMemo(
    () =>
      (members || []).filter(
        (m) => m.status === 'Active' && ['EMPLOYEE', 'INTERN'].includes(String(m.role || '').toUpperCase())
      ),
    [members]
  );

  const isAlreadyAssigned = Boolean(module?.assigned_to);
  const [employeeUserId, setEmployeeUserId] = useState(module?.assigned_to || '');
  const [deadline, setDeadline] = useState(
    module?.deadline
      ? String(module.deadline).slice(0, 10)
      : project?.expected_end_date
        ? String(project.expected_end_date).slice(0, 10)
        : ''
  );
  const [priority, setPriority] = useState(String(module?.priority || 'MEDIUM').toUpperCase());
  const [instructions, setInstructions] = useState(module?.assignment_instructions || '');
  const [confirmReassign, setConfirmReassign] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isChangingAssignee = isAlreadyAssigned && employeeUserId && employeeUserId !== module.assigned_to;
  const features = Array.isArray(module?.features) ? module.features : [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!employeeUserId) {
      setError('Please select an employee from your authorized directory.');
      return;
    }
    if (isChangingAssignee && !confirmReassign) {
      setError('Please confirm reassignment to transfer this module to another employee.');
      return;
    }

    setSaving(true);
    try {
      await managerPortalApi.assignProjectModule(project.id, module.id, {
        employee_user_id: employeeUserId,
        deadline: deadline || null,
        priority,
        assignment_instructions: instructions.trim() || null,
        reassign: Boolean(isChangingAssignee)
      });
      await refreshPortalData(true);
      await onAssigned?.();
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          'Failed to assign module.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="pm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-module-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="pm-modal" style={{ maxWidth: '680px' }}>
        <div className="pm-modal__head">
          <div>
            <h2 id="assign-module-title" className="pm-modal__title">
              {isAlreadyAssigned ? 'Manage Module Assignment' : 'Assign Module'}
            </h2>
            <p className="mb-0 small text-muted">
              {project?.name} · {module?.name}
            </p>
          </div>
          <button
            type="button"
            className="pm-modal__close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        <form className="pm-modal__form" onSubmit={handleSubmit}>
          {error && (
            <div className="alert alert-danger py-2 px-3 small mb-0" role="alert">
              {error}
            </div>
          )}

          {isAlreadyAssigned && (
            <div className="alert alert-info py-2 px-3 small mb-0">
              <strong>Currently assigned to:</strong> {module.assigned_to_name || 'Assigned employee'}
              {' · '}
              <span>1 module-level task is active (no duplicate tasks will be created).</span>
            </div>
          )}

          <div className="p-3 rounded" style={{ background: 'var(--cmp-slate-50)', border: '1px solid var(--cmp-slate-200)' }}>
            <div className="fw-semibold mb-1">{module?.name}</div>
            <div className="small text-muted mb-2">{module?.description || 'No module description provided.'}</div>
            <div className="small fw-semibold mb-1">
              Included Module Features ({features.length})
            </div>
            {features.length === 0 ? (
              <div className="small text-muted">No features added to this module yet.</div>
            ) : (
              <ul className="mb-0 ps-3 small" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                {features.map((f) => (
                  <li key={f.id} className="mb-1">
                    <strong>{f.name}</strong>
                    {f.description ? ` — ${f.description}` : ''}
                    {f.expected_deliverables ? (
                      <div className="text-muted">Deliverables: {f.expected_deliverables}</div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pm-field">
            <label className="pm-field__label" htmlFor="am-employee">
              Assign to Employee (HR Directory) *
            </label>
            <select
              id="am-employee"
              className="pm-field__input pm-field__select"
              value={employeeUserId}
              onChange={(e) => {
                setEmployeeUserId(e.target.value);
                setConfirmReassign(false);
              }}
              disabled={saving}
              required
            >
              <option value="">Select an employee…</option>
              {activeEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.employeeCode || emp.designation})
                </option>
              ))}
            </select>
            {activeEmployees.length === 0 && (
              <span className="small text-warning">
                No active HR-created employees found in your authorized scope.
              </span>
            )}
          </div>

          {isChangingAssignee && (
            <label className="d-flex align-items-center gap-2 small">
              <input
                type="checkbox"
                checked={confirmReassign}
                onChange={(e) => setConfirmReassign(e.target.checked)}
                disabled={saving}
              />
              <span>
                Confirm reassigning this module from <strong>{module.assigned_to_name}</strong> (preserves assignment history).
              </span>
            </label>
          )}

          <div className="pm-field-row">
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="am-deadline">Module Deadline</label>
              <input
                id="am-deadline"
                type="date"
                className="pm-field__input"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                disabled={saving}
              />
            </div>
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="am-priority">Priority</label>
              <select
                id="am-priority"
                className="pm-field__input pm-field__select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                disabled={saving}
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="pm-field">
            <label className="pm-field__label" htmlFor="am-instructions">Assignment Instructions</label>
            <textarea
              id="am-instructions"
              rows={3}
              className="pm-field__input pm-field__textarea"
              placeholder="Provide module expectations, review criteria, or handoff notes…"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="pm-modal__footer">
            <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="pm-btn pm-btn--save" disabled={saving || activeEmployees.length === 0}>
              {saving
                ? 'Saving…'
                : isChangingAssignee
                  ? 'Reassign Module'
                  : isAlreadyAssigned
                    ? 'Update Assignment'
                    : 'Assign Module'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AssignModuleModal;
