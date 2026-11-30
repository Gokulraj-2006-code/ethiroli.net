import { getInitials } from '../../services/teamService'
import './TeamTable.css'

export function TeamTable({
  members,
  workloads,
  onViewDetails,
  onEdit,
  onToggleStatus,
}) {
  if (members.length === 0) {
    return (
      <div className="pt-empty" role="status">
        <p>No team members match your filters.</p>
      </div>
    )
  }

  return (
    <div className="tt-wrap" role="region" aria-label="Team members table" tabIndex={0}>
      <table className="tt-table">
        <thead>
          <tr>
            <th scope="col">Team Member</th>
            <th scope="col">Designation</th>
            <th scope="col">Department</th>
            <th scope="col">Status</th>
            <th scope="col">Features</th>
            <th scope="col">Overall Progress</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {members.map((member) => {
            const wl = workloads.get(member.id) || {
              totalAssigned: 0,
              completedCount: 0,
              inProgressCount: 0,
              pendingReviewCount: 0,
              overallProgress: 0,
            }
            const isActive = member.status === 'Active'

            return (
              <tr key={member.id} className={!isActive ? 'tt-row--inactive' : ''}>
                <td>
                  <div className="tt-member-cell">
                    <div className="tt-avatar" aria-hidden="true">
                      {getInitials(member.name)}
                    </div>
                    <div className="tt-member-info">
                      <span className="tt-member-name">{member.name}</span>
                      <span className="tt-member-email">
                        {[member.employeeCode, member.branchName, member.email].filter((v) => v && v !== '—').join(' · ') || '—'}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="tt-designation">{member.designation}</td>
                <td>
                  <span className="tt-dept">{member.department}</span>
                </td>
                <td>
                  <span className={`tt-status ${isActive ? 'tt-status--active' : 'tt-status--inactive'}`}>
                    {member.status}
                  </span>
                </td>
                <td>
                  <div className="tt-counts">
                    <span className="tt-count-chip" title="Assigned features">
                      <strong>{wl.totalAssigned}</strong> Assigned
                    </span>
                    <span className="tt-count-sub">
                      {wl.completedCount} Done · {wl.inProgressCount} Active · {wl.pendingReviewCount} Review
                    </span>
                  </div>
                </td>
                <td className="tt-progress-cell">
                  <div className="tt-progress-wrap">
                    <div
                      className="tt-progress-bar"
                      role="progressbar"
                      aria-valuenow={wl.overallProgress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div className="tt-progress-fill" style={{ width: `${wl.overallProgress}%` }} />
                    </div>
                    <span className="tt-progress-pct">{wl.overallProgress}%</span>
                  </div>
                </td>
                <td>
                  <div className="tt-actions">
                    <button
                      type="button"
                      className="tt-btn tt-btn--view"
                      onClick={() => onViewDetails(member)}
                    >
                      View Details
                    </button>
                    {onEdit && (
                      <button
                        type="button"
                        className="tt-btn tt-btn--edit"
                        onClick={() => onEdit(member)}
                      >
                        Edit
                      </button>
                    )}
                    {onToggleStatus && (
                      <button
                        type="button"
                        className={`tt-btn ${isActive ? 'tt-btn--deactivate' : 'tt-btn--activate'}`}
                        onClick={() => onToggleStatus(member.id)}
                      >
                        {isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
