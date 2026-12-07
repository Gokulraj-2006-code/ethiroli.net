import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../../common/hooks/useAuth.js'
import { useManagerPortal } from '../../context/useManagerPortal.js'
import './ProjectModal.css'

const PRIORITY_CLASS = {
  Low: 'pdm-badge--low',
  Medium: 'pdm-badge--medium',
  High: 'pdm-badge--high',
  Critical: 'pdm-badge--critical',
}

const STATUS_CLASS = {
  'Awaiting Acceptance': 'pdm-status--hold',
  Planning: 'pdm-status--planning',
  'In Progress': 'pdm-status--progress',
  'On Hold': 'pdm-status--hold',
  Completed: 'pdm-status--done',
}

function fmt(dateStr) {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('-')
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`
}

export function ProjectDetailsModal({ project, onClose }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { acceptProject } = useManagerPortal()
  const backdropRef = useRef(null)
  const closeRef = useRef(null)
  const [accepting, setAccepting] = useState(false)
  const [acceptError, setAcceptError] = useState('')

  useEffect(() => {
    setAcceptError('')
  }, [project])

  useEffect(() => {
    if (!project) return
    setTimeout(() => closeRef.current?.focus(), 50)
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [project, onClose])

  function handleBackdrop(e) {
    if (e.target === backdropRef.current) onClose()
  }

  if (!project) return null

  return (
    <div
      className="pm-backdrop"
      ref={backdropRef}
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdm-title"
    >
      <div className="pm-modal pm-modal--details">
        {/* Header */}
        <div className="pm-modal__head">
          <h2 id="pdm-title" className="pm-modal__title">Project Details</h2>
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

        {/* Body */}
        <div className="pm-modal__body">
          {/* Title row */}
          <div className="pdm-title-row">
            <h3 className="pdm-proj-name">{project.name}</h3>
            <div className="pdm-badges">
              <span className={`pdm-badge ${PRIORITY_CLASS[project.priority] ?? ''}`}>
                {project.priority}
              </span>
              <span className={`pdm-status ${STATUS_CLASS[project.status] ?? ''}`}>
                {project.status}
              </span>
            </div>
          </div>

          {project.description && (
            <p className="pdm-desc">{project.description}</p>
          )}

          {/* Detail grid */}
          <dl className="pdm-grid">
            <div className="pdm-grid__item">
              <dt>Project Manager</dt>
              <dd>{project.manager || 'Unassigned'}</dd>
            </div>
            <div className="pdm-grid__item">
              <dt>Start Date</dt>
              <dd>{fmt(project.startDate)}</dd>
            </div>
            <div className="pdm-grid__item">
              <dt>Due Date</dt>
              <dd>{fmt(project.dueDate)}</dd>
            </div>
            <div className="pdm-grid__item">
              <dt>Priority</dt>
              <dd>
                <span className={`pdm-badge ${PRIORITY_CLASS[project.priority] ?? ''}`}>
                  {project.priority}
                </span>
              </dd>
            </div>
            <div className="pdm-grid__item">
              <dt>Status</dt>
              <dd>
                <span className={`pdm-status ${STATUS_CLASS[project.status] ?? ''}`}>
                  {project.status}
                </span>
              </dd>
            </div>
          </dl>

          {/* Progress */}
          <div className="pdm-progress">
            <div className="pdm-progress__header">
              <span className="pdm-progress__label">Overall Progress</span>
              <span className="pdm-progress__pct">{project.progress}%</span>
            </div>
            <div
              className="pdm-progress__bar"
              role="progressbar"
              aria-valuenow={project.progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="pdm-progress__fill" style={{ width: `${project.progress}%` }} />
            </div>
          </div>

          {acceptError && (
            <div className="alert alert-danger py-2 mt-2 mb-0 small" role="alert">{acceptError}</div>
          )}
        </div>

        {/* Footer */}
        <div className="pm-modal__footer">
          {project.raw?.status === 'AWAITING_MANAGER_ACCEPTANCE'
            && !project.raw?.manager_accepted_at
            && (['ADMIN', 'SUPER_ADMIN'].includes(user?.role) || project.raw?.manager_id === user?.id) && (
            <button
              type="button"
              className="btn btn-success btn-sm"
              disabled={accepting}
              onClick={async () => {
                setAccepting(true)
                setAcceptError('')
                try {
                  await acceptProject(project.id)
                  onClose()
                } catch (err) {
                  setAcceptError(err?.response?.data?.message || err?.message || 'Could not accept project.')
                } finally {
                  setAccepting(false)
                }
              }}
            >
              {accepting ? 'Accepting…' : 'Accept Project'}
            </button>
          )}
          <button
            type="button"
            className="pm-btn pm-btn--save"
            onClick={() => {
              onClose()
              navigate(`/app/manager/projects/${project.id}`, { state: { project } })
            }}
          >
            Open Workspace
          </button>
          <button
            type="button"
            className="pm-btn pm-btn--save"
            onClick={() => {
              onClose()
              navigate(`/app/manager/portal-projects/${project.id}/modules`, { state: { project } })
            }}
          >
            View Modules
          </button>
          <button
            type="button"
            className="pm-btn pm-btn--save"
            onClick={() => {
              onClose()
              navigate(`/app/manager/portal-projects/${project.id}/features`, { state: { project } })
            }}
          >
            View Features
          </button>
          <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
