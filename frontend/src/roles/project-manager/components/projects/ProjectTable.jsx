import { useNavigate } from 'react-router-dom'
import './ProjectTable.css'

const PRIORITY_CLASS = {
  Low: 'pt-badge--low',
  Medium: 'pt-badge--medium',
  High: 'pt-badge--high',
  Critical: 'pt-badge--critical',
}

const STATUS_CLASS = {
  Planning: 'pt-status--planning',
  'In Progress': 'pt-status--progress',
  'On Hold': 'pt-status--hold',
  Completed: 'pt-status--done',
}

function fmt(dateStr) {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('-')
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`
}

export function ProjectTable({ projects, onViewDetails }) {
  const navigate = useNavigate()

  if (projects.length === 0) {
    return (
      <div className="pt-empty" role="status">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 7h20M5 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2M6 7v13h12V7" />
        </svg>
        <p>No projects match your filters.</p>
      </div>
    )
  }

  return (
    <div className="pt-wrap" role="region" aria-label="Projects table" tabIndex={0}>
      <table className="pt-table">
        <thead>
          <tr>
            <th scope="col">Project</th>
            <th scope="col">Manager</th>
            <th scope="col">Start Date</th>
            <th scope="col">Due Date</th>
            <th scope="col">Priority</th>
            <th scope="col">Status</th>
            <th scope="col">Progress</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((p) => (
            <tr key={p.id}>
              <td className="pt-name-cell">
                <span className="pt-proj-name">{p.name}</span>
                {p.description && (
                  <span className="pt-proj-desc">{p.description}</span>
                )}
              </td>
              <td className="pt-manager">{p.manager || 'Unassigned'}</td>
              <td className="pt-date">{fmt(p.startDate)}</td>
              <td className="pt-date">{fmt(p.dueDate)}</td>
              <td>
                <span className={`pt-badge ${PRIORITY_CLASS[p.priority] ?? ''}`}>
                  {p.priority}
                </span>
              </td>
              <td>
                <span className={`pt-status ${STATUS_CLASS[p.status] ?? ''}`}>
                  {p.status}
                </span>
              </td>
              <td className="pt-progress-cell">
                <div className="pt-progress-wrap">
                  <div
                    className="pt-progress-bar"
                    role="progressbar"
                    aria-valuenow={p.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="pt-progress-fill" style={{ width: `${p.progress}%` }} />
                  </div>
                  <span className="pt-progress-pct">{p.progress}%</span>
                </div>
              </td>
              <td>
                <div className="pt-actions">
                  <button
                    type="button"
                    className="pt-view-btn"
                    onClick={() => onViewDetails(p)}
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    className="pt-modules-btn"
                    onClick={() => navigate(`/app/manager/portal-projects/${p.id}/modules`, { state: { project: p } })}
                  >
                    Modules
                  </button>
                  <button
                    type="button"
                    className="pt-modules-btn"
                    onClick={() => navigate(`/app/manager/portal-projects/${p.id}/features`, { state: { project: p } })}
                  >
                    Features
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
