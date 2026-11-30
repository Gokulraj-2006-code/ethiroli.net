import { getInitials } from '../../services/teamService'
import './TeamCard.css'

export function TeamCard({
  member,
  workload,
  onViewDetails,
  onEdit,
  onToggleStatus,
}) {
  const isActive = member.status === 'Active'
  const wl = workload || {
    totalAssigned: 0,
    completedCount: 0,
    inProgressCount: 0,
    pendingReviewCount: 0,
    overallProgress: 0,
  }

  return (
    <article
      className={`tc-card ${!isActive ? 'tc-card--inactive' : ''}`}
      aria-label={`Team member: ${member.name}`}
    >
      <div className="tc-card__head">
        <div className="tc-card__identity">
          <div className="tc-card__avatar" aria-hidden="true">
            {getInitials(member.name)}
          </div>
          <div className="tc-card__titles">
            <h3 className="tc-card__name">{member.name}</h3>
            <span className="tc-card__email">{member.email}</span>
          </div>
        </div>
        <span className={`tc-status ${isActive ? 'tc-status--active' : 'tc-status--inactive'}`}>
          {member.status}
        </span>
      </div>

      <dl className="tc-card__meta">
        <div className="tc-card__meta-item">
          <dt>Designation</dt>
          <dd>{member.designation}</dd>
        </div>
        <div className="tc-card__meta-item">
          <dt>Department</dt>
          <dd>{member.department}</dd>
        </div>
      </dl>

      <div className="tc-card__stats">
        <div className="tc-stat">
          <span>Assigned</span>
          <strong>{wl.totalAssigned}</strong>
        </div>
        <div className="tc-stat">
          <span>Completed</span>
          <strong>{wl.completedCount}</strong>
        </div>
        <div className="tc-stat">
          <span>In Progress</span>
          <strong>{wl.inProgressCount}</strong>
        </div>
        <div className="tc-stat">
          <span>Review</span>
          <strong>{wl.pendingReviewCount}</strong>
        </div>
      </div>

      <div className="tc-card__progress">
        <div className="tc-card__progress-header">
          <span className="tc-card__progress-label">Assigned Feature Progress</span>
          <span className="tc-card__progress-pct">{wl.overallProgress}%</span>
        </div>
        <div
          className="tc-card__progress-bar"
          role="progressbar"
          aria-valuenow={wl.overallProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="tc-card__progress-fill" style={{ width: `${wl.overallProgress}%` }} />
        </div>
      </div>

      <div className="tc-card__actions">
        <button
          type="button"
          className="tc-btn tc-btn--view"
          onClick={() => onViewDetails(member)}
        >
          View Details
        </button>
        {onEdit && (
          <button
            type="button"
            className="tc-btn tc-btn--edit"
            onClick={() => onEdit(member)}
          >
            Edit
          </button>
        )}
        {onToggleStatus && (
          <button
            type="button"
            className={`tc-btn ${isActive ? 'tc-btn--deactivate' : 'tc-btn--activate'}`}
            onClick={() => onToggleStatus(member.id)}
          >
            {isActive ? 'Deactivate' : 'Activate'}
          </button>
        )}
      </div>
    </article>
  )
}
