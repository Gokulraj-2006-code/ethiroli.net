import { useEffect, useRef, useState } from 'react'
import { DEPARTMENTS } from '../../services/teamService'
import '../projects/ProjectModal.css'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function TeamMemberFormModal({ initialMember, onSave, onClose }) {
  const isEditing = Boolean(initialMember)

  const [form, setForm] = useState({
    name: initialMember?.name ?? '',
    email: initialMember?.email ?? '',
    designation: initialMember?.designation ?? '',
    department: initialMember?.department ?? DEPARTMENTS[0],
    status: initialMember?.status ?? 'Active',
  })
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
      errs.name = 'Full name is required.'
    }
    if (!form.email.trim()) {
      errs.email = 'Email address is required.'
    } else if (!EMAIL_REGEX.test(form.email.trim())) {
      errs.email = 'Please enter a valid corporate email address.'
    }
    if (!form.designation.trim()) {
      errs.designation = 'Designation is required.'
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
      setTimeout(() => onClose(), 950)
    }, 250)
  }

  return (
    <div
      className="pm-backdrop"
      ref={backdropRef}
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tmfm-title"
    >
      <div className="pm-modal">
        <div className="pm-modal__head">
          <h2 id="tmfm-title" className="pm-modal__title">
            {isEditing ? 'Edit Team Member' : 'Add Team Member'}
          </h2>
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
            <p>{isEditing ? 'Team member updated!' : 'Team member added!'}</p>
          </div>
        ) : (
          <form className="pm-modal__form" onSubmit={handleSubmit} noValidate>
            <div className={`pm-field ${errors.name ? 'pm-field--error' : ''}`}>
              <label className="pm-field__label" htmlFor="tmfm-name">
                Full Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="tmfm-name"
                ref={nameInputRef}
                type="text"
                className="pm-field__input"
                placeholder="e.g. Sarah Jenkins"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                aria-required="true"
              />
              {errors.name && (
                <span className="pm-field__error" role="alert">{errors.name}</span>
              )}
            </div>

            <div className={`pm-field ${errors.email ? 'pm-field--error' : ''}`}>
              <label className="pm-field__label" htmlFor="tmfm-email">
                Corporate Email <span aria-hidden="true">*</span>
              </label>
              <input
                id="tmfm-email"
                type="email"
                className="pm-field__input"
                placeholder="e.g. sarah.jenkins@company.com"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                aria-required="true"
              />
              {errors.email && (
                <span className="pm-field__error" role="alert">{errors.email}</span>
              )}
            </div>

            <div className={`pm-field ${errors.designation ? 'pm-field--error' : ''}`}>
              <label className="pm-field__label" htmlFor="tmfm-designation">
                Designation <span aria-hidden="true">*</span>
              </label>
              <input
                id="tmfm-designation"
                type="text"
                className="pm-field__input"
                placeholder="e.g. Senior Frontend Engineer"
                value={form.designation}
                onChange={(e) => set('designation', e.target.value)}
                aria-required="true"
              />
              {errors.designation && (
                <span className="pm-field__error" role="alert">{errors.designation}</span>
              )}
            </div>

            <div className="pm-field-row">
              <div className="pm-field">
                <label className="pm-field__label" htmlFor="tmfm-dept">Department</label>
                <select
                  id="tmfm-dept"
                  className="pm-field__input pm-field__select"
                  value={form.department}
                  onChange={(e) => set('department', e.target.value)}
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="pm-field">
                <label className="pm-field__label" htmlFor="tmfm-status">Account Status</label>
                <select
                  id="tmfm-status"
                  className="pm-field__input pm-field__select"
                  value={form.status}
                  onChange={(e) => set('status', e.target.value)}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="pm-modal__footer">
              <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="pm-btn pm-btn--save" disabled={saving}>
                {saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Add Member'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
