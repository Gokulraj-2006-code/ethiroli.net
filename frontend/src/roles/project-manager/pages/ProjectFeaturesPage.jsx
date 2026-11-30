import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useManagerPortal } from '../context/useManagerPortal'
import { FeatureCard } from '../components/features/FeatureCard'
import { AssignTaskModal } from '../components/tasks/AssignTaskModal'
import { TaskReviewModal } from '../components/tasks/TaskReviewModal'
import { FEATURE_STATUS } from '../services/featureService'
import '../styles/cmp-tokens.css'
import './ProjectFeaturesPage.css'

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All' },
  { value: FEATURE_STATUS.PLANNING, label: 'Planning' },
  { value: FEATURE_STATUS.IN_PROGRESS, label: 'In Progress' },
  { value: FEATURE_STATUS.SUBMITTED_FOR_REVIEW, label: 'Submitted for Review' },
  { value: FEATURE_STATUS.COMPLETED, label: 'Completed' },
  { value: FEATURE_STATUS.REJECTED, label: 'Rejected' },
]

const PRIORITY_CLASS = {
  Low: 'pfp-badge--low',
  Medium: 'pfp-badge--medium',
  High: 'pfp-badge--high',
  Critical: 'pfp-badge--critical',
}

const STATUS_CLASS = {
  Planning: 'pfp-status--planning',
  'In Progress': 'pfp-status--progress',
  'On Hold': 'pfp-status--hold',
  Completed: 'pfp-status--done',
}

function fmtDate(dateStr) {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('-')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`
}

export function ProjectFeaturesPage() {
  const { projectId } = useParams()
  const location = useLocation()
  const { projects, features } = useManagerPortal()

  const project =
    location.state?.project ??
    projects.find((p) => p.id === projectId) ??
    null

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [showCreate, setShowCreate] = useState(false)
  const [selectedFeatureId, setSelectedFeatureId] = useState(null)

  const projectFeatures = features.filter((f) => f.projectId === projectId)
  const awaitingReviewCount = projectFeatures.filter(
    (f) => f.status === FEATURE_STATUS.SUBMITTED_FOR_REVIEW
  ).length

  const trimmedSearch = search.trim().toLowerCase()
  const hasActiveFilter = trimmedSearch !== '' || statusFilter !== 'ALL'

  const filteredFeatures = projectFeatures.filter((f) => {
    const matchSearch =
      trimmedSearch === '' ||
      f.name.toLowerCase().includes(trimmedSearch) ||
      f.description.toLowerCase().includes(trimmedSearch) ||
      f.owner.toLowerCase().includes(trimmedSearch)
    const matchStatus = statusFilter === 'ALL' || f.status === statusFilter
    return matchSearch && matchStatus
  })

  function handleClearFilters() {
    setSearch('')
    setStatusFilter('ALL')
  }

  if (!project) {
    return (
      <div className="cmp-portal-scope">
        <div className="pfp-page">
          <div className="pfp-not-found" role="status">
            <h1>Project not found</h1>
            <p>The requested project could not be located in the current sample dataset.</p>
            <Link to="/app/manager/portal-projects" className="pfp-back-btn">
              Back to Projects
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="cmp-portal-scope">
      <div className="pfp-page">
        {/* Header */}
        <header className="pfp-header">
          <div className="pfp-header__text">
            <nav className="pfp-breadcrumb" aria-label="Breadcrumb">
              <Link to="/app/manager/dashboard" className="pfp-breadcrumb__link">Home</Link>
              <span className="pfp-breadcrumb__sep" aria-hidden="true">/</span>
              <Link to="/app/manager/portal-projects" className="pfp-breadcrumb__link">Projects</Link>
              <span className="pfp-breadcrumb__sep" aria-hidden="true">/</span>
              <span className="pfp-breadcrumb__current" aria-current="page">Features</span>
            </nav>
            <h1 className="pfp-title">{project.name} — Features</h1>
            <p className="pfp-subtitle">
              Monitor feature progress, owner work updates, and manager review submissions.
            </p>
          </div>

          <div className="pfp-header__actions">
            <Link to="/app/manager/portal-projects" className="pfp-back-link">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Back to Projects
            </Link>
            <button
              type="button"
              className="pfp-create-btn"
              onClick={() => setShowCreate(true)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Create Feature
            </button>
          </div>
        </header>

        {/* Project summary banner */}
        <section className="pfp-project-card" aria-label="Selected project overview">
          <div className="pfp-project-card__info">
            <div className="pfp-project-card__badges">
              <span className={`pfp-status ${STATUS_CLASS[project.status] ?? ''}`}>
                {project.status}
              </span>
              <span className={`pfp-badge ${PRIORITY_CLASS[project.priority] ?? ''}`}>
                {project.priority} Priority
              </span>
            </div>
            <h2 className="pfp-project-card__name">{project.name}</h2>
            {project.description && (
              <p className="pfp-project-card__desc">{project.description}</p>
            )}
          </div>

          <dl className="pfp-project-card__meta">
            <div className="pfp-meta-item">
              <dt>Project Manager</dt>
              <dd>{project.manager || 'Unassigned'}</dd>
            </div>
            <div className="pfp-meta-item">
              <dt>Start Date</dt>
              <dd>{fmtDate(project.startDate)}</dd>
            </div>
            <div className="pfp-meta-item">
              <dt>Due Date</dt>
              <dd>{fmtDate(project.dueDate)}</dd>
            </div>
            <div className="pfp-meta-item">
              <dt>Overall Progress</dt>
              <dd>{project.progress}%</dd>
            </div>
            <div className="pfp-meta-item">
              <dt>Features</dt>
              <dd>{projectFeatures.length}</dd>
            </div>
          </dl>
        </section>

        {/* Search & Status Filters */}
        <div className="pfp-filters" role="search" aria-label="Feature filters">
          <div className="pfp-search-wrap">
            <span className="pfp-search-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="search"
              className="pfp-search-input"
              placeholder="Search features by name or owner…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search features"
            />
          </div>

          <label className="pfp-filter-label" htmlFor="pfp-status-filter">
            Status
            <select
              id="pfp-status-filter"
              className="pfp-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </label>

          {hasActiveFilter && (
            <button
              type="button"
              className="pfp-clear-btn"
              onClick={handleClearFilters}
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Count + Review Indicator */}
        <div className="pfp-count-row">
          <p className="pfp-count" role="status" aria-live="polite">
            Showing <strong>{filteredFeatures.length}</strong> of <strong>{projectFeatures.length}</strong> features
            <span className="pfp-sample-badge" aria-label="Sample data">Sample data</span>
          </p>

          {awaitingReviewCount > 0 && (
            <button
              type="button"
              className="pfp-review-alert"
              onClick={() => setStatusFilter(FEATURE_STATUS.SUBMITTED_FOR_REVIEW)}
            >
              <span className="pfp-review-alert__dot" aria-hidden="true" />
              {awaitingReviewCount} awaiting manager review
            </button>
          )}
        </div>

        {/* Features Grid or Empty State */}
        {projectFeatures.length === 0 ? (
          <div className="pfp-empty" role="status">
            <div className="pfp-empty__icon" aria-hidden="true">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </div>
            <h2 className="pfp-empty__title">No features yet</h2>
            <p className="pfp-empty__text">
              This project does not have any features yet. Create the first feature and assign a responsible team member as its owner.
            </p>
            <button
              type="button"
              className="pfp-create-btn"
              onClick={() => setShowCreate(true)}
            >
              Create First Feature
            </button>
          </div>
        ) : filteredFeatures.length === 0 ? (
          <div className="pfp-empty" role="status">
            <h2 className="pfp-empty__title">No matching features</h2>
            <p className="pfp-empty__text">
              No features match your current search or status filter.
            </p>
            <button
              type="button"
              className="pfp-clear-btn"
              onClick={handleClearFilters}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="pfp-grid" role="list">
            {filteredFeatures.map((feature) => (
              <li key={feature.id}>
                <FeatureCard
                  feature={feature}
                  onViewDetails={(f) => setSelectedFeatureId(f.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {showCreate && (
        <AssignTaskModal
          defaultProjectId={projectId}
          onClose={() => setShowCreate(false)}
        />
      )}

      {selectedFeatureId && (
        <TaskReviewModal
          taskId={selectedFeatureId}
          onClose={() => setSelectedFeatureId(null)}
        />
      )}
    </div>
  )
}

export default ProjectFeaturesPage
