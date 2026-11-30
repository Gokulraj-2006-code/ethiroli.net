import {
  FEATURE_STATUS,
  REVIEW_STATUS_LABELS,
  STATUS_LABELS,
} from '../../services/featureService'
import './FeatureCard.css'

const PRIORITY_CLASS = {
  Low: 'fc-badge--low',
  Medium: 'fc-badge--medium',
  High: 'fc-badge--high',
  Critical: 'fc-badge--critical',
}

const STATUS_CLASS = {
  PLANNING: 'fc-status--planning',
  IN_PROGRESS: 'fc-status--progress',
  SUBMITTED_FOR_REVIEW: 'fc-status--review',
  COMPLETED: 'fc-status--done',
  REJECTED: 'fc-status--rejected',
}

const REVIEW_CLASS = {
  NOT_SUBMITTED: 'fc-review--none',
  SUBMITTED_FOR_REVIEW: 'fc-review--pending',
  APPROVED: 'fc-review--approved',
  REJECTED: 'fc-review--rejected',
}

function fmtDate(dateStr) {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('-')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`
}

export function FeatureCard({ feature, onViewDetails }) {
  const awaitingReview = feature.status === FEATURE_STATUS.SUBMITTED_FOR_REVIEW
  const statusLabel = STATUS_LABELS[feature.status] ?? feature.status
  const reviewLabel = REVIEW_STATUS_LABELS[feature.reviewStatus] ?? feature.reviewStatus

  return (
    <article
      className={`fc-card ${awaitingReview ? 'fc-card--awaiting' : ''}`}
      aria-label={`Feature: ${feature.name}`}
    >
      {awaitingReview && (
        <div className="fc-awaiting-banner" role="status">
          <span className="fc-awaiting-dot" aria-hidden="true" />
          Awaiting Manager Review
        </div>
      )}

      <div className="fc-card__head">
        <div className="fc-card__badges">
          <span className={`fc-status ${STATUS_CLASS[feature.status] ?? ''}`}>
            {statusLabel}
          </span>
          <span className={`fc-badge ${PRIORITY_CLASS[feature.priority] ?? ''}`}>
            {feature.priority}
          </span>
        </div>
        <h3 className="fc-card__name">{feature.name}</h3>
        <p className="fc-card__desc">
          {feature.description || 'No description provided for this feature.'}
        </p>
      </div>

      <dl className="fc-card__meta">
        <div className="fc-card__meta-item">
          <dt>Feature Owner</dt>
          <dd className="fc-card__owner">{feature.owner}</dd>
        </div>
        <div className="fc-card__meta-item">
          <dt>Review Status</dt>
          <dd>
            <span className={`fc-review ${REVIEW_CLASS[feature.reviewStatus] ?? ''}`}>
              {reviewLabel}
            </span>
          </dd>
        </div>
        <div className="fc-card__meta-item">
          <dt>Deadline</dt>
          <dd>{fmtDate(feature.dueDate)}</dd>
        </div>
        <div className="fc-card__meta-item">
          <dt>Last Updated</dt>
          <dd>{fmtDate(feature.lastUpdated)}</dd>
        </div>
      </dl>

      <div className="fc-card__progress">
        <div className="fc-card__progress-header">
          <span className="fc-card__progress-label">Progress</span>
          <span className="fc-card__progress-pct">{feature.progress}%</span>
        </div>
        <div
          className="fc-card__progress-bar"
          role="progressbar"
          aria-valuenow={feature.progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="fc-card__progress-fill" style={{ width: `${feature.progress}%` }} />
        </div>
      </div>

      <div className="fc-card__footer">
        <button
          type="button"
          className={`fc-card__btn ${awaitingReview ? 'fc-card__btn--review' : ''}`}
          onClick={() => onViewDetails(feature)}
        >
          {awaitingReview ? 'Review & View Details' : 'View Details'}
        </button>
      </div>
    </article>
  )
}
