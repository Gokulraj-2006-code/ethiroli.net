// ─── Sample Feature Data ──────────────────────────────────────────────────────
// All data below is for demonstration purposes only.
// No connection to any database or backend API.

export const SAMPLE_TEAM_MEMBERS = [
  'Alice Johnson',
  'Bob Martinez',
  'Carol Singh',
  'David Kim',
  'Emily Chen',
  'Frank Osei',
  'Grace Patel',
  'Henry Nguyen',
  'Irene Lopez',
  'James Wilson',
]

export const FEATURE_STATUS = {
  PLANNING: 'PLANNING',
  IN_PROGRESS: 'IN_PROGRESS',
  SUBMITTED_FOR_REVIEW: 'SUBMITTED_FOR_REVIEW',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
}

export const REVIEW_STATUS = {
  NOT_SUBMITTED: 'NOT_SUBMITTED',
  SUBMITTED_FOR_REVIEW: 'SUBMITTED_FOR_REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
}

export const STATUS_LABELS = {
  PLANNING: 'Planning',
  IN_PROGRESS: 'In Progress',
  SUBMITTED_FOR_REVIEW: 'Submitted for Review',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
}

export const REVIEW_STATUS_LABELS = {
  NOT_SUBMITTED: 'Not Submitted',
  SUBMITTED_FOR_REVIEW: 'Awaiting Review',
  APPROVED: 'Approved',
  REJECTED: 'Changes Requested',
}

// ─── Evidence Validation Constants ────────────────────────────────────────────

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

export const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
])

export const ALLOWED_DOC_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'application/x-zip-compressed',
])

export const ALLOWED_EXTENSIONS = [
  '.png', '.jpg', '.jpeg', '.webp', '.gif',
  '.pdf', '.txt', '.md', '.csv', '.doc', '.docx', '.xlsx', '.zip',
]

export function validateEvidenceFile(file) {
  if (!file) return 'Invalid file.'
  const lowerName = file.name.toLowerCase()
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
  const hasAllowedMime =
    ALLOWED_IMAGE_TYPES.has(file.type) || ALLOWED_DOC_TYPES.has(file.type)

  if (!hasAllowedExt && !hasAllowedMime) {
    return `"${file.name}" has an unsupported file type. Allowed: PNG, JPG, WEBP, GIF, PDF, DOC, DOCX, TXT, MD, CSV, XLSX, ZIP.`
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `"${file.name}" exceeds the 5 MB size limit.`
  }
  return ''
}

export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function isValidHttpUrl(value) {
  if (!value || !value.trim()) return true
  try {
    const parsed = new URL(value.trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

// Inline SVG data URI for realistic sample screenshot preview/download in demo mode
const SAMPLE_PRICING_SCREENSHOT =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="440" viewBox="0 0 800 440">
      <rect width="800" height="440" fill="#f3f6fb"/>
      <rect x="32" y="28" width="736" height="56" rx="10" fill="#0f213d"/>
      <text x="56" y="63" fill="#ffffff" font-family="Arial, sans-serif" font-size="20" font-weight="bold">Interactive Pricing Calculator — Sample Screenshot</text>
      <rect x="32" y="108" width="228" height="290" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
      <text x="56" y="148" fill="#091428" font-family="Arial, sans-serif" font-size="18" font-weight="bold">Starter</text>
      <text x="56" y="190" fill="#2563eb" font-family="Arial, sans-serif" font-size="30" font-weight="bold">$29/mo</text>
      <rect x="286" y="108" width="228" height="290" rx="12" fill="#ffffff" stroke="#2563eb" stroke-width="2"/>
      <text x="310" y="148" fill="#091428" font-family="Arial, sans-serif" font-size="18" font-weight="bold">Growth (Popular)</text>
      <text x="310" y="190" fill="#2563eb" font-family="Arial, sans-serif" font-size="30" font-weight="bold">$79/mo</text>
      <rect x="540" y="108" width="228" height="290" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
      <text x="564" y="148" fill="#091428" font-family="Arial, sans-serif" font-size="18" font-weight="bold">Enterprise</text>
      <text x="564" y="190" fill="#0f213d" font-family="Arial, sans-serif" font-size="26" font-weight="bold">Custom</text>
    </svg>`
  )

const SAMPLE_TEST_REPORT_DOC =
  'data:text/plain;charset=utf-8,' +
  encodeURIComponent(
    'Pricing Calculator QA & Unit Test Summary (Sample)\n' +
    '==================================================\n' +
    '- 18/18 Vitest unit tests passing (discount & seat math)\n' +
    '- Responsive layout verified at 375px, 768px, 1280px\n' +
    '- Keyboard tab order & ARIA labels verified\n'
  )

export const SAMPLE_FEATURES = [
  // proj-001: Website Redesign
  {
    id: 'feat-101',
    projectId: 'proj-001',
    name: 'Responsive Navigation & Mega Menu',
    description: 'Accessible multi-level header navigation with mobile drawer and keyboard focus management.',
    owner: 'Alice Johnson',
    startDate: '2026-09-05',
    dueDate: '2026-10-15',
    priority: 'High',
    status: FEATURE_STATUS.COMPLETED,
    reviewStatus: REVIEW_STATUS.APPROVED,
    progress: 100,
    lastUpdated: '2026-10-14',
    workUpdates: [
      {
        id: 'wu-101-1',
        author: 'Alice Johnson',
        progress: 60,
        completedWork: 'Built desktop mega menu structure and keyboard arrow navigation.',
        pendingWork: 'Mobile drawer swipe/escape handling.',
        blockers: 'None.',
        githubUrl: 'https://github.com/example-org/company-portal/pull/41',
        demoUrl: '',
        testingDetails: 'Verified keyboard arrow keys in Chrome and Firefox.',
        deliverables: 'MegaMenu.jsx, useFocusTrap.js',
        attachments: [],
        date: '2026-10-02',
        createdAt: 'Oct 2, 2026, 11:20 AM',
      },
      {
        id: 'wu-101-2',
        author: 'Alice Johnson',
        progress: 100,
        completedWork: 'Completed mobile drawer, focus trap, and WCAG AA contrast checks.',
        pendingWork: 'None — ready for manager sign-off.',
        blockers: 'None.',
        githubUrl: 'https://github.com/example-org/company-portal/pull/44',
        demoUrl: 'https://staging.example-portal.demo/nav-preview',
        testingDetails: '12 unit tests passing; manual screen-reader check with NVDA.',
        deliverables: 'HeaderNav.jsx, MobileDrawer.jsx, contrast audit report',
        attachments: [
          {
            id: 'att-101-1',
            name: 'qa-checklist-nav.txt',
            size: 210,
            type: 'text/plain',
            isImage: false,
            url: SAMPLE_TEST_REPORT_DOC,
          },
        ],
        date: '2026-10-13',
        createdAt: 'Oct 13, 2026, 4:15 PM',
      },
    ],
    reviewHistory: [
      {
        id: 'rev-101-1',
        decision: 'APPROVED',
        reviewer: 'Manager',
        feedback: 'Keyboard navigation and mobile drawer behave smoothly. Approved.',
        date: '2026-10-14',
        createdAt: 'Oct 14, 2026, 10:05 AM',
      },
    ],
  },
  {
    id: 'feat-102',
    projectId: 'proj-001',
    name: 'Interactive Pricing Calculator',
    description: 'Dynamic tier comparison and annual/monthly billing toggle with instant quote breakdown.',
    owner: 'David Kim',
    startDate: '2026-10-01',
    dueDate: '2026-11-28',
    priority: 'High',
    status: FEATURE_STATUS.SUBMITTED_FOR_REVIEW,
    reviewStatus: REVIEW_STATUS.SUBMITTED_FOR_REVIEW,
    progress: 100,
    lastUpdated: '2026-11-27',
    workUpdates: [
      {
        id: 'wu-102-1',
        author: 'David Kim',
        progress: 55,
        completedWork: 'Implemented tier cards and annual/monthly discount calculation.',
        pendingWork: 'Enterprise seat slider and PDF quote summary.',
        blockers: 'Waiting on final enterprise pricing copy from Finance.',
        githubUrl: 'https://github.com/example-org/company-portal/pull/58',
        demoUrl: '',
        testingDetails: 'Verified monthly/annual toggle math across 3 tiers.',
        deliverables: 'PricingTierGrid.jsx, billingUtils.js',
        attachments: [],
        date: '2026-11-12',
        createdAt: 'Nov 12, 2026, 2:30 PM',
      },
      {
        id: 'wu-102-2',
        author: 'David Kim',
        progress: 100,
        completedWork: 'Added seat slider, updated enterprise copy, and verified responsive layout.',
        pendingWork: 'None — submitted for manager review.',
        blockers: 'None.',
        githubUrl: 'https://github.com/example-org/company-portal/pull/63',
        demoUrl: 'https://staging.example-portal.demo/pricing',
        testingDetails: '18/18 unit tests passed; tested responsive breakpoints (375px, 768px, 1280px).',
        deliverables: 'PricingCalculator.jsx, SeatSlider.jsx, QuoteSummary.jsx, QA report',
        attachments: [
          {
            id: 'att-102-1',
            name: 'pricing-calculator-desktop.svg',
            size: 1420,
            type: 'image/svg+xml',
            isImage: true,
            url: SAMPLE_PRICING_SCREENSHOT,
          },
          {
            id: 'att-102-2',
            name: 'pricing-qa-report.txt',
            size: 245,
            type: 'text/plain',
            isImage: false,
            url: SAMPLE_TEST_REPORT_DOC,
          },
        ],
        date: '2026-11-27',
        createdAt: 'Nov 27, 2026, 5:10 PM',
      },
    ],
    reviewHistory: [],
  },
  {
    id: 'feat-103',
    projectId: 'proj-001',
    name: 'Case Studies & Customer Showcase',
    description: 'Filterable customer success stories with industry tags and metrics callouts.',
    owner: 'Emily Chen',
    startDate: '2026-10-20',
    dueDate: '2026-12-10',
    priority: 'Medium',
    status: FEATURE_STATUS.IN_PROGRESS,
    reviewStatus: REVIEW_STATUS.NOT_SUBMITTED,
    progress: 45,
    lastUpdated: '2026-11-24',
    workUpdates: [
      {
        id: 'wu-103-1',
        author: 'Emily Chen',
        progress: 45,
        completedWork: 'Created case study card grid and industry filter pills.',
        pendingWork: 'Detail drawer and customer quote carousel.',
        blockers: 'Awaiting 2 approved customer logos.',
        githubUrl: 'https://github.com/example-org/company-portal/pull/67',
        demoUrl: '',
        testingDetails: 'Manual filter verification with 8 sample case studies.',
        deliverables: 'CaseStudyGrid.jsx',
        attachments: [],
        date: '2026-11-24',
        createdAt: 'Nov 24, 2026, 3:45 PM',
      },
    ],
    reviewHistory: [],
  },
  {
    id: 'feat-104',
    projectId: 'proj-001',
    name: 'SEO Schema & Sitemap Automation',
    description: 'Automated JSON-LD structured data and dynamic XML sitemap generation.',
    owner: 'Henry Nguyen',
    startDate: '2026-11-15',
    dueDate: '2026-12-14',
    priority: 'Low',
    status: FEATURE_STATUS.PLANNING,
    reviewStatus: REVIEW_STATUS.NOT_SUBMITTED,
    progress: 10,
    lastUpdated: '2026-11-18',
    workUpdates: [],
    reviewHistory: [],
  },

  // proj-002: Mobile Application
  {
    id: 'feat-201',
    projectId: 'proj-002',
    name: 'Biometric Sign-In & PIN Lock',
    description: 'FaceID / TouchID authentication with secure fallback PIN for field devices.',
    owner: 'Bob Martinez',
    startDate: '2026-08-20',
    dueDate: '2026-10-30',
    priority: 'Critical',
    status: FEATURE_STATUS.COMPLETED,
    reviewStatus: REVIEW_STATUS.APPROVED,
    progress: 100,
    lastUpdated: '2026-10-29',
    workUpdates: [
      {
        id: 'wu-201-1',
        author: 'Bob Martinez',
        progress: 100,
        completedWork: 'Integrated native biometric prompt and encrypted PIN fallback.',
        pendingWork: 'None.',
        blockers: 'None.',
        githubUrl: 'https://github.com/example-org/field-mobile/pull/19',
        demoUrl: '',
        testingDetails: 'Verified on iOS 18 simulator and Android Pixel 8 test device.',
        deliverables: 'BiometricAuth.ts, PinFallbackScreen.tsx',
        attachments: [],
        date: '2026-10-28',
        createdAt: 'Oct 28, 2026, 1:15 PM',
      },
    ],
    reviewHistory: [
      {
        id: 'rev-201-1',
        decision: 'APPROVED',
        reviewer: 'Manager',
        feedback: 'Tested on iOS and Android test devices. Approved.',
        date: '2026-10-29',
        createdAt: 'Oct 29, 2026, 9:40 AM',
      },
    ],
  },
  {
    id: 'feat-202',
    projectId: 'proj-002',
    name: 'Offline Work-Order Sync Queue',
    description: 'Local persistence and conflict-free background sync when connectivity returns.',
    owner: 'Frank Osei',
    startDate: '2026-10-01',
    dueDate: '2027-01-15',
    priority: 'Critical',
    status: FEATURE_STATUS.REJECTED,
    reviewStatus: REVIEW_STATUS.REJECTED,
    progress: 85,
    lastUpdated: '2026-11-26',
    workUpdates: [
      {
        id: 'wu-202-1',
        author: 'Frank Osei',
        progress: 100,
        completedWork: 'Built SQLite offline queue and retry worker.',
        pendingWork: 'None.',
        blockers: 'None.',
        githubUrl: 'https://github.com/example-org/field-mobile/pull/34',
        demoUrl: '',
        testingDetails: 'Tested airplane-mode toggle with 5 queued work orders.',
        deliverables: 'OfflineQueue.ts, SyncWorker.ts',
        attachments: [],
        date: '2026-11-25',
        createdAt: 'Nov 25, 2026, 4:00 PM',
      },
    ],
    reviewHistory: [
      {
        id: 'rev-202-1',
        decision: 'REJECTED',
        reviewer: 'Manager',
        feedback: 'Duplicate work-order submissions occur when network drops mid-request. Add idempotency keys and resubmit.',
        date: '2026-11-26',
        createdAt: 'Nov 26, 2026, 11:30 AM',
      },
    ],
  },

  // proj-003: CRM Development
  {
    id: 'feat-301',
    projectId: 'proj-003',
    name: 'Deal Pipeline Kanban Board',
    description: 'Drag-and-drop deal stages with weighted revenue forecasting.',
    owner: 'Carol Singh',
    startDate: '2026-07-10',
    dueDate: '2026-11-15',
    priority: 'High',
    status: FEATURE_STATUS.SUBMITTED_FOR_REVIEW,
    reviewStatus: REVIEW_STATUS.SUBMITTED_FOR_REVIEW,
    progress: 100,
    lastUpdated: '2026-11-27',
    workUpdates: [
      {
        id: 'wu-301-1',
        author: 'Carol Singh',
        progress: 100,
        completedWork: 'Completed drag-and-drop stage transitions and weighted total calculation.',
        pendingWork: 'None.',
        blockers: 'None.',
        githubUrl: 'https://github.com/example-org/crm-portal/pull/22',
        demoUrl: 'https://staging.example-portal.demo/crm-kanban',
        testingDetails: 'Verified drag-and-drop across 5 stages and weighted sum calculations.',
        deliverables: 'PipelineBoard.jsx, forecastCalculator.js',
        attachments: [
          {
            id: 'att-301-1',
            name: 'kanban-qa-summary.txt',
            size: 245,
            type: 'text/plain',
            isImage: false,
            url: SAMPLE_TEST_REPORT_DOC,
          },
        ],
        date: '2026-11-27',
        createdAt: 'Nov 27, 2026, 2:00 PM',
      },
    ],
    reviewHistory: [],
  },
  {
    id: 'feat-302',
    projectId: 'proj-003',
    name: 'Email Thread Sync',
    description: 'Two-way IMAP/OAuth email logging linked directly to customer contact records.',
    owner: 'Irene Lopez',
    startDate: '2026-08-01',
    dueDate: '2026-11-28',
    priority: 'Medium',
    status: FEATURE_STATUS.IN_PROGRESS,
    reviewStatus: REVIEW_STATUS.NOT_SUBMITTED,
    progress: 50,
    lastUpdated: '2026-11-22',
    workUpdates: [],
    reviewHistory: [],
  },

  // proj-004: Data Analytics Dashboard
  {
    id: 'feat-401',
    projectId: 'proj-004',
    name: 'Real-Time Revenue Stream Widget',
    description: 'Live sales KPIs with region drill-down and date-range comparison.',
    owner: 'David Kim',
    startDate: '2026-10-05',
    dueDate: '2026-12-20',
    priority: 'High',
    status: FEATURE_STATUS.PLANNING,
    reviewStatus: REVIEW_STATUS.NOT_SUBMITTED,
    progress: 15,
    lastUpdated: '2026-11-19',
    workUpdates: [],
    reviewHistory: [],
  },

  // proj-005: HR Onboarding Portal
  {
    id: 'feat-501',
    projectId: 'proj-005',
    name: 'Digital Offer & Policy E-Sign',
    description: 'Electronic signature workflow for offer letters and employee handbook acknowledgements.',
    owner: 'Emily Chen',
    startDate: '2026-06-10',
    dueDate: '2026-09-15',
    priority: 'High',
    status: FEATURE_STATUS.COMPLETED,
    reviewStatus: REVIEW_STATUS.APPROVED,
    progress: 100,
    lastUpdated: '2026-09-14',
    workUpdates: [],
    reviewHistory: [
      {
        id: 'rev-501-1',
        decision: 'APPROVED',
        reviewer: 'Manager',
        feedback: 'All compliance checks verified.',
        date: '2026-09-14',
        createdAt: 'Sep 14, 2026, 3:20 PM',
      },
    ],
  },

  // proj-006: API Gateway Migration
  {
    id: 'feat-601',
    projectId: 'proj-006',
    name: 'JWT Token Introspection & Scopes',
    description: 'Centralised edge token verification and role-based route protection.',
    owner: 'Frank Osei',
    startDate: '2026-09-20',
    dueDate: '2026-12-20',
    priority: 'Critical',
    status: FEATURE_STATUS.IN_PROGRESS,
    reviewStatus: REVIEW_STATUS.NOT_SUBMITTED,
    progress: 40,
    lastUpdated: '2026-11-23',
    workUpdates: [],
    reviewHistory: [],
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTimestamp(dateStr) {
  const now = new Date()
  const timePart = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
  if (!dateStr) {
    return (
      now.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }) + `, ${timePart}`
    )
  }
  const [y, m, d] = dateStr.split('-')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const label = `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`
  return `${label}, ${timePart}`
}

function normalizeStatusFromForm(status) {
  if (!status) return FEATURE_STATUS.PLANNING
  const upper = status.toUpperCase().replace(/\s+/g, '_')
  return FEATURE_STATUS[upper] || FEATURE_STATUS.PLANNING
}

export function createFeature(projectId, data, existing) {
  const parsedProgress = Number(data.progress)
  const safeProgress = Number.isFinite(parsedProgress)
    ? Math.min(100, Math.max(0, parsedProgress))
    : 0
  const normalizedStatus = normalizeStatusFromForm(data.status)
  const todayIso = new Date().toISOString().slice(0, 10)

  const newFeature = {
    id: `feat-${Date.now()}`,
    projectId,
    name: data.name.trim(),
    description: data.description?.trim() ?? '',
    owner: data.owner.trim(),
    startDate: data.startDate ?? '',
    dueDate: data.dueDate ?? '',
    priority: data.priority ?? 'Medium',
    status: normalizedStatus,
    reviewStatus:
      normalizedStatus === FEATURE_STATUS.SUBMITTED_FOR_REVIEW
        ? REVIEW_STATUS.SUBMITTED_FOR_REVIEW
        : normalizedStatus === FEATURE_STATUS.COMPLETED
          ? REVIEW_STATUS.APPROVED
          : REVIEW_STATUS.NOT_SUBMITTED,
    progress: safeProgress,
    lastUpdated: todayIso,
    workUpdates: [],
    reviewHistory: [],
  }

  return [newFeature, ...existing]
}

export function addFeatureWorkUpdate(featureId, updateData, existing) {
  const parsedProgress = Number(updateData.progress)
  const safeProgress = Number.isFinite(parsedProgress)
    ? Math.min(100, Math.max(0, parsedProgress))
    : 0
  const updateDate = updateData.date || new Date().toISOString().slice(0, 10)
  const submitForReview = Boolean(updateData.submitForReview)

  return existing.map((feat) => {
    if (feat.id !== featureId) return feat

    const newUpdate = {
      id: `wu-${Date.now()}`,
      author: feat.owner,
      progress: safeProgress,
      completedWork: updateData.completedWork.trim(),
      pendingWork: updateData.pendingWork?.trim() || 'None',
      blockers: updateData.blockers?.trim() || 'None',
      githubUrl: updateData.githubUrl?.trim() || '',
      demoUrl: updateData.demoUrl?.trim() || '',
      testingDetails: updateData.testingDetails?.trim() || '',
      deliverables: updateData.deliverables?.trim() || '',
      attachments: updateData.attachments || [],
      date: updateDate,
      createdAt: formatTimestamp(updateDate),
    }

    const nextStatus = submitForReview
      ? FEATURE_STATUS.SUBMITTED_FOR_REVIEW
      : FEATURE_STATUS.IN_PROGRESS

    const nextReviewStatus = submitForReview
      ? REVIEW_STATUS.SUBMITTED_FOR_REVIEW
      : feat.reviewStatus === REVIEW_STATUS.REJECTED
        ? REVIEW_STATUS.NOT_SUBMITTED
        : feat.reviewStatus

    return {
      ...feat,
      progress: safeProgress,
      status: nextStatus,
      reviewStatus: nextReviewStatus,
      lastUpdated: updateDate,
      workUpdates: [...(feat.workUpdates || []), newUpdate],
    }
  })
}

export function reviewFeatureSubmission(featureId, { decision, feedback }, existing) {
  const todayIso = new Date().toISOString().slice(0, 10)
  const isApproved = decision === 'APPROVED'

  return existing.map((feat) => {
    if (feat.id !== featureId) return feat

    const entry = {
      id: `rev-${Date.now()}`,
      decision,
      reviewer: 'Manager',
      feedback: feedback?.trim() || (isApproved ? 'Approved by Manager.' : ''),
      date: todayIso,
      createdAt: formatTimestamp(todayIso),
    }

    return {
      ...feat,
      status: isApproved ? FEATURE_STATUS.COMPLETED : FEATURE_STATUS.REJECTED,
      reviewStatus: isApproved ? REVIEW_STATUS.APPROVED : REVIEW_STATUS.REJECTED,
      progress: isApproved ? 100 : feat.progress,
      lastUpdated: todayIso,
      reviewHistory: [...(feat.reviewHistory || []), entry],
    }
  })
}
