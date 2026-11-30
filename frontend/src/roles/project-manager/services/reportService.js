import { FEATURE_STATUS, REVIEW_STATUS } from './featureService'

// Reference date for deterministic demo overdue/upcoming calculations
export const REPORT_REFERENCE_DATE = '2026-11-28'

function inDateRange(dateStr, dateFrom, dateTo) {
  if (!dateFrom && !dateTo) return true
  if (!dateStr) return false
  if (dateFrom && dateStr < dateFrom) return false
  if (dateTo && dateStr > dateTo) return false
  return true
}

function diffDays(fromIso, toIso) {
  const a = new Date(`${fromIso}T00:00:00Z`).getTime()
  const b = new Date(`${toIso}T00:00:00Z`).getTime()
  return Math.round((b - a) / (1000 * 60 * 60 * 24))
}

function monthLabel(dateStr) {
  if (!dateStr) return 'Unscheduled'
  const [y, m] = dateStr.split('-')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const idx = parseInt(m, 10) - 1
  return `${months[idx] || m} ${y}`
}

/**
 * Computes all Reports & Analytics sections from existing sample projects,
 * features, and team members according to the active filters.
 */
export function buildAnalyticsReport(
  projects,
  features,
  members,
  { projectId = 'ALL', memberName = 'ALL', dateFrom = '', dateTo = '' } = {}
) {
  const projectMap = new Map(projects.map((p) => [p.id, p]))

  // 1. Filter features
  const filteredFeatures = features.filter((f) => {
    const matchProject = projectId === 'ALL' || f.projectId === projectId
    const matchMember = memberName === 'ALL' || f.owner === memberName
    const refDate = f.dueDate || f.lastUpdated || f.startDate
    const matchDate = inDateRange(refDate, dateFrom, dateTo)
    return matchProject && matchMember && matchDate
  })

  // 2. Filter projects
  const memberProjectIds =
    memberName === 'ALL'
      ? null
      : new Set(
          features
            .filter((f) => f.owner === memberName)
            .map((f) => f.projectId)
        )

  const filteredProjects = projects.filter((p) => {
    const matchProject = projectId === 'ALL' || p.id === projectId
    const matchMember = !memberProjectIds || memberProjectIds.has(p.id)
    const matchDate = inDateRange(p.dueDate || p.startDate, dateFrom, dateTo)
    return matchProject && matchMember && matchDate
  })

  // A. Project Overview
  const projectOverview = {
    total: filteredProjects.length,
    active: filteredProjects.filter(
      (p) => p.status === 'In Progress' || p.status === 'Planning'
    ).length,
    completed: filteredProjects.filter((p) => p.status === 'Completed').length,
    onHold: filteredProjects.filter((p) => p.status === 'On Hold').length,
    overdue: filteredProjects.filter(
      (p) =>
        p.status !== 'Completed' &&
        Boolean(p.dueDate) &&
        p.dueDate < REPORT_REFERENCE_DATE
    ).length,
  }

  // B. Feature Analytics
  const totalFeatures = filteredFeatures.length
  const completedFeatures = filteredFeatures.filter(
    (f) => f.status === FEATURE_STATUS.COMPLETED
  ).length
  const inProgressFeatures = filteredFeatures.filter(
    (f) => f.status === FEATURE_STATUS.IN_PROGRESS
  ).length
  const awaitingReviewFeatures = filteredFeatures.filter(
    (f) => f.status === FEATURE_STATUS.SUBMITTED_FOR_REVIEW
  ).length
  const rejectedFeatures = filteredFeatures.filter(
    (f) => f.status === FEATURE_STATUS.REJECTED
  ).length
  const completionRate =
    totalFeatures > 0 ? Math.round((completedFeatures / totalFeatures) * 100) : 0

  const featureAnalytics = {
    total: totalFeatures,
    completed: completedFeatures,
    inProgress: inProgressFeatures,
    awaitingReview: awaitingReviewFeatures,
    rejected: rejectedFeatures,
    completionRate,
  }

  // C. Team Performance
  const targetMembers =
    memberName === 'ALL'
      ? members
      : members.filter((m) => m.name === memberName)

  const teamPerformance = targetMembers.map((member) => {
    const owned = filteredFeatures.filter((f) => f.owner === member.name)
    const assigned = owned.length
    const completed = owned.filter(
      (f) => f.status === FEATURE_STATUS.COMPLETED
    ).length
    const inProgress = owned.filter(
      (f) => f.status === FEATURE_STATUS.IN_PROGRESS
    ).length
    const pendingReviews = owned.filter(
      (f) => f.status === FEATURE_STATUS.SUBMITTED_FOR_REVIEW
    ).length
    const progress =
      assigned > 0
        ? Math.round(
            owned.reduce((sum, f) => sum + (Number(f.progress) || 0), 0) / assigned
          )
        : 0

    return {
      id: member.id,
      name: member.name,
      department: member.department,
      status: member.status,
      assigned,
      completed,
      inProgress,
      pendingReviews,
      progress,
    }
  })

  // D. Progress Charts
  // 1) Weekly project progress (derived from filteredProjects progress)
  const avgProjProgress =
    filteredProjects.length > 0
      ? Math.round(
          filteredProjects.reduce((s, p) => s + (Number(p.progress) || 0), 0) /
            filteredProjects.length
        )
      : 0

  const weeklyProjectProgress = [
    { label: 'Week 1', value: Math.max(0, Math.round(avgProjProgress * 0.45)) },
    { label: 'Week 2', value: Math.max(0, Math.round(avgProjProgress * 0.65)) },
    { label: 'Week 3', value: Math.max(0, Math.round(avgProjProgress * 0.85)) },
    { label: 'Week 4', value: avgProjProgress },
  ]

  // 2) Monthly feature completion (grouped by dueDate month)
  const monthGroups = new Map()
  filteredFeatures.forEach((f) => {
    const key = f.dueDate ? f.dueDate.slice(0, 7) : 'Unscheduled'
    if (!monthGroups.has(key)) {
      monthGroups.set(key, {
        key,
        label: f.dueDate ? monthLabel(f.dueDate) : 'Unscheduled',
        total: 0,
        completed: 0,
      })
    }
    const bucket = monthGroups.get(key)
    bucket.total += 1
    if (f.status === FEATURE_STATUS.COMPLETED) {
      bucket.completed += 1
    }
  })

  const monthlyFeatureCompletion = Array.from(monthGroups.values()).sort((a, b) =>
    a.key.localeCompare(b.key)
  )

  // 3) Team performance comparison (members with assigned features)
  const teamComparison = teamPerformance
    .filter((m) => m.assigned > 0)
    .sort((a, b) => b.progress - a.progress)

  // E. Deadline Monitoring
  const upcomingDeadlines = filteredFeatures
    .filter(
      (f) =>
        f.status !== FEATURE_STATUS.COMPLETED &&
        Boolean(f.dueDate) &&
        f.dueDate >= REPORT_REFERENCE_DATE
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((f) => ({
      id: f.id,
      name: f.name,
      projectName: projectMap.get(f.projectId)?.name || 'Project',
      owner: f.owner,
      dueDate: f.dueDate,
      daysRemaining: diffDays(REPORT_REFERENCE_DATE, f.dueDate),
      status: f.status,
    }))

  const overdueFeatures = filteredFeatures
    .filter(
      (f) =>
        f.status !== FEATURE_STATUS.COMPLETED &&
        Boolean(f.dueDate) &&
        f.dueDate < REPORT_REFERENCE_DATE
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((f) => ({
      id: f.id,
      name: f.name,
      projectName: projectMap.get(f.projectId)?.name || 'Project',
      owner: f.owner,
      dueDate: f.dueDate,
      daysOverdue: diffDays(f.dueDate, REPORT_REFERENCE_DATE),
      status: f.status,
    }))

  const projectDeadlines = filteredProjects.map((p) => {
    let deadlineState = 'On Track'
    if (p.status === 'Completed') {
      deadlineState = 'Completed'
    } else if (p.dueDate && p.dueDate < REPORT_REFERENCE_DATE) {
      deadlineState = 'Overdue'
    } else if (p.status === 'On Hold') {
      deadlineState = 'On Hold'
    }
    return {
      id: p.id,
      name: p.name,
      manager: p.manager,
      dueDate: p.dueDate,
      progress: p.progress,
      status: p.status,
      deadlineState,
    }
  })

  // F. Review Analytics
  let approvedSubmissions = 0
  let rejectedSubmissions = 0
  filteredFeatures.forEach((f) => {
    const history = f.reviewHistory || []
    history.forEach((entry) => {
      if (entry.decision === 'APPROVED') approvedSubmissions += 1
      if (entry.decision === 'REJECTED') rejectedSubmissions += 1
    })
  })
  const pendingManagerReviews = filteredFeatures.filter(
    (f) => f.reviewStatus === REVIEW_STATUS.SUBMITTED_FOR_REVIEW
  ).length

  const totalReviewed = approvedSubmissions + rejectedSubmissions
  const approvalRate =
    totalReviewed > 0 ? Math.round((approvedSubmissions / totalReviewed) * 100) : 0

  const reviewAnalytics = {
    approvedSubmissions,
    rejectedSubmissions,
    pendingManagerReviews,
    approvalRate,
  }

  return {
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
  }
}
