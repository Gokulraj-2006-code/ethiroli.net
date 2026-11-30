import { DEPARTMENTS } from '../../services/teamService'
import '../projects/ProjectFilters.css'

const STATUS_OPTIONS = ['All', 'Active', 'Inactive']

export function TeamFilters({
  search,
  departmentFilter,
  statusFilter,
  onSearchChange,
  onDepartmentChange,
  onStatusChange,
  onClearFilters,
}) {
  const hasActiveFilter =
    search.trim() !== '' || departmentFilter !== 'All' || statusFilter !== 'All'

  return (
    <div className="pf-bar" role="search" aria-label="Team member filters">
      <div className="pf-search-wrap">
        <span className="pf-search-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </span>
        <input
          type="search"
          className="pf-search"
          placeholder="Search by name, employee ID or designation…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Search team members"
        />
      </div>

      <label className="pf-label" htmlFor="tf-department">
        Department
        <select
          id="tf-department"
          className="pf-select"
          value={departmentFilter}
          onChange={(e) => onDepartmentChange(e.target.value)}
        >
          <option value="All">All</option>
          {DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>{dept}</option>
          ))}
        </select>
      </label>

      <label className="pf-label" htmlFor="tf-status">
        Status
        <select
          id="tf-status"
          className="pf-select"
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      </label>

      {hasActiveFilter && (
        <button
          type="button"
          className="pf-clear"
          onClick={onClearFilters}
          aria-label="Clear all filters"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
          Clear filters
        </button>
      )}
    </div>
  )
}
