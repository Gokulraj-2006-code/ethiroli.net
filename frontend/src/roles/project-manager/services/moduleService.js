// ─── Sample Module Data ───────────────────────────────────────────────────────
// All data below is for demonstration purposes only.
// No connection to any database or backend API.

export const SAMPLE_MODULES = [
  // proj-001: Website Redesign
  {
    id: 'mod-101',
    projectId: 'proj-001',
    name: 'Brand & Design System',
    description: 'Typography scale, colour tokens, spacing rules, and reusable Figma component library.',
    totalTasks: 12,
    completedTasks: 12,
  },
  {
    id: 'mod-102',
    projectId: 'proj-001',
    name: 'Landing & Marketing Pages',
    description: 'Responsive hero section, product showcase, pricing matrix, and customer testimonials.',
    totalTasks: 16,
    completedTasks: 11,
  },
  {
    id: 'mod-103',
    projectId: 'proj-001',
    name: 'CMS & Blog Integration',
    description: 'Headless CMS schemas, article templates, SEO metadata, and RSS feed generation.',
    totalTasks: 10,
    completedTasks: 4,
  },
  {
    id: 'mod-104',
    projectId: 'proj-001',
    name: 'Performance & Accessibility QA',
    description: 'Lighthouse optimization, WCAG 2.1 AA keyboard/screen-reader audit, and cross-browser testing.',
    totalTasks: 8,
    completedTasks: 3,
  },

  // proj-002: Mobile Application
  {
    id: 'mod-201',
    projectId: 'proj-002',
    name: 'Authentication & Offline Sync',
    description: 'Biometric login, token refresh flow, and local SQLite queue for offline field updates.',
    totalTasks: 14,
    completedTasks: 9,
  },
  {
    id: 'mod-202',
    projectId: 'proj-002',
    name: 'Field Dispatch & Map View',
    description: 'Live job assignments, turn-by-turn route links, and status check-ins for field engineers.',
    totalTasks: 18,
    completedTasks: 6,
  },
  {
    id: 'mod-203',
    projectId: 'proj-002',
    name: 'Push Notifications',
    description: 'FCM/APNs integration for urgent work-order alerts and schedule changes.',
    totalTasks: 8,
    completedTasks: 1,
  },

  // proj-003: CRM Development
  {
    id: 'mod-301',
    projectId: 'proj-003',
    name: 'Lead & Pipeline Management',
    description: 'Kanban deal stages, lead scoring rules, and automated follow-up reminders.',
    totalTasks: 15,
    completedTasks: 10,
  },
  {
    id: 'mod-302',
    projectId: 'proj-003',
    name: 'Customer Activity Timeline',
    description: 'Unified log of emails, support tickets, calls, and account notes per organisation.',
    totalTasks: 10,
    completedTasks: 4,
  },

  // proj-004: Data Analytics Dashboard
  {
    id: 'mod-401',
    projectId: 'proj-004',
    name: 'ETL Data Connectors',
    description: 'Scheduled ingestion pipelines from billing, CRM, and warehouse sources.',
    totalTasks: 10,
    completedTasks: 2,
  },
  {
    id: 'mod-402',
    projectId: 'proj-004',
    name: 'Executive KPI Widgets',
    description: 'Revenue, churn, and cohort retention visualisations with CSV export.',
    totalTasks: 12,
    completedTasks: 0,
  },

  // proj-005: HR Onboarding Portal
  {
    id: 'mod-501',
    projectId: 'proj-005',
    name: 'Document Verification Workflow',
    description: 'Tax forms, ID upload, and HR compliance sign-off checklist.',
    totalTasks: 9,
    completedTasks: 9,
  },
  {
    id: 'mod-502',
    projectId: 'proj-005',
    name: 'IT Equipment Provisioning',
    description: 'Automated laptop, badge, and software seat requests for new hires.',
    totalTasks: 7,
    completedTasks: 7,
  },

  // proj-006: API Gateway Migration
  {
    id: 'mod-601',
    projectId: 'proj-006',
    name: 'OAuth 2.0 & Rate Limiting',
    description: 'Centralised JWT validation, scope enforcement, and per-tenant throttling policies.',
    totalTasks: 14,
    completedTasks: 6,
  },
  {
    id: 'mod-602',
    projectId: 'proj-006',
    name: 'Service Routing & Canary Rollout',
    description: 'Weighted traffic splitting and automated rollback thresholds for legacy endpoints.',
    totalTasks: 10,
    completedTasks: 1,
  },

  // proj-007: E-Commerce Platform
  {
    id: 'mod-701',
    projectId: 'proj-007',
    name: 'B2B Catalogue & Tiered Pricing',
    description: 'Contract-specific price books, bulk SKU ordering, and quick-reorder lists.',
    totalTasks: 16,
    completedTasks: 16,
  },
  {
    id: 'mod-702',
    projectId: 'proj-007',
    name: 'Inventory Sync & Order Fulfilment',
    description: 'Real-time warehouse stock levels, split shipments, and invoice generation.',
    totalTasks: 12,
    completedTasks: 12,
  },

  // proj-009: Payroll Automation
  {
    id: 'mod-901',
    projectId: 'proj-009',
    name: 'Tax & Deduction Engine',
    description: 'Regional withholding rules, benefits deductions, and year-end summary statements.',
    totalTasks: 11,
    completedTasks: 2,
  },
  // Note: proj-008 (Internal Wiki System) and proj-010 (Cloud Infrastructure Setup)
  // intentionally have 0 sample modules to demonstrate the empty state.
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function getModuleProgress(mod) {
  if (!mod || !mod.totalTasks || mod.totalTasks <= 0) return 0
  const pct = Math.round((mod.completedTasks / mod.totalTasks) * 100)
  return Math.min(100, Math.max(0, pct))
}

export function createModule(projectId, data, existing) {
  const newModule = {
    id: `mod-${Date.now()}`,
    projectId,
    name: data.name.trim(),
    description: data.description?.trim() ?? '',
    totalTasks: 0,
    completedTasks: 0,
  }
  return [newModule, ...existing]
}

export function updateModule(moduleId, data, existing) {
  return existing.map((mod) =>
    mod.id === moduleId
      ? {
          ...mod,
          name: data.name.trim(),
          description: data.description?.trim() ?? '',
        }
      : mod
  )
}
