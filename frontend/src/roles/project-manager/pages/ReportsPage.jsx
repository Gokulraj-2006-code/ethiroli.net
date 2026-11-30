import { useState } from 'react'
import { useManagerPortal } from '../context/useManagerPortal'
import { ReportCharts } from '../components/reports/ReportCharts'
import { DeadlineMonitoring } from '../components/reports/DeadlineMonitoring'
import { buildAnalyticsReport } from '../services/reportService'
import '../styles/cmp-tokens.css'
import './ReportsPage.css'

export function ReportsPage() {
  const { projects, features, members, loading, error, refreshPortalData } = useManagerPortal()
  const [projectFilter, setProjectFilter] = useState('ALL')
  const [memberFilter, setMemberFilter] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const hasActiveFilter =
    projectFilter !== 'ALL' ||
    memberFilter !== 'ALL' ||
    dateFrom !== '' ||
    dateTo !== ''

  const report = buildAnalyticsReport(
    projects,
    features,
    members,
    {
      projectId: projectFilter,
      memberName: memberFilter,
      dateFrom,
      dateTo,
    }
  )

  function handleClearFilters() {
    setProjectFilter('ALL')
    setMemberFilter('ALL')
    setDateFrom('')
    setDateTo('')
  }

  const {
    projectOverview,
    featureAnalytics,
    teamPerformance,
    weeklyProjectProgress,
    monthlyFeatureCompletion,
    teamComparison,
    upcomingDeadlines,
    overdueFeatures,
    projectDeadlines,
    reviewAnalytics,
  } = report

  return (
    <div className="cmp-portal-scope">
      <div className="rp-page">
        {/* Header */}
        <header className="rp-header">
          <div className="rp-header__text">
            <nav className="rp-breadcrumb" aria-label="Breadcrumb">
              <span>Home</span>
              <span className="rp-breadcrumb__sep" aria-hidden="true">/</span>
              <span className="rp-breadcrumb__current" aria-current="page">Reports</span>
            </nav>
            <h1 className="rp-title">Reports &amp; Analytics</h1>
            <p className="rp-subtitle">
              Track project health, feature delivery, team performance, deadlines, and manager review metrics.
            </p>
          </div>
          <span className="rp-sample-pill">Live data</span>
        </header>

        {error && (
          <div className="alert alert-danger d-flex justify-content-between align-items-center mb-3" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => refreshPortalData()}>
              Retry
            </button>
          </div>
        )}

        {loading && <div className="p-3 text-secondary" role="status">Loading analytics…</div>}

        {/* Filters */}
        <div className="rp-filters" role="search" aria-label="Report filters">
          <label className="rp-filter-field" htmlFor="rp-project">
            <span>Project</span>
            <select
              id="rp-project"
              className="rp-select"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>

          <label className="rp-filter-field" htmlFor="rp-member">
            <span>Team Member</span>
            <select
              id="rp-member"
              className="rp-select"
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
            >
              <option value="ALL">All Team Members</option>
              {members.map((m) => (
                <option key={m.id} value={m.name}>{m.name}</option>
              ))}
            </select>
          </label>

          <label className="rp-filter-field" htmlFor="rp-from">
            <span>From Date</span>
            <input
              id="rp-from"
              type="date"
              className="rp-input"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </label>

          <label className="rp-filter-field" htmlFor="rp-to">
            <span>To Date</span>
            <input
              id="rp-to"
              type="date"
              className="rp-input"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </label>

          {hasActiveFilter && (
            <button
              type="button"
              className="rp-clear-btn"
              onClick={handleClearFilters}
            >
              Clear filters
            </button>
          )}
        </div>

        {/* A. Project Overview */}
        <section className="rp-section" aria-labelledby="rp-sec-proj">
          <h2 id="rp-sec-proj" className="rp-section__title">A. Project Overview</h2>
          <div className="rp-kpi-grid rp-kpi-grid--5">
            <article className="rp-kpi rp-kpi--blue">
              <span className="rp-kpi__label">Total Projects</span>
              <strong className="rp-kpi__value">{projectOverview.total}</strong>
            </article>
            <article className="rp-kpi rp-kpi--navy">
              <span className="rp-kpi__label">Active Projects</span>
              <strong className="rp-kpi__value">{projectOverview.active}</strong>
            </article>
            <article className="rp-kpi rp-kpi--green">
              <span className="rp-kpi__label">Completed Projects</span>
              <strong className="rp-kpi__value">{projectOverview.completed}</strong>
            </article>
            <article className="rp-kpi rp-kpi--amber">
              <span className="rp-kpi__label">Projects On Hold</span>
              <strong className="rp-kpi__value">{projectOverview.onHold}</strong>
            </article>
            <article className="rp-kpi rp-kpi--red">
              <span className="rp-kpi__label">Overdue Projects</span>
              <strong className="rp-kpi__value">{projectOverview.overdue}</strong>
            </article>
          </div>
        </section>

        {/* B. Feature Analytics */}
        <section className="rp-section" aria-labelledby="rp-sec-feat">
          <h2 id="rp-sec-feat" className="rp-section__title">B. Feature Analytics</h2>
          <div className="rp-kpi-grid rp-kpi-grid--6">
            <article className="rp-kpi rp-kpi--blue">
              <span className="rp-kpi__label">Total Features</span>
              <strong className="rp-kpi__value">{featureAnalytics.total}</strong>
            </article>
            <article className="rp-kpi rp-kpi--green">
              <span className="rp-kpi__label">Completed</span>
              <strong className="rp-kpi__value">{featureAnalytics.completed}</strong>
            </article>
            <article className="rp-kpi rp-kpi--navy">
              <span className="rp-kpi__label">In Progress</span>
              <strong className="rp-kpi__value">{featureAnalytics.inProgress}</strong>
            </article>
            <article className="rp-kpi rp-kpi--amber">
              <span className="rp-kpi__label">Awaiting Review</span>
              <strong className="rp-kpi__value">{featureAnalytics.awaitingReview}</strong>
            </article>
            <article className="rp-kpi rp-kpi--red">
              <span className="rp-kpi__label">Rejected</span>
              <strong className="rp-kpi__value">{featureAnalytics.rejected}</strong>
            </article>
            <article className="rp-kpi rp-kpi--indigo">
              <span className="rp-kpi__label">Completion Rate</span>
              <strong className="rp-kpi__value">{featureAnalytics.completionRate}%</strong>
            </article>
          </div>
        </section>

        {/* C. Team Performance */}
        <section className="rp-section" aria-labelledby="rp-sec-team">
          <h2 id="rp-sec-team" className="rp-section__title">C. Team Performance</h2>
          <div className="rp-card">
            {teamPerformance.length === 0 ? (
              <p className="rp-empty">No team members match the selected filters.</p>
            ) : (
              <div className="rp-table-wrap" role="region" aria-label="Team performance table" tabIndex={0}>
                <table className="rp-table">
                  <thead>
                    <tr>
                      <th scope="col">Team Member</th>
                      <th scope="col">Assigned</th>
                      <th scope="col">Completed</th>
                      <th scope="col">In Progress</th>
                      <th scope="col">Pending Reviews</th>
                      <th scope="col">Individual Progress</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teamPerformance.map((member) => (
                      <tr key={member.id}>
                        <td className="rp-member-name">
                          {member.name}
                          <span className="rp-member-dept">{member.department}</span>
                        </td>
                        <td>{member.assigned}</td>
                        <td>{member.completed}</td>
                        <td>{member.inProgress}</td>
                        <td>{member.pendingReviews}</td>
                        <td className="rp-prog-cell">
                          <div className="rp-prog-wrap">
                            <div
                              className="rp-prog-bar"
                              role="progressbar"
                              aria-valuenow={member.progress}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            >
                              <div className="rp-prog-fill" style={{ width: `${member.progress}%` }} />
                            </div>
                            <span className="rp-prog-pct">{member.progress}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* D. Progress Charts */}
        <ReportCharts
          weeklyProjectProgress={weeklyProjectProgress}
          monthlyFeatureCompletion={monthlyFeatureCompletion}
          teamComparison={teamComparison}
        />

        {/* E. Deadline Monitoring */}
        <DeadlineMonitoring
          upcomingDeadlines={upcomingDeadlines}
          overdueFeatures={overdueFeatures}
          projectDeadlines={projectDeadlines}
        />

        {/* F. Review Analytics */}
        <section className="rp-section" aria-labelledby="rp-sec-rev">
          <h2 id="rp-sec-rev" className="rp-section__title">F. Review Analytics</h2>
          <div className="rp-kpi-grid rp-kpi-grid--4">
            <article className="rp-kpi rp-kpi--green">
              <span className="rp-kpi__label">Approved Submissions</span>
              <strong className="rp-kpi__value">{reviewAnalytics.approvedSubmissions}</strong>
            </article>
            <article className="rp-kpi rp-kpi--red">
              <span className="rp-kpi__label">Rejected Submissions</span>
              <strong className="rp-kpi__value">{reviewAnalytics.rejectedSubmissions}</strong>
            </article>
            <article className="rp-kpi rp-kpi--amber">
              <span className="rp-kpi__label">Pending Manager Reviews</span>
              <strong className="rp-kpi__value">{reviewAnalytics.pendingManagerReviews}</strong>
            </article>
            <article className="rp-kpi rp-kpi--blue">
              <span className="rp-kpi__label">Approval Rate</span>
              <strong className="rp-kpi__value">{reviewAnalytics.approvalRate}%</strong>
            </article>
          </div>
        </section>
      </div>
    </div>
  )
}

export default ReportsPage
