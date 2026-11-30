import { useEffect, useRef, useState } from 'react'
import { SAMPLE_TEAM_MEMBERS } from '../../services/featureService'
import { useManagerPortal } from '../../context/useManagerPortal'
import '../projects/ProjectModal.css'

const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical']
const STATUS_OPTIONS = [
  { value: 'PLANNING', label: 'Planning' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'SUBMITTED_FOR_REVIEW', label: 'Submitted for Review' },
  { value: 'COMPLETED', label: 'Completed' },
]

const EMPTY_FORM = {
  name: '',
  description: '',
  owner: SAMPLE_TEAM_MEMBERS[0],
  startDate: '',
  dueDate: '',
  priority: 'Medium',
  status: 'PLANNING',
  progress: 0,
}

export function CreateFeatureModal({ onSave, onClose }) {
  const { members } = useManagerPortal()
  const memberOptions = members?.length ? members.map((m) => m.name) : SAMPLE_TEAM_MEMBERS
  const [form, setForm] = useState({ ...EMPTY_FORM, owner: memberOptions[0] || SAMPLE_TEAM_MEMBERS[0] })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)

  const nameInputRef = useRef(null)
  const backdropRef = useRef(null)

  useEffect(() => {
    const timer = setTimeout(() => nameInputRef.current?.focus(), 50)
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
    if (!form.name.trim()) {
      errs.name = 'Feature name is required.'
    }
    if (!form.owner.trim()) {
      errs.owner = 'Please select a responsible team member.'
    }
    if (form.startDate && form.dueDate && form.dueDate < form.startDate) {
      errs.dueDate = 'Due date must be on or after the start date.'
    }
    const pct = Number(form.progress)
    if (Number.isNaN(pct) || pct < 0 || pct > 100) {
      errs.progress = 'Progress must be between 0 and 100.'
    }
    return errs
  }

  function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setSaving(true)
    setTimeout(() => {
      onSave(form)
      setSuccess(true)
      setSaving(false)
      setTimeout(() => onClose(), 1200)
    }, 300)
  }

  return (
    <div
      className="pm-backdrop"
      ref={backdropRef}
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cfm-title"
    >
      <div className="pm-modal">
        <div className="pm-modal__head">
          <h2 id="cfm-title" className="pm-modal__title">Create Feature</h2>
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

        {success ? (
          <div className="pm-modal__success" role="status">
            <span className="pm-success-icon" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M8 12l3 3 5-5" />
              </svg>
            </span>
            <p>Feature created successfully!</p>
          </div>
        ) : (
          <form className="pm-modal__form" onSubmit={handleSubmit} noValidate>
            <div className={`pm-field ${errors.name ? 'pm-field--error' : ''}`}>
              <label className="pm-field__label" htmlFor="cfm-name">
                Feature Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="cfm-name"
                ref={nameInputRef}
                type="text"
                className="pm-field__input"
                placeholder="e.g. Role-Based Access Control"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                aria-required="true"
                aria-describedby={errors.name ? 'cfm-name-err' : undefined}
              />
              {errors.name && (
                <span id="cfm-name-err" className="pm-field__error" role="alert">
                  {errors.name}
                </span>
              )}
            </div>

            <div className="pm-field">
              <label className="pm-field__label" htmlFor="cfm-desc">Description</label>
              <textarea
                id="cfm-desc"
                className="pm-field__input pm-field__textarea"
                placeholder="Describe the feature scope and goals…"
                rows={3}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </div>

            <div className={`pm-field ${errors.owner ? 'pm-field--error' : ''}`}>
              <label className="pm-field__label" htmlFor="cfm-owner">
                Feature Owner (Team Member) <span aria-hidden="true">*</span>
              </label>
              <select
                id="cfm-owner"
                className="pm-field__input pm-field__select"
                value={form.owner}
                onChange={(e) => set('owner', e.target.value)}
                aria-required="true"
              >
                {memberOptions.map((member) => (
                  <option key={member} value={member}>{member}</option>
                ))}
              </select>
              {errors.owner && (
                <span className="pm-field__error" role="alert">{errors.owner}</span>
              )}
            </div>

            <div className="pm-field-row">
              <div className="pm-field">
                <label className="pm-field__label" htmlFor="cfm-start">Start Date</label>
                <input
                  id="cfm-start"
                  type="date"
                  className="pm-field__input"
                  value={form.startDate}
                  onChange={(e) => set('startDate', e.target.value)}
                />
              </div>
              <div className={`pm-field ${errors.dueDate ? 'pm-field--error' : ''}`}>
                <label className="pm-field__label" htmlFor="cfm-due">Due Date</label>
                <input
                  id="cfm-due"
                  type="date"
                  className="pm-field__input"
                  value={form.dueDate}
                  onChange={(e) => set('dueDate', e.target.value)}
                  aria-describedby={errors.dueDate ? 'cfm-due-err' : undefined}
                />
                {errors.dueDate && (
                  <span id="cfm-due-err" className="pm-field__error" role="alert">
                    {errors.dueDate}
                  </span>
                )}
              </div>
            </div>

            <div className="pm-field-row">
              <div className="pm-field">
                <label className="pm-field__label" htmlFor="cfm-priority">Priority</label>
                <select
                  id="cfm-priority"
                  className="pm-field__input pm-field__select"
                  value={form.priority}
                  onChange={(e) => set('priority', e.target.value)}
                >
                  {PRIORITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="pm-field">
                <label className="pm-field__label" htmlFor="cfm-status">Status</label>
                <select
                  id="cfm-status"
                  className="pm-field__input pm-field__select"
                  value={form.status}
                  onChange={(e) => set('status', e.target.value)}
                >
                  {STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className={`pm-field ${errors.progress ? 'pm-field--error' : ''}`}>
              <label className="pm-field__label" htmlFor="cfm-progress">
                Initial Progress ({form.progress}%)
              </label>
              <input
                id="cfm-progress"
                type="number"
                min={0}
                max={100}
                className="pm-field__input"
                value={form.progress}
                onChange={(e) => set('progress', e.target.value)}
              />
              {errors.progress && (
                <span className="pm-field__error" role="alert">{errors.progress}</span>
              )}
            </div>

            <div className="pm-modal__footer">
              <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="pm-btn pm-btn--save" disabled={saving}>
                {saving ? 'Saving…' : 'Create Feature'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
