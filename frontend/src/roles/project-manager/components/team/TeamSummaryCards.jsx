import './TeamSummaryCards.css'

export function TeamSummaryCards({ members, totalAssignedFeatures }) {
  const totalCount = members.length
  const activeCount = members.filter((m) => m.status === 'Active').length
  const inactiveCount = members.filter((m) => m.status === 'Inactive').length

  const cards = [
    {
      id: 'tsc-total',
      label: 'Total Members',
      value: totalCount,
      support: 'Registered team roster',
      colorClass: 'tsc-card--blue',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9" cy="7" r="4" />
          <path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          <path d="M21 21v-2a4 4 0 0 0-3-3.87" />
        </svg>
      ),
    },
    {
      id: 'tsc-active',
      label: 'Active Members',
      value: activeCount,
      support: 'Available for feature ownership',
      colorClass: 'tsc-card--green',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 12l3 3 5-5" />
        </svg>
      ),
    },
    {
      id: 'tsc-inactive',
      label: 'Inactive Members',
      value: inactiveCount,
      support: 'Currently deactivated',
      colorClass: 'tsc-card--amber',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="9" y1="9" x2="15" y2="15" />
          <line x1="15" y1="9" x2="9" y2="15" />
        </svg>
      ),
    },
    {
      id: 'tsc-features',
      label: 'Assigned Tasks',
      value: totalAssignedFeatures,
      support: 'Across all assigned work',
      colorClass: 'tsc-card--navy',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ),
    },
  ]

  return (
    <section className="tsc-section" aria-labelledby="tsc-title">
      <h2 id="tsc-title" className="sr-only">Team summary</h2>
      <ul className="tsc-grid" role="list">
        {cards.map((card) => (
          <li
            key={card.id}
            className={`tsc-card ${card.colorClass}`}
            aria-label={`${card.label}: ${card.value}`}
          >
            <div className="tsc-card__icon-wrap" aria-hidden="true">
              {card.icon}
            </div>
            <div className="tsc-card__body">
              <span className="tsc-card__value">{card.value}</span>
              <span className="tsc-card__label">{card.label}</span>
            </div>
            <span className="tsc-card__support">{card.support}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
