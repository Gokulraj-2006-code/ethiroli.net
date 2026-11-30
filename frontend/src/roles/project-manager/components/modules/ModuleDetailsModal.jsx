import { useEffect, useRef } from 'react'
import { getModuleProgress } from '../../services/moduleService'
import '../projects/ProjectModal.css'

export function ModuleDetailsModal({ module, projectName, onEdit, onClose }) {
  const backdropRef = useRef(null)
  const closeRef = useRef(null)

  useEffect(() => {
    if (!module) return
    const timer = setTimeout(() => closeRef.current?.focus(), 50)
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [module, onClose])

  function handleBackdrop(e) {
    if (e.target === backdropRef.current) onClose()
  }

  if (!module) return null

  const progress = getModuleProgress(module)
  const remaining = Math.max(0, module.totalTasks - module.completedTasks)

  return (
    <div
      className="pm-backdrop"
      ref={backdropRef}
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mdm-title"
    >
      <div className="pm-modal pm-modal--details">
        <div className="pm-modal__head">
          <h2 id="mdm-title" className="pm-modal__title">Module Details</h2>
          <button
            type="button"
            ref={closeRef}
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

        <div className="pm-modal__body">
          <div className="pdm-title-row">
            <h3 className="pdm-proj-name">{module.name}</h3>
            <span className="pdm-status pdm-status--planning">{progress}% Complete</span>
          </div>

          <p className="pdm-desc">
            {module.description || 'No description provided for this module.'}
          </p>

          <dl className="pdm-grid">
            <div className="pdm-grid__item">
              <dt>Project</dt>
              <dd>{projectName}</dd>
            </div>
            <div className="pdm-grid__item">
              <dt>Total Tasks</dt>
              <dd>{module.totalTasks}</dd>
            </div>
            <div className="pdm-grid__item">
              <dt>Completed Tasks</dt>
              <dd>{module.completedTasks}</dd>
            </div>
            <div className="pdm-grid__item">
              <dt>Remaining Tasks</dt>
              <dd>{remaining}</dd>
            </div>
          </dl>

          <div className="pdm-progress">
            <div className="pdm-progress__header">
              <span className="pdm-progress__label">Module Progress</span>
              <span className="pdm-progress__pct">{progress}%</span>
            </div>
            <div
              className="pdm-progress__bar"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="pdm-progress__fill" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <p className="pdm-sample-note">* All data shown is sample data for demonstration purposes only.</p>
        </div>

        <div className="pm-modal__footer">
          <button
            type="button"
            className="pm-btn pm-btn--cancel"
            onClick={() => {
              onClose()
              onEdit(module)
            }}
          >
            Edit Module
          </button>
          <button type="button" className="pm-btn pm-btn--save" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
