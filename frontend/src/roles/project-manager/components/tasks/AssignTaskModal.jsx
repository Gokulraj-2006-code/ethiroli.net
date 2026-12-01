import React, { useEffect, useRef, useState } from 'react';
import { useManagerPortal } from '../../context/useManagerPortal.js';
import '../projects/ProjectModal.css';

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

export function AssignTaskModal({ onClose, defaultProjectId = '', defaultFeatureName = '' }) {
  const { projects, members, createTask } = useManagerPortal();
  const assignableEmployees = members.filter((m) => m.role !== 'PROJECT_MANAGER');
  const inScopeEmployees = assignableEmployees.filter((m) => m.inManagerScope !== false);

  const [form, setForm] = useState({
    description: '',
    project_id: defaultProjectId,
    feature_id: '',
    feature_name: defaultFeatureName,
    assigned_to: (defaultProjectId ? assignableEmployees : (inScopeEmployees.length ? inScopeEmployees : assignableEmployees))[0]?.id || '',
    priority: 'MEDIUM',
    due_date: '',
    expected_deliverables: '',
  });
  const staffOptions = form.project_id
    ? (assignableEmployees.length ? assignableEmployees : members)
    : (inScopeEmployees.length ? inScopeEmployees : (assignableEmployees.length ? assignableEmployees : members));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const firstInputRef = useRef(null);
  const backdropRef = useRef(null);

  useEffect(() => {
    if (!form.assigned_to && staffOptions.length > 0) {
      setForm((prev) => (prev.assigned_to ? prev : { ...prev, assigned_to: staffOptions[0].id }));
    }
  }, [form.assigned_to, staffOptions]);

  useEffect(() => {
    const timer = setTimeout(() => firstInputRef.current?.focus(), 50);
    const onKey = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, submitting]);

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (submitError) setSubmitError('');
  };

  const validate = () => {
    const errs = {};
    if (!form.description.trim()) errs.description = 'Task description is required.';
    if (!form.assigned_to) errs.assigned_to = 'Please select an employee.';
    if (!form.due_date) {
      errs.due_date = 'Deadline is required.';
    } else {
      const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      if (form.due_date < todayStr) errs.due_date = 'Deadline cannot be in the past.';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    try {
      await createTask({
        description: form.description.trim(),
        project_id: form.project_id || undefined,
        feature_id: form.feature_id.trim() || undefined,
        feature_name: form.feature_name.trim() || undefined,
        assigned_to: form.assigned_to,
        priority: form.priority,
        due_date: form.due_date,
        expected_deliverables: form.expected_deliverables.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setSubmitError(err?.response?.data?.message || err?.message || 'Failed to create task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="pm-backdrop"
      ref={backdropRef}
      onClick={(e) => {
        if (e.target === backdropRef.current && !submitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="atm-title"
    >
      <div className="pm-modal">
        <div className="pm-modal__head">
          <h2 id="atm-title" className="pm-modal__title">Assign Task to Employee</h2>
          <button
            type="button"
            className="pm-modal__close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form className="pm-modal__form" onSubmit={handleSubmit} noValidate>
          {submitError && (
            <div className="alert alert-danger mb-2 py-2 px-3 small" role="alert">
              {submitError}
            </div>
          )}

          <div className={`pm-field ${errors.description ? 'pm-field--error' : ''}`}>
            <label className="pm-field__label" htmlFor="atm-desc">
              Task Title / Description <span aria-hidden="true">*</span>
            </label>
            <input
              id="atm-desc"
              ref={firstInputRef}
              type="text"
              className="pm-field__input"
              placeholder="e.g. Build pricing calculator unit tests"
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
            />
            {errors.description && <span className="pm-field__error" role="alert">{errors.description}</span>}
          </div>

          <div className="pm-field-row">
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="atm-project">Project (Optional)</label>
              <select
                id="atm-project"
                className="pm-field__input pm-field__select"
                value={form.project_id}
                onChange={(e) => setField('project_id', e.target.value)}
              >
                <option value="">General / No Project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="atm-feature">Feature Name (Optional)</label>
              <input
                id="atm-feature"
                type="text"
                className="pm-field__input"
                placeholder="e.g. Interactive Pricing Calculator"
                value={form.feature_name}
                onChange={(e) => setField('feature_name', e.target.value)}
              />
            </div>
          </div>

          <div className={`pm-field ${errors.assigned_to ? 'pm-field--error' : ''}`}>
            <label className="pm-field__label" htmlFor="atm-assignee">
              Assign Employee <span aria-hidden="true">*</span>
            </label>
            <select
              id="atm-assignee"
              className="pm-field__input pm-field__select"
              value={form.assigned_to}
              onChange={(e) => setField('assigned_to', e.target.value)}
            >
              <option value="">Select employee…</option>
              {staffOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.designation || m.role})
                </option>
              ))}
            </select>
            {errors.assigned_to && <span className="pm-field__error" role="alert">{errors.assigned_to}</span>}
          </div>

          <div className="pm-field-row">
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="atm-priority">Priority</label>
              <select
                id="atm-priority"
                className="pm-field__input pm-field__select"
                value={form.priority}
                onChange={(e) => setField('priority', e.target.value)}
              >
                {PRIORITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className={`pm-field ${errors.due_date ? 'pm-field--error' : ''}`}>
              <label className="pm-field__label" htmlFor="atm-due">
                Deadline <span aria-hidden="true">*</span>
              </label>
              <input
                id="atm-due"
                type="date"
                className="pm-field__input"
                value={form.due_date}
                onChange={(e) => setField('due_date', e.target.value)}
              />
              {errors.due_date && <span className="pm-field__error" role="alert">{errors.due_date}</span>}
            </div>
          </div>

          <div className="pm-field">
            <label className="pm-field__label" htmlFor="atm-deliverables">Expected Deliverables</label>
            <textarea
              id="atm-deliverables"
              className="pm-field__input pm-field__textarea"
              rows={3}
              placeholder="Specify expected deliverables, acceptance criteria, or PR/test expectations…"
              value={form.expected_deliverables}
              onChange={(e) => setField('expected_deliverables', e.target.value)}
            />
          </div>

          <div className="pm-modal__footer">
            <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="pm-btn pm-btn--save" disabled={submitting}>
              {submitting ? 'Assigning…' : 'Assign Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
