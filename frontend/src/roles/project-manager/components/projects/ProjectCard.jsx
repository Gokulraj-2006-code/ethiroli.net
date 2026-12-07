import { useNavigate } from 'react-router-dom'
import './ProjectCard.css'

const PRIORITY_CLASS = {
  Low: 'pc-badge--low',
  Medium: 'pc-badge--medium',
  High: 'pc-badge--high',
  Critical: 'pc-badge--critical',
}

const STATUS_CLASS = {
  'Awaiting Acceptance': 'pc-status--hold',
  Planning: 'pc-status--planning',
  'In Progress': 'pc-status--progress',
  'On Hold': 'pc-status--hold',
  Completed: 'pc-status--done',
}

function fmt(dateStr) {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('-')
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`
}

export function ProjectCard({ project, onViewDetails }) {
  const navigate = useNavigate()

  return (
    <article className="pc-card" aria-label={`Project: ${project.name}`}>
      {/* Header */}
      <div className="pc-card__head">
        <div className="pc-card__title-row">
          <h3 className="pc-card__name">{project.name}</h3>
          <span className={`pc-badge ${PRIORITY_CLASS[project.priority] ?? ''}`}>
            {project.priority}
          </span>
        </div>
        <p className="pc-card__desc">{project.description || '—'}</p>
      </div>

      {/* Meta */}
      <dl className="pc-card__meta">
        <div className="pc-card__meta-row">
          <dt>Manager</dt>
          <dd>{project.manager || 'Unassigned'}</dd>
        </div>
        <div className="pc-card__meta-row">
          <dt>Start</dt>
          <dd>{fmt(project.startDate)}</dd>
        </div>
        <div className="pc-card__meta-row">
          <dt>Due</dt>
          <dd>{fmt(project.dueDate)}</dd>
        </div>
        <div className="pc-card__meta-row">
          <dt>Modules</dt>
          <dd>{project.moduleCount ?? 0}</dd>
        </div>
        <div className="pc-card__meta-row">
          <dt>Assigned Staff</dt>
          <dd>{project.assignedEmployeeCount ?? 0}</dd>
        </div>
        <div className="pc-card__meta-row">
          <dt>Status</dt>
          <dd>
            <span className={`pc-status ${STATUS_CLASS[project.status] ?? ''}`}>
              {project.status}
            </span>
          </dd>
        </div>
      </dl>

      {/* Progress */}
      <div className="pc-card__progress">
        <div className="pc-card__progress-header">
          <span className="pc-card__progress-label">Progress</span>
          <span className="pc-card__progress-pct">{project.progress}%</span>
        </div>
        <div className="pc-card__progress-bar" role="progressbar" aria-valuenow={project.progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="pc-card__progress-fill" style={{ width: `${project.progress}%` }} />
        </div>
      </div>

      {/* Actions */}
      <div className="pc-card__actions">
        <button
          type="button"
          className="pc-card__btn pc-card__btn--modules"
          onClick={() => navigate(`/app/manager/projects/${project.id}`, { state: { project } })}
        >
          Open Project
        </button>
        <button
          type="button"
          className="pc-card__btn"
          onClick={() => onViewDetails(project)}
        >
          View Details
        </button>
      </div>
    </article>
  )
}
