import { useEffect, useRef, useState } from 'react'
import '../projects/ProjectModal.css'

export function ModuleFormModal({ initialModule, onSave, onClose }) {
  const isEditing = Boolean(initialModule)
  const [name, setName] = useState(initialModule?.name ?? '')
  const [description, setDescription] = useState(initialModule?.description ?? '')
  const [error, setError] = useState('')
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

  function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Module name is required.')
      return
    }
    setSaving(true)
    setTimeout(() => {
      onSave({ name, description })
      setSuccess(true)
      setSaving(false)
      setTimeout(() => onClose(), 1100)
    }, 250)
  }

  return (
    <div
      className="pm-backdrop"
      ref={backdropRef}
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mfm-title"
    >
      <div className="pm-modal">
        <div className="pm-modal__head">
          <h2 id="mfm-title" className="pm-modal__title">
            {isEditing ? 'Edit Module' : 'Create Module'}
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
            <p>{isEditing ? 'Module updated successfully!' : 'Module created successfully!'}</p>
          </div>
        ) : (
          <form className="pm-modal__form" onSubmit={handleSubmit} noValidate>
            <div className={`pm-field ${error ? 'pm-field--error' : ''}`}>
              <label className="pm-field__label" htmlFor="mfm-name">
                Module Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="mfm-name"
                ref={nameInputRef}
                type="text"
                className="pm-field__input"
                placeholder="e.g. Authentication & Access Control"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (error) setError('')
                }}
                aria-required="true"
                aria-describedby={error ? 'mfm-name-err' : undefined}
              />
              {error && (
                <span id="mfm-name-err" className="pm-field__error" role="alert">
                  {error}
                </span>
              )}
            </div>

            <div className="pm-field">
              <label className="pm-field__label" htmlFor="mfm-desc">Description</label>
              <textarea
                id="mfm-desc"
                className="pm-field__input pm-field__textarea"
                placeholder="Describe the scope and deliverables of this module…"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="pm-modal__footer">
              <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="pm-btn pm-btn--save" disabled={saving}>
                {saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Module'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
