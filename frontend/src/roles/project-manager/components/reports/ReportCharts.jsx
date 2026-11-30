import './ReportCharts.css'

export function ReportCharts({
  weeklyProjectProgress,
  monthlyFeatureCompletion,
  teamComparison,
}) {
  const maxMonthlyTotal = Math.max(
    1,
    ...monthlyFeatureCompletion.map((m) => m.total)
  )

  return (
    <section className="rc-section" aria-labelledby="rc-title">
      <div className="rc-section__head">
        <h2 id="rc-title" className="rc-section__title">D. Progress Charts</h2>
        <span className="rc-badge">Computed from sample data</span>
      </div>

      <div className="rc-grid">
        {/* 1. Weekly Project Progress */}
        <article className="rc-card" aria-label="Weekly project progress chart">
          <h3 className="rc-card__title">Weekly Project Progress</h3>
          <p className="rc-card__sub">Average completion trajectory across filtered projects</p>
          <div className="rc-bars-vertical">
            {weeklyProjectProgress.map((item) => (
              <div key={item.label} className="rc-vbar-col">
                <span className="rc-vbar-val">{item.value}%</span>
                <div className="rc-vbar-track">
                  <div
                    className="rc-vbar-fill"
                    style={{ height: `${Math.max(4, item.value)}%` }}
                  />
                </div>
                <span className="rc-vbar-label">{item.label}</span>
              </div>
            ))}
          </div>
        </article>

        {/* 2. Monthly Feature Completion */}
        <article className="rc-card" aria-label="Monthly feature completion chart">
          <h3 className="rc-card__title">Monthly Feature Completion</h3>
          <p className="rc-card__sub">Completed vs. total scheduled features by due month</p>
          {monthlyFeatureCompletion.length === 0 ? (
            <p className="rc-empty">No features match the selected filters.</p>
          ) : (
            <div className="rc-bars-vertical">
              {monthlyFeatureCompletion.map((m) => {
                const totalPct = Math.round((m.total / maxMonthlyTotal) * 100)
                const donePct = Math.round((m.completed / maxMonthlyTotal) * 100)
                return (
                  <div key={m.key} className="rc-vbar-col">
                    <span className="rc-vbar-val">
                      {m.completed}/{m.total}
                    </span>
                    <div className="rc-vbar-pair">
                      <div className="rc-vbar-track rc-vbar-track--thin" title={`Total: ${m.total}`}>
                        <div
                          className="rc-vbar-fill rc-vbar-fill--slate"
                          style={{ height: `${Math.max(8, totalPct)}%` }}
                        />
                      </div>
                      <div className="rc-vbar-track rc-vbar-track--thin" title={`Completed: ${m.completed}`}>
                        <div
                          className="rc-vbar-fill rc-vbar-fill--green"
                          style={{ height: `${m.completed > 0 ? Math.max(8, donePct) : 0}%` }}
                        />
                      </div>
                    </div>
                    <span className="rc-vbar-label">{m.label}</span>
                  </div>
                )
              })}
            </div>
          )}
          <div className="rc-legend">
            <span><i className="rc-dot rc-dot--slate" /> Total</span>
            <span><i className="rc-dot rc-dot--green" /> Completed</span>
          </div>
        </article>

        {/* 3. Team Performance Comparison */}
        <article className="rc-card rc-card--wide" aria-label="Team performance comparison chart">
          <h3 className="rc-card__title">Team Performance Comparison</h3>
          <p className="rc-card__sub">Average assigned feature progress per team member</p>
          {teamComparison.length === 0 ? (
            <p className="rc-empty">No team feature assignments match the selected filters.</p>
          ) : (
            <ul className="rc-hbars" role="list">
              {teamComparison.map((member) => (
                <li key={member.id} className="rc-hbar-row">
                  <div className="rc-hbar-info">
                    <span className="rc-hbar-name">{member.name}</span>
                    <span className="rc-hbar-meta">
                      {member.completed}/{member.assigned} completed
                    </span>
                  </div>
                  <div
                    className="rc-hbar-track"
                    role="progressbar"
                    aria-valuenow={member.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="rc-hbar-fill"
                      style={{ width: `${member.progress}%` }}
                    />
                  </div>
                  <span className="rc-hbar-pct">{member.progress}%</span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
    </section>
  )
}
