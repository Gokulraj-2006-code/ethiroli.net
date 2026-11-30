import { getModuleProgress } from '../../services/moduleService'
import './ModuleCard.css'

export function ModuleCard({ module, onView, onEdit }) {
  const progress = getModuleProgress(module)

  return (
    <article className="mc-card" aria-label={`Module: ${module.name}`}>
      <div className="mc-card__head">
        <div className="mc-card__icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" y1="22.08" x2="12" y2="12" />
          </svg>
        </div>
        <span className="mc-card__pct-badge">{progress}%</span>
      </div>

      <div className="mc-card__body">
        <h3 className="mc-card__name">{module.name}</h3>
        <p className="mc-card__desc">
          {module.description || 'No description provided for this module.'}
        </p>
      </div>

      <dl className="mc-card__stats">
        <div className="mc-card__stat">
          <dt>Total Tasks</dt>
          <dd>{module.totalTasks}</dd>
        </div>
        <div className="mc-card__stat">
          <dt>Completed</dt>
          <dd>{module.completedTasks}</dd>
        </div>
      </dl>

      <div className="mc-card__progress">
        <div className="mc-card__progress-header">
          <span className="mc-card__progress-label">Progress</span>
          <span className="mc-card__progress-text">
            {module.completedTasks}/{module.totalTasks} tasks
          </span>
        </div>
        <div
          className="mc-card__progress-bar"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="mc-card__progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="mc-card__actions">
        <button
          type="button"
          className="mc-card__btn mc-card__btn--view"
          onClick={() => onView(module)}
        >
          View
        </button>
        <button
          type="button"
          className="mc-card__btn mc-card__btn--edit"
          onClick={() => onEdit(module)}
        >
          Edit
        </button>
      </div>
    </article>
  )
}
