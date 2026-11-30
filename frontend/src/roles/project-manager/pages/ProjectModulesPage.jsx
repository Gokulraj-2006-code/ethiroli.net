import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useManagerPortal } from '../context/useManagerPortal'
import { ModuleCard } from '../components/modules/ModuleCard'
import { ModuleFormModal } from '../components/modules/ModuleFormModal'
import { ModuleDetailsModal } from '../components/modules/ModuleDetailsModal'
import '../styles/cmp-tokens.css'
import './ProjectModulesPage.css'

const PRIORITY_CLASS = {
  Low: 'pmp-badge--low',
  Medium: 'pmp-badge--medium',
  High: 'pmp-badge--high',
  Critical: 'pmp-badge--critical',
}

const STATUS_CLASS = {
  Planning: 'pmp-status--planning',
  'In Progress': 'pmp-status--progress',
  'On Hold': 'pmp-status--hold',
  Completed: 'pmp-status--done',
}

function fmtDate(dateStr) {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('-')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`
}

export function ProjectModulesPage() {
  const { projectId } = useParams()
  const location = useLocation()
  const { projects, modules, addModule, editModule } = useManagerPortal()

  const project =
    location.state?.project ??
    projects.find((p) => p.id === projectId) ??
    null

  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingModule, setEditingModule] = useState(null)
  const [viewingModule, setViewingModule] = useState(null)

  const projectModules = modules.filter((m) => m.projectId === projectId)
  const trimmedSearch = search.trim().toLowerCase()
  const filteredModules = projectModules.filter((m) => {
    if (!trimmedSearch) return true
    return (
      m.name.toLowerCase().includes(trimmedSearch) ||
      m.description.toLowerCase().includes(trimmedSearch)
    )
  })

  function handleOpenCreate() {
    setEditingModule(null)
    setFormOpen(true)
  }

  function handleOpenEdit(mod) {
    setEditingModule(mod)
    setFormOpen(true)
  }

  function handleCloseForm() {
    setFormOpen(false)
    setEditingModule(null)
  }

  function handleSaveModule(formData) {
    if (editingModule) {
      editModule(editingModule.id, formData)
    } else {
      addModule(projectId, formData)
    }
  }

  if (!project) {
    return (
      <div className="cmp-portal-scope">
        <div className="pmp-page">
          <div className="pmp-not-found" role="status">
            <h1>Project not found</h1>
            <p>The requested project could not be located in the current sample dataset.</p>
            <Link to="/app/manager/portal-projects" className="pmp-back-btn">
              Back to Projects
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="cmp-portal-scope">
      <div className="pmp-page">
        {/* Header */}
        <header className="pmp-header">
          <div className="pmp-header__text">
            <nav className="pmp-breadcrumb" aria-label="Breadcrumb">
              <Link to="/app/manager/dashboard" className="pmp-breadcrumb__link">Home</Link>
              <span className="pmp-breadcrumb__sep" aria-hidden="true">/</span>
              <Link to="/app/manager/portal-projects" className="pmp-breadcrumb__link">Projects</Link>
              <span className="pmp-breadcrumb__sep" aria-hidden="true">/</span>
              <span className="pmp-breadcrumb__current" aria-current="page">Modules</span>
            </nav>
            <h1 className="pmp-title">{project.name} — Modules</h1>
            <p className="pmp-subtitle">
              Organise, monitor, and manage functional modules for this project.
            </p>
          </div>

          <div className="pmp-header__actions">
            <Link to="/app/manager/portal-projects" className="pmp-back-link">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Back to Projects
            </Link>
            <button
              type="button"
              className="pmp-create-btn"
              onClick={handleOpenCreate}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Create Module
            </button>
          </div>
        </header>

        {/* Project summary banner */}
        <section className="pmp-project-card" aria-label="Selected project overview">
          <div className="pmp-project-card__top">
            <div className="pmp-project-card__info">
              <div className="pmp-project-card__badges">
                <span className={`pmp-status ${STATUS_CLASS[project.status] ?? ''}`}>
                  {project.status}
                </span>
                <span className={`pmp-badge ${PRIORITY_CLASS[project.priority] ?? ''}`}>
                  {project.priority} Priority
                </span>
              </div>
              <h2 className="pmp-project-card__name">{project.name}</h2>
              {project.description && (
                <p className="pmp-project-card__desc">{project.description}</p>
              )}
            </div>
          </div>

          <dl className="pmp-project-card__meta">
            <div className="pmp-meta-item">
              <dt>Project Manager</dt>
              <dd>{project.manager || 'Unassigned'}</dd>
            </div>
            <div className="pmp-meta-item">
              <dt>Start Date</dt>
              <dd>{fmtDate(project.startDate)}</dd>
            </div>
            <div className="pmp-meta-item">
              <dt>Due Date</dt>
              <dd>{fmtDate(project.dueDate)}</dd>
            </div>
            <div className="pmp-meta-item">
              <dt>Overall Progress</dt>
              <dd>{project.progress}%</dd>
            </div>
            <div className="pmp-meta-item">
              <dt>Modules</dt>
              <dd>{projectModules.length}</dd>
            </div>
          </dl>
        </section>

        {/* Search bar */}
        <div className="pmp-search-bar" role="search" aria-label="Search modules">
          <div className="pmp-search-wrap">
            <span className="pmp-search-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="search"
              className="pmp-search-input"
              placeholder="Search modules by name or description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search modules"
            />
          </div>

          {search.trim() !== '' && (
            <button
              type="button"
              className="pmp-clear-btn"
              onClick={() => setSearch('')}
            >
              Clear search
            </button>
          )}
        </div>

        {/* Count */}
        <p className="pmp-count" role="status" aria-live="polite">
          Showing <strong>{filteredModules.length}</strong> of <strong>{projectModules.length}</strong> modules
          <span className="pmp-sample-badge" aria-label="Sample data">Sample data</span>
        </p>

        {/* Modules Grid or Empty State */}
        {projectModules.length === 0 ? (
          <div className="pmp-empty" role="status">
            <div className="pmp-empty__icon" aria-hidden="true">
              <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
            </div>
            <h2 className="pmp-empty__title">No modules yet</h2>
            <p className="pmp-empty__text">
              This project does not have any modules yet. Create the first module to start organising tasks and tracking progress.
            </p>
            <button
              type="button"
              className="pmp-create-btn"
              onClick={handleOpenCreate}
            >
              Create First Module
            </button>
          </div>
        ) : filteredModules.length === 0 ? (
          <div className="pmp-empty" role="status">
            <h2 className="pmp-empty__title">No matching modules</h2>
            <p className="pmp-empty__text">
              No modules matched &ldquo;{search.trim()}&rdquo;. Try a different keyword or clear the search filter.
            </p>
            <button
              type="button"
              className="pmp-clear-btn"
              onClick={() => setSearch('')}
            >
              Clear search
            </button>
          </div>
        ) : (
          <ul className="pmp-grid" role="list">
            {filteredModules.map((mod) => (
              <li key={mod.id}>
                <ModuleCard
                  module={mod}
                  onView={setViewingModule}
                  onEdit={handleOpenEdit}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Create / Edit Modal */}
      {formOpen && (
        <ModuleFormModal
          initialModule={editingModule}
          onSave={handleSaveModule}
          onClose={handleCloseForm}
        />
      )}

      {/* View Details Modal */}
      <ModuleDetailsModal
        module={viewingModule}
        projectName={project.name}
        onEdit={handleOpenEdit}
        onClose={() => setViewingModule(null)}
      />
    </div>
  )
}

export default ProjectModulesPage
