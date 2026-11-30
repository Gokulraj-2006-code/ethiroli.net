import { useEffect, useRef } from 'react'
import { STATUS_LABELS } from '../../services/featureService'
import { getInitials } from '../../services/teamService'
import '../projects/ProjectModal.css'
import './TeamMemberDetailsModal.css'

const FEATURE_STATUS_CLASS = {
  PLANNING: 'tmdm-status--planning',
  IN_PROGRESS: 'tmdm-status--progress',
  SUBMITTED_FOR_REVIEW: 'tmdm-status--review',
  COMPLETED: 'tmdm-status--done',
  REJECTED: 'tmdm-status--rejected',
}

function fmtDate(dateStr) {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('-')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`
}

export function TeamMemberDetailsModal({ member, workload, onEdit, onClose }) {
  const backdropRef = useRef(null)
  const closeRef = useRef(null)

  useEffect(() => {
    if (!member) return
    const timer = setTimeout(() => closeRef.current?.focus(), 50)
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [member, onClose])

  function handleBackdrop(e) {
    if (e.target === backdropRef.current) onClose()
  }

  if (!member) return null

  const isActive = member.status === 'Active'
  const wl = workload || {
    assignedFeatures: [],
    totalAssigned: 0,
    completedCount: 0,
    inProgressCount: 0,
    pendingReviewCount: 0,
    overallProgress: 0,
  }

  return (
    <div
      className="pm-backdrop"
      ref={backdropRef}
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tmdm-title"
    >
      <div className="pm-modal tmdm-modal">
        <div className="pm-modal__head">
          <h2 id="tmdm-title" className="pm-modal__title">Team Member Details</h2>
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

        <div className="pm-modal__body tmdm-body">
          {/* Profile header */}
          <div className="tmdm-profile">
            <div className="tmdm-avatar" aria-hidden="true">
              {getInitials(member.name)}
            </div>
            <div className="tmdm-profile__info">
              <div className="tmdm-profile__top">
                <h3 className="tmdm-name">{member.name}</h3>
                <span className={`tmdm-acct ${isActive ? 'tmdm-acct--active' : 'tmdm-acct--inactive'}`}>
                  {member.status}
                </span>
              </div>
              <p className="tmdm-role">{member.designation} · {member.department}</p>
              <p className="tmdm-email">{member.email}</p>
            </div>
          </div>

          {/* Workload summary */}
          <div className="tmdm-summary">
            <div className="tmdm-summary-card">
              <span>Assigned</span>
              <strong>{wl.totalAssigned}</strong>
            </div>
            <div className="tmdm-summary-card">
              <span>Completed</span>
              <strong>{wl.completedCount}</strong>
            </div>
            <div className="tmdm-summary-card">
              <span>In Progress</span>
              <strong>{wl.inProgressCount}</strong>
            </div>
            <div className="tmdm-summary-card">
              <span>Pending Review</span>
              <strong>{wl.pendingReviewCount}</strong>
            </div>
            <div className="tmdm-summary-card">
              <span>Overall Progress</span>
              <strong>{wl.overallProgress}%</strong>
            </div>
          </div>

          {/* Assigned Features */}
          <div className="tmdm-features">
            <h4 className="tmdm-features__heading">
              Assigned Features ({wl.assignedFeatures.length})
            </h4>

            {wl.assignedFeatures.length === 0 ? (
              <p className="tmdm-empty">No features are currently assigned to {member.name}.</p>
            ) : (
              <ul className="tmdm-feature-list" role="list">
                {wl.assignedFeatures.map((feat) => (
                  <li key={feat.id} className="tmdm-feature-item">
                    <div className="tmdm-feature-top">
                      <div>
                        <span className="tmdm-feature-name">{feat.name}</span>
                        <span className="tmdm-feature-proj">{feat.projectName}</span>
                      </div>
                      <span className={`tmdm-status ${FEATURE_STATUS_CLASS[feat.status] ?? ''}`}>
                        {STATUS_LABELS[feat.status] ?? feat.status}
                      </span>
                    </div>

                    <div className="tmdm-feature-bottom">
                      <span className="tmdm-deadline">Due: {fmtDate(feat.dueDate)}</span>
                      <div className="tmdm-prog-wrap">
                        <div
                          className="tmdm-prog-bar"
                          role="progressbar"
                          aria-valuenow={feat.progress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div className="tmdm-prog-fill" style={{ width: `${feat.progress}%` }} />
                        </div>
                        <span className="tmdm-prog-pct">{feat.progress}%</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

        </div>

        <div className="pm-modal__footer">
          {onEdit && (
            <button
              type="button"
              className="pm-btn pm-btn--cancel"
              onClick={() => {
                onClose()
                onEdit(member)
              }}
            >
              Edit Member
            </button>
          )}
          <button type="button" className="pm-btn pm-btn--save" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
