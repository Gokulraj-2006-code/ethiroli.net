import './ProjectFilters.css'

const STATUS_OPTIONS = ['All', 'Awaiting Acceptance', 'Planning', 'In Progress', 'On Hold', 'Completed']
const PRIORITY_OPTIONS = ['All', 'Low', 'Medium', 'High', 'Critical']

export function ProjectFilters({
  search,
  statusFilter,
  priorityFilter,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onClearFilters,
}) {
  const hasActiveFilter =
    search.trim() !== '' || statusFilter !== 'All' || priorityFilter !== 'All'

  return (
    <div className="pf-bar" role="search" aria-label="Project filters">
      {/* Search */}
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
          placeholder="Search projects…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Search projects by name"
        />
      </div>

      {/* Status filter */}
      <label className="pf-label" htmlFor="pf-status">
        Status
        <select
          id="pf-status"
          className="pf-select"
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </label>

      {/* Priority filter */}
      <label className="pf-label" htmlFor="pf-priority">
        Priority
        <select
          id="pf-priority"
          className="pf-select"
          value={priorityFilter}
          onChange={(e) => onPriorityChange(e.target.value)}
        >
          {PRIORITY_OPTIONS.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </label>

      {/* Clear */}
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
