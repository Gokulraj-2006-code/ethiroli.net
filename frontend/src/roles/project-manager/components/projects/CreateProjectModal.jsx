import { useEffect, useRef, useState } from 'react'
import './ProjectModal.css'

const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical']
const STATUS_OPTIONS = ['Planning', 'In Progress', 'On Hold', 'Completed']

const EMPTY_FORM = {
  name: '',
  description: '',
  client_name: '',
  manager: '',
  startDate: '',
  dueDate: '',
  priority: 'Medium',
  status: 'Planning',
}

export function CreateProjectModal({ onSave, onClose }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const firstInputRef = useRef(null)
  const backdropRef = useRef(null)

  // Focus first input and close on Escape
  useEffect(() => {
    const timer = setTimeout(() => firstInputRef.current?.focus(), 50)
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  function handleBackdrop(e) {
    if (e.target === backdropRef.current) onClose()
  }

  function set(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  function validate() {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Project name is required.'
    if (form.startDate && form.dueDate && form.dueDate < form.startDate) {
      errs.dueDate = 'Due date must be on or after the start date.'
    }
    return errs
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setSaving(true)
    try {
      await onSave(form)
      setSuccess(true)
      setTimeout(() => onClose(), 900)
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Failed to create project.'
      setErrors({ submit: message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="pm-backdrop"
      ref={backdropRef}
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cpm-title"
    >
      <div className="pm-modal">
        {/* Header */}
        <div className="pm-modal__head">
          <h2 id="cpm-title" className="pm-modal__title">Create Project</h2>
          <button
            type="button"
            className="pm-modal__close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Success state */}
        {success ? (
          <div className="pm-modal__success" role="status">
            <span className="pm-success-icon" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M8 12l3 3 5-5" />
              </svg>
            </span>
            <p>Project created successfully!</p>
          </div>
        ) : (
          <form className="pm-modal__form" onSubmit={handleSubmit} noValidate>
            {/* Row 1 – Name */}
            <div className={`pm-field ${errors.name ? 'pm-field--error' : ''}`}>
              <label className="pm-field__label" htmlFor="cpm-name">
                Project Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="cpm-name"
                ref={firstInputRef}
                type="text"
                className="pm-field__input"
                placeholder="e.g. Website Redesign"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                aria-required="true"
                aria-describedby={errors.name ? 'cpm-name-err' : undefined}
              />
              {errors.name && (
                <span id="cpm-name-err" className="pm-field__error" role="alert">{errors.name}</span>
              )}
            </div>

            {/* Row 2 – Description */}
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="cpm-desc">Description</label>
              <textarea
                id="cpm-desc"
                className="pm-field__input pm-field__textarea"
                placeholder="Brief description of the project…"
                rows={3}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </div>

            {/* Row 3 – Client Name */}
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="cpm-client">Client Name</label>
              <input
                id="cpm-client"
                type="text"
                className="pm-field__input"
                placeholder="e.g. Acme Corp (optional)"
                value={form.client_name}
                onChange={(e) => set('client_name', e.target.value)}
              />
            </div>

            {/* Row 4 – Dates */}
            <div className="pm-field-row">
              <div className="pm-field">
                <label className="pm-field__label" htmlFor="cpm-start">Start Date</label>
                <input
                  id="cpm-start"
                  type="date"
                  className="pm-field__input"
                  value={form.startDate}
                  onChange={(e) => set('startDate', e.target.value)}
                />
              </div>
              <div className={`pm-field ${errors.dueDate ? 'pm-field--error' : ''}`}>
                <label className="pm-field__label" htmlFor="cpm-due">Due Date</label>
                <input
                  id="cpm-due"
                  type="date"
                  className="pm-field__input"
                  value={form.dueDate}
                  onChange={(e) => set('dueDate', e.target.value)}
                  aria-describedby={errors.dueDate ? 'cpm-due-err' : undefined}
                />
                {errors.dueDate && (
                  <span id="cpm-due-err" className="pm-field__error" role="alert">{errors.dueDate}</span>
                )}
              </div>
            </div>

            {/* Row 5 – Priority & Status */}
            <div className="pm-field-row">
              <div className="pm-field">
                <label className="pm-field__label" htmlFor="cpm-priority">Priority</label>
                <select
                  id="cpm-priority"
                  className="pm-field__input pm-field__select"
                  value={form.priority}
                  onChange={(e) => set('priority', e.target.value)}
                >
                  {PRIORITY_OPTIONS.map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div className="pm-field">
                <label className="pm-field__label" htmlFor="cpm-status">Status</label>
                <select
                  id="cpm-status"
                  className="pm-field__input pm-field__select"
                  value={form.status}
                  onChange={(e) => set('status', e.target.value)}
                >
                  {STATUS_OPTIONS.map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
            </div>

            {/* Footer */}
            {errors.submit && (
              <div className="pm-field__error" role="alert">{errors.submit}</div>
            )}
            <div className="pm-modal__footer">
              <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="pm-btn pm-btn--save" disabled={saving}>
                {saving ? 'Saving…' : 'Create Project'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
