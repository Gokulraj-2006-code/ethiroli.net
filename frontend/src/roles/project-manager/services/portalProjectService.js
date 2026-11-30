// Sample data for initial Manager Portal Projects UI integration.
// No connection to any database or backend API in this phase.

export const SAMPLE_PROJECTS = [
  {
    id: 'proj-001',
    name: 'Website Redesign',
    description: 'Overhaul of the corporate website with new branding and improved UX.',
    manager: 'Alice Johnson',
    startDate: '2026-09-01',
    dueDate: '2026-12-15',
    priority: 'High',
    status: 'In Progress',
    progress: 65,
  },
  {
    id: 'proj-002',
    name: 'Mobile Application',
    description: 'Cross-platform iOS and Android app for field team management.',
    manager: 'Bob Martinez',
    startDate: '2026-08-15',
    dueDate: '2027-02-28',
    priority: 'Critical',
    status: 'In Progress',
    progress: 40,
  },
  {
    id: 'proj-003',
    name: 'CRM Development',
    description: 'Internal customer relationship management system built on Spring Boot.',
    manager: 'Carol Singh',
    startDate: '2026-07-01',
    dueDate: '2026-11-30',
    priority: 'High',
    status: 'On Hold',
    progress: 55,
  },
  {
    id: 'proj-004',
    name: 'Data Analytics Dashboard',
    description: 'Executive reporting dashboard powered by real-time sales data.',
    manager: 'David Kim',
    startDate: '2026-10-01',
    dueDate: '2027-01-31',
    priority: 'Medium',
    status: 'Planning',
    progress: 10,
  },
  {
    id: 'proj-005',
    name: 'HR Onboarding Portal',
    description: 'Self-service portal for new employee onboarding and document submission.',
    manager: 'Emily Chen',
    startDate: '2026-06-01',
    dueDate: '2026-10-31',
    priority: 'Medium',
    status: 'Completed',
    progress: 100,
  },
  {
    id: 'proj-006',
    name: 'API Gateway Migration',
    description: 'Migrate legacy REST services to a unified API gateway with OAuth 2.0.',
    manager: 'Frank Osei',
    startDate: '2026-09-15',
    dueDate: '2026-12-31',
    priority: 'Critical',
    status: 'In Progress',
    progress: 30,
  },
  {
    id: 'proj-007',
    name: 'E-Commerce Platform',
    description: 'B2B e-commerce platform with inventory sync and order management.',
    manager: 'Grace Patel',
    startDate: '2026-05-01',
    dueDate: '2026-09-30',
    priority: 'High',
    status: 'Completed',
    progress: 100,
  },
  {
    id: 'proj-008',
    name: 'Internal Wiki System',
    description: 'Company-wide knowledge base and documentation platform.',
    manager: 'Henry Nguyen',
    startDate: '2026-11-01',
    dueDate: '2027-03-31',
    priority: 'Low',
    status: 'Planning',
    progress: 5,
  },
  {
    id: 'proj-009',
    name: 'Payroll Automation',
    description: 'Automated payroll processing with tax calculations and compliance reporting.',
    manager: 'Irene Lopez',
    startDate: '2026-10-15',
    dueDate: '2027-04-30',
    priority: 'Medium',
    status: 'In Progress',
    progress: 20,
  },
  {
    id: 'proj-010',
    name: 'Cloud Infrastructure Setup',
    description: 'Migrate on-premise servers to GCP with Kubernetes orchestration.',
    manager: 'James Wilson',
    startDate: '2026-08-01',
    dueDate: '2026-12-01',
    priority: 'High',
    status: 'On Hold',
    progress: 45,
  },
];

export const PROJECT_STATUS_OPTIONS = ['All', 'Planning', 'In Progress', 'On Hold', 'Completed'];
export const PROJECT_PRIORITY_OPTIONS = ['All', 'Low', 'Medium', 'High', 'Critical'];

export const PRIORITY_TONE = {
  Low: 'secondary',
  Medium: 'info',
  High: 'warning',
  Critical: 'danger',
};

export const STATUS_TONE = {
  Planning: 'secondary',
  'In Progress': 'primary',
  'On Hold': 'warning',
  Completed: 'success',
};

export function formatProjectDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabel = months[parseInt(m, 10) - 1];
  if (!monthLabel || !d || !y) return dateStr;
  return `${monthLabel} ${parseInt(d, 10)}, ${y}`;
}

export function createProject(data, existing) {
  const newProject = {
    id: `proj-${Date.now()}`,
    name: data.name.trim(),
    description: data.description?.trim() ?? '',
    manager: data.manager?.trim() || 'Unassigned',
    startDate: data.startDate ?? '',
    dueDate: data.dueDate ?? '',
    priority: data.priority ?? 'Medium',
    status: data.status ?? 'Planning',
    progress: data.status === 'Completed' ? 100 : 0,
  };
  return [newProject, ...existing];
}
