import { STATUS_LABELS } from '../../services/featureService'
import './DeadlineMonitoring.css'

function fmtDate(dateStr) {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('-')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`
}

const DEADLINE_BADGE = {
  Completed: 'dm-badge--done',
  'On Track': 'dm-badge--ok',
  'On Hold': 'dm-badge--hold',
  Overdue: 'dm-badge--overdue',
}

export function DeadlineMonitoring({
  upcomingDeadlines,
  overdueFeatures,
  projectDeadlines,
}) {
  return (
    <section className="dm-section" aria-labelledby="dm-title">
      <div className="dm-section__head">
        <h2 id="dm-title" className="dm-section__title">E. Deadline Monitoring</h2>
      </div>

      <div className="dm-grid">
        {/* Upcoming Deadlines */}
        <article className="dm-card">
          <div className="dm-card__head">
            <h3 className="dm-card__title">Upcoming Feature Deadlines</h3>
            <span className="dm-count">{upcomingDeadlines.length}</span>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p className="dm-empty">No upcoming feature deadlines in this filter.</p>
          ) : (
            <ul className="dm-list" role="list">
              {upcomingDeadlines.map((item) => (
                <li key={item.id} className="dm-item">
                  <div className="dm-item__top">
                    <span className="dm-item__name">{item.name}</span>
                    <span className="dm-badge dm-badge--ok">
                      {item.daysRemaining === 0 ? 'Due today' : `In ${item.daysRemaining}d`}
                    </span>
                  </div>
                  <div className="dm-item__meta">
                    <span>{item.projectName} · {item.owner}</span>
                    <span>{fmtDate(item.dueDate)} · {STATUS_LABELS[item.status] ?? item.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>

        {/* Overdue Features */}
        <article className="dm-card">
          <div className="dm-card__head">
            <h3 className="dm-card__title">Overdue Features</h3>
            <span className="dm-count dm-count--warn">{overdueFeatures.length}</span>
          </div>
          {overdueFeatures.length === 0 ? (
            <p className="dm-empty">No overdue features in this filter.</p>
          ) : (
            <ul className="dm-list" role="list">
              {overdueFeatures.map((item) => (
                <li key={item.id} className="dm-item dm-item--overdue">
                  <div className="dm-item__top">
                    <span className="dm-item__name">{item.name}</span>
                    <span className="dm-badge dm-badge--overdue">
                      {item.daysOverdue}d overdue
                    </span>
                  </div>
                  <div className="dm-item__meta">
                    <span>{item.projectName} · {item.owner}</span>
                    <span>Due {fmtDate(item.dueDate)} · {STATUS_LABELS[item.status] ?? item.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>

      {/* Project Deadline Status */}
      <article className="dm-card">
        <h3 className="dm-card__title">Project Deadline Status</h3>
        {projectDeadlines.length === 0 ? (
          <p className="dm-empty">No projects match the selected filters.</p>
        ) : (
          <div className="dm-table-wrap" role="region" aria-label="Project deadline status" tabIndex={0}>
            <table className="dm-table">
              <thead>
                <tr>
                  <th scope="col">Project</th>
                  <th scope="col">Manager</th>
                  <th scope="col">Due Date</th>
                  <th scope="col">Progress</th>
                  <th scope="col">Deadline Status</th>
                </tr>
              </thead>
              <tbody>
                {projectDeadlines.map((p) => (
                  <tr key={p.id}>
                    <td className="dm-proj-name">{p.name}</td>
                    <td>{p.manager}</td>
                    <td>{fmtDate(p.dueDate)}</td>
                    <td>{p.progress}%</td>
                    <td>
                      <span className={`dm-badge ${DEADLINE_BADGE[p.deadlineState] ?? ''}`}>
                        {p.deadlineState}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  )
}
