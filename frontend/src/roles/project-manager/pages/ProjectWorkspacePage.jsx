import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../../common/hooks/useAuth.js';
import managerPortalApi, { getDisplayTaskStatus } from '../services/managerPortalApi.js';
import { useManagerPortal } from '../context/useManagerPortal.js';
import { AssignModuleModal } from '../components/projects/AssignModuleModal.jsx';
import { TaskReviewModal } from '../components/tasks/TaskReviewModal.jsx';
import '../styles/cmp-tokens.css';
import '../components/projects/ProjectModal.css';
import './ProjectWorkspacePage.css';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'modules', label: 'Modules' },
  { key: 'features', label: 'Features' },
  { key: 'team', label: 'Team' },
  { key: 'tasks', label: 'Tasks' },
  { key: 'activity', label: 'Activity' }
];

const ASSIGNMENT_BADGE = {
  UNASSIGNED: { label: 'Unassigned', cls: 'bg-secondary' },
  ASSIGNED: { label: 'Assigned', cls: 'bg-info text-dark' },
  IN_PROGRESS: { label: 'In Progress', cls: 'bg-primary' },
  SUBMITTED: { label: 'Submitted for Review', cls: 'bg-warning text-dark' },
  CHANGES_REQUESTED: { label: 'Changes Requested', cls: 'bg-danger' },
  APPROVED: { label: 'Approved', cls: 'bg-success' }
};

const approvalLabelForModule = (mod) => {
  if (!mod.assignment_task_id) return 'Not Assigned';
  const s = String(mod.task_status || '').toUpperCase();
  if (s === 'COMPLETED') return 'Approved';
  if (s === 'UNDER_REVIEW') return 'Pending Review';
  if (s === 'IN_PROGRESS' && Number(mod.task_rejection_count || 0) > 0) return 'Changes Requested';
  return 'Not Submitted';
};

const fmtDate = (val) => (val ? String(val).slice(0, 10) : '—');
const humaniseStatus = (status) => {
  const key = String(status || 'PLANNED').toUpperCase();
  if (key === 'AWAITING_MANAGER_ACCEPTANCE') return 'Awaiting Acceptance';
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

export function ProjectWorkspacePage() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const { refreshPortalData } = useManagerPortal();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionNotice, setActionNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [project, setProject] = useState(null);
  const [modules, setModules] = useState([]);
  const [features, setFeatures] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);

  const [moduleModal, setModuleModal] = useState(null); // null | { mode: 'create' | 'edit', data }
  const [featureModal, setFeatureModal] = useState(null); // null | { mode: 'create' | 'edit', moduleId, data }
  const [assigningModule, setAssigningModule] = useState(null);
  const [reviewTaskId, setReviewTaskId] = useState(null);

  const loadWorkspace = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError('');
    try {
      const [projData, modData, featData, taskData, actData] = await Promise.all([
        managerPortalApi.getCompanyProject(projectId),
        managerPortalApi.getProjectModules(projectId),
        managerPortalApi.getProjectFeatures(projectId),
        managerPortalApi.getProjectTasks(projectId),
        managerPortalApi.getProjectActivity(projectId)
      ]);
      setProject(projData?.project || projData || null);
      setModules(Array.isArray(modData) ? modData : []);
      setFeatures(Array.isArray(featData) ? featData : []);
      setTasks(Array.isArray(taskData) ? taskData : []);
      setActivities(Array.isArray(actData) ? actData : []);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load project workspace.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const teamMembers = useMemo(() => {
    const byId = new Map();
    for (const mod of modules) {
      if (!mod.assigned_to) continue;
      if (!byId.has(mod.assigned_to)) {
        byId.set(mod.assigned_to, {
          userId: mod.assigned_to,
          name: mod.assigned_to_name || 'Assigned employee',
          email: mod.assigned_to_email || '',
          modules: []
        });
      }
      byId.get(mod.assigned_to).modules.push(mod);
    }
    return Array.from(byId.values());
  }, [modules]);

  const overallProgress = useMemo(() => {
    if (modules.length > 0) {
      const sum = modules.reduce((acc, m) => acc + Number(m.progress_percent ?? 0), 0);
      return Math.round((sum / modules.length) * 100) / 100;
    }
    return Math.round(Number(project?.progress_percent ?? 0));
  }, [modules, project?.progress_percent]);

  const handleSaveModule = async (form) => {
    if (moduleModal?.mode === 'edit' && moduleModal?.data?.id) {
      await managerPortalApi.updateProjectModule(projectId, moduleModal.data.id, form);
    } else {
      await managerPortalApi.createProjectModule(projectId, form);
    }
    await loadWorkspace();
    await refreshPortalData(true);
    setModuleModal(null);
  };

  const handleSaveFeature = async (moduleId, form) => {
    if (featureModal?.mode === 'edit' && featureModal?.data?.id) {
      await managerPortalApi.updateModuleFeature(projectId, moduleId, featureModal.data.id, form);
    } else {
      await managerPortalApi.createModuleFeature(projectId, moduleId, form);
    }
    await loadWorkspace();
    setFeatureModal(null);
  };

  const handleAcceptProject = async () => {
    if (!projectId || actionBusy) return;
    setActionBusy(true);
    setActionError('');
    setActionNotice('');
    try {
      await managerPortalApi.acceptCompanyProject(projectId);
      setActionNotice('Project accepted and now active.');
      await Promise.all([loadWorkspace(), refreshPortalData(true)]);
    } catch (err) {
      setActionError(err?.response?.data?.message || err?.message || 'Could not accept project.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSubmitDelivery = async () => {
    if (!projectId || actionBusy) return;
    setActionBusy(true);
    setActionError('');
    setActionNotice('');
    try {
      await managerPortalApi.submitProjectDelivery(projectId);
      setActionNotice('Project submitted for delivery. Sales and Oversight have been notified.');
      await Promise.all([loadWorkspace(), refreshPortalData(true)]);
    } catch (err) {
      setActionError(err?.response?.data?.message || err?.message || 'Could not submit project delivery.');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="cmp-portal-scope">
        <div className="pw-page" role="status">Loading project workspace…</div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="cmp-portal-scope">
        <div className="pw-page">
          <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
            <span>{error || 'Project not found.'}</span>
            <Link to="/app/manager/portal-projects" className="btn btn-sm btn-outline-primary">
              Back to Projects
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const clientName = project.client_name || project.client_record_name || '—';
  const canManageProject = ['ADMIN', 'SUPER_ADMIN'].includes(user?.role)
    || (project.manager_id && project.manager_id === user?.id);
  const needsAcceptance = Boolean(
    canManageProject
    && project.project_type === 'COMPANY'
    && !project.manager_accepted_at
    && (project.status === 'AWAITING_MANAGER_ACCEPTANCE' || project.sales_owner_id)
  );
  const canSubmitDelivery = Boolean(
    canManageProject
    && project.status === 'READY_FOR_DELIVERY'
    && !project.delivery_submitted_at
  );

  return (
    <div className="cmp-portal-scope">
      <div className="pw-page">
        {/* Project Header */}
        <header className="pw-header">
          <div className="pw-header__top">
            <div>
              <nav className="pw-breadcrumb" aria-label="Breadcrumb">
                <Link to="/app/manager/portal-projects">Projects</Link>
                <span>/</span>
                <span>{project.name}</span>
              </nav>
              <h1 className="pw-title">{project.name}</h1>
              <p className="pw-subtitle">{project.description || 'No project description provided.'}</p>
            </div>
            <div className="d-flex gap-2 flex-wrap">
              {needsAcceptance && (
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  disabled={actionBusy}
                  onClick={handleAcceptProject}
                >
                  {actionBusy ? 'Accepting…' : 'Accept Project'}
                </button>
              )}
              {canSubmitDelivery && (
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  disabled={actionBusy}
                  onClick={handleSubmitDelivery}
                >
                  {actionBusy ? 'Submitting…' : 'Submit for Delivery'}
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setModuleModal({ mode: 'create', data: null })}
              >
                + Create Module
              </button>
              <Link to="/app/manager/portal-projects" className="btn btn-outline-secondary btn-sm">
                All Projects
              </Link>
            </div>
          </div>

          <div className="pw-meta-strip">
            <div className="pw-meta-item">
              <span className="pw-meta-label">Client</span>
              <span className="pw-meta-value">{clientName}</span>
            </div>
            <div className="pw-meta-item">
              <span className="pw-meta-label">Start Date</span>
              <span className="pw-meta-value">{fmtDate(project.start_date)}</span>
            </div>
            <div className="pw-meta-item">
              <span className="pw-meta-label">Deadline</span>
              <span className="pw-meta-value">{fmtDate(project.expected_end_date || project.due_date)}</span>
            </div>
            <div className="pw-meta-item">
              <span className="pw-meta-label">Priority</span>
              <span className="pw-meta-value">{project.priority || 'MEDIUM'}</span>
            </div>
            <div className="pw-meta-item">
              <span className="pw-meta-label">Status</span>
              <span className="pw-meta-value">{humaniseStatus(project.status)}</span>
            </div>
            <div className="pw-meta-item">
              <span className="pw-meta-label">Overall Progress</span>
              <span className="pw-meta-value">{overallProgress}%</span>
            </div>
          </div>
        </header>

        {actionNotice && (
          <div className="alert alert-success alert-dismissible fade show mb-0" role="status">
            <span>{actionNotice}</span>
            <button type="button" className="btn-close" aria-label="Dismiss" onClick={() => setActionNotice('')} />
          </div>
        )}

        {actionError && (
          <div className="alert alert-danger alert-dismissible fade show mb-0" role="alert">
            <span>{actionError}</span>
            <button type="button" className="btn-close" aria-label="Dismiss" onClick={() => setActionError('')} />
          </div>
        )}

        {needsAcceptance && (
          <div className="alert alert-warning d-flex justify-content-between align-items-center gap-3 flex-wrap mb-0" role="status">
            <div>
              <strong>Action required:</strong> This project has been assigned to you and is awaiting your acceptance to become active.
            </div>
            <button
              type="button"
              className="btn btn-success btn-sm"
              disabled={actionBusy}
              onClick={handleAcceptProject}
            >
              {actionBusy ? 'Accepting…' : 'Accept Project'}
            </button>
          </div>
        )}

        {/* Section Tabs */}
        <div className="pw-tabs" role="tablist" aria-label="Project workspace sections">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={activeTab === t.key}
              className={`pw-tab ${activeTab === t.key ? 'pw-tab--active' : ''}`}
              onClick={() => setActiveTab(t.key)}
            >
              {t.label}
              {t.key === 'modules' ? ` (${modules.length})` : ''}
              {t.key === 'features' ? ` (${features.length})` : ''}
              {t.key === 'team' ? ` (${teamMembers.length})` : ''}
              {t.key === 'tasks' ? ` (${tasks.length})` : ''}
            </button>
          ))}
        </div>

        {/* 1. Overview */}
        {activeTab === 'overview' && (
          <div className="d-flex flex-column gap-3">
            <div className="pw-kpi-grid">
              <div className="pw-kpi-card">
                <div className="pw-kpi-card__value">{modules.length}</div>
                <div className="pw-kpi-card__label">Project Modules</div>
              </div>
              <div className="pw-kpi-card">
                <div className="pw-kpi-card__value">{features.length}</div>
                <div className="pw-kpi-card__label">Module Features</div>
              </div>
              <div className="pw-kpi-card">
                <div className="pw-kpi-card__value">{teamMembers.length}</div>
                <div className="pw-kpi-card__label">Assigned Employees</div>
              </div>
              <div className="pw-kpi-card">
                <div className="pw-kpi-card__value">{overallProgress}%</div>
                <div className="pw-kpi-card__label">Module-Based Progress</div>
              </div>
            </div>

            <div className="card">
              <div className="card-header fw-bold">Module Progress Overview</div>
              <div className="card-body">
                {modules.length === 0 ? (
                  <p className="text-muted mb-0">
                    No modules created yet. Go to the Modules tab to create a module and assign it to an employee.
                  </p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {modules.map((m) => {
                      const badge = ASSIGNMENT_BADGE[m.assignment_status] || ASSIGNMENT_BADGE.UNASSIGNED;
                      return (
                        <div key={m.id} className="d-flex justify-content-between align-items-center gap-3 flex-wrap border-bottom pb-2">
                          <div>
                            <div className="fw-semibold">{m.name}</div>
                            <div className="small text-muted">
                              {m.feature_count} feature(s) · {m.assigned_to_name ? `Assigned to ${m.assigned_to_name}` : 'Unassigned'}
                            </div>
                          </div>
                          <div className="d-flex align-items-center gap-3">
                            <span className={`badge ${badge.cls}`}>{badge.label}</span>
                            <span className="fw-bold">{Math.round(Number(m.progress_percent ?? 0))}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. Modules */}
        {activeTab === 'modules' && (
          <div className="pw-module-list">
            {modules.length === 0 ? (
              <div className="card">
                <div className="card-body text-center py-4">
                  <p className="text-muted mb-3">No modules created for this project yet.</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setModuleModal({ mode: 'create', data: null })}
                  >
                    + Create First Module
                  </button>
                </div>
              </div>
            ) : (
              modules.map((mod) => {
                const badge = ASSIGNMENT_BADGE[mod.assignment_status] || ASSIGNMENT_BADGE.UNASSIGNED;
                const modFeatures = Array.isArray(mod.features) ? mod.features : [];
                return (
                  <article key={mod.id} className="pw-module-card">
                    <div className="pw-module-card__head">
                      <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <h2 className="h5 mb-0 fw-bold">{mod.name}</h2>
                          <span className="badge bg-secondary">{mod.priority}</span>
                          <span className={`badge ${badge.cls}`}>{badge.label}</span>
                        </div>
                        <p className="text-muted small mb-0 mt-1">
                          {mod.description || 'No module description provided.'}
                        </p>
                      </div>
                      <div className="d-flex gap-2 flex-wrap">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setAssigningModule(mod)}
                        >
                          {mod.assigned_to ? 'Reassign Module' : 'Assign Module'}
                        </button>
                        {mod.assignment_task_id && mod.task_status === 'UNDER_REVIEW' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => setReviewTaskId(mod.assignment_task_id)}
                          >
                            Review Submission
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm"
                          onClick={() => setModuleModal({ mode: 'edit', data: mod })}
                        >
                          Edit Module
                        </button>
                      </div>
                    </div>

                    <div className="pw-module-card__stats">
                      <div>
                        <div className="pw-meta-label">Assignment Status</div>
                        <div className="fw-semibold small">{badge.label}</div>
                      </div>
                      <div>
                        <div className="pw-meta-label">Assigned Employee</div>
                        <div className="fw-semibold small">{mod.assigned_to_name || 'Unassigned'}</div>
                      </div>
                      <div>
                        <div className="pw-meta-label">Employee Progress</div>
                        <div className="fw-semibold small">{Math.round(Number(mod.progress_percent ?? 0))}%</div>
                      </div>
                      <div>
                        <div className="pw-meta-label">Manager Approval</div>
                        <div className="fw-semibold small">{approvalLabelForModule(mod)}</div>
                      </div>
                      <div>
                        <div className="pw-meta-label">Deadline</div>
                        <div className="fw-semibold small">{fmtDate(mod.deadline)}</div>
                      </div>
                    </div>

                    <div className="pw-feature-box">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <span className="fw-semibold small">
                          Module Features ({modFeatures.length}) — assigned together as one module task
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => setFeatureModal({ mode: 'create', moduleId: mod.id, data: null })}
                        >
                          + Add Feature
                        </button>
                      </div>

                      {modFeatures.length === 0 ? (
                        <p className="text-muted small mb-0 mt-2">
                          No features added under this module yet.
                        </p>
                      ) : (
                        <div className="pw-feature-list">
                          {modFeatures.map((feat) => (
                            <div key={feat.id} className="pw-feature-item">
                              <div className="d-flex justify-content-between align-items-start gap-2">
                                <strong className="small">{feat.name}</strong>
                                <button
                                  type="button"
                                  className="btn btn-link btn-sm p-0 text-decoration-none"
                                  onClick={() =>
                                    setFeatureModal({ mode: 'edit', moduleId: mod.id, data: feat })
                                  }
                                >
                                  Edit
                                </button>
                              </div>
                              {feat.description && (
                                <div className="small text-muted mt-1">{feat.description}</div>
                              )}
                              {feat.expected_deliverables && (
                                <div className="small mt-1">
                                  <strong>Deliverables:</strong> {feat.expected_deliverables}
                                </div>
                              )}
                              <div className="small text-muted mt-1">
                                Priority: {feat.priority} · Deadline: {fmtDate(feat.deadline)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* 3. Features (grouped under parent modules, no individual assignment) */}
        {activeTab === 'features' && (
          <div className="d-flex flex-column gap-3">
            {modules.length === 0 ? (
              <div className="card">
                <div className="card-body text-muted">
                  Create a module first before adding features.
                </div>
              </div>
            ) : (
              modules.map((mod) => {
                const modFeatures = features.filter((f) => f.module_id === mod.id);
                return (
                  <div key={mod.id} className="card">
                    <div className="card-header d-flex justify-content-between align-items-center">
                      <span className="fw-bold">{mod.name} ({modFeatures.length})</span>
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        onClick={() => setFeatureModal({ mode: 'create', moduleId: mod.id, data: null })}
                      >
                        + Add Feature
                      </button>
                    </div>
                    <div className="card-body">
                      {modFeatures.length === 0 ? (
                        <p className="text-muted small mb-0">No features in this module yet.</p>
                      ) : (
                        <div className="table-responsive">
                          <table className="table table-sm align-middle mb-0">
                            <thead>
                              <tr>
                                <th>Feature</th>
                                <th>Expected Deliverables</th>
                                <th>Priority</th>
                                <th>Deadline</th>
                                <th>Status</th>
                                <th className="text-end">Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {modFeatures.map((f) => (
                                <tr key={f.id}>
                                  <td>
                                    <div className="fw-semibold">{f.name}</div>
                                    {f.description && <div className="small text-muted">{f.description}</div>}
                                  </td>
                                  <td className="small">{f.expected_deliverables || '—'}</td>
                                  <td><span className="badge bg-secondary">{f.priority}</span></td>
                                  <td className="small">{fmtDate(f.deadline)}</td>
                                  <td className="small">{f.status}</td>
                                  <td className="text-end">
                                    <button
                                      type="button"
                                      className="btn btn-outline-secondary btn-sm"
                                      onClick={() =>
                                        setFeatureModal({ mode: 'edit', moduleId: mod.id, data: f })
                                      }
                                    >
                                      Edit
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* 4. Team */}
        {activeTab === 'team' && (
          <div className="card">
            <div className="card-header fw-bold">Assigned Module Team</div>
            <div className="card-body">
              {teamMembers.length === 0 ? (
                <p className="text-muted mb-0">
                  No employees assigned to any module in this project yet.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Assigned Modules</th>
                        <th>Module Progress</th>
                      </tr>
                    </thead>
                    <tbody>
                      {teamMembers.map((tm) => (
                        <tr key={tm.userId}>
                          <td>
                            <div className="fw-semibold">{tm.name}</div>
                            {tm.email && <div className="small text-muted">{tm.email}</div>}
                          </td>
                          <td>
                            {tm.modules.map((m) => (
                              <span key={m.id} className="badge bg-primary me-1">{m.name}</span>
                            ))}
                          </td>
                          <td className="small">
                            {tm.modules.map((m) => `${m.name}: ${Math.round(Number(m.progress_percent ?? 0))}%`).join(' · ')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. Tasks */}
        {activeTab === 'tasks' && (
          <div className="card">
            <div className="card-header fw-bold">Module-Level Tasks ({tasks.length})</div>
            <div className="card-body">
              {tasks.length === 0 ? (
                <p className="text-muted mb-0">
                  No module tasks created yet. Assign a module from the Modules tab to generate its employee task.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Module / Task</th>
                        <th>Assigned To</th>
                        <th>Priority</th>
                        <th>Deadline</th>
                        <th>Progress</th>
                        <th>Status</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tasks.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <div className="fw-semibold">{t.module_name || t.description}</div>
                            {t.module_description && (
                              <div className="small text-muted">{t.module_description}</div>
                            )}
                          </td>
                          <td className="small">{t.assigned_to_name || 'Unassigned'}</td>
                          <td><span className="badge bg-secondary">{t.priority}</span></td>
                          <td className="small">{fmtDate(t.due_date)}</td>
                          <td className="fw-semibold">{Math.round(Number(t.progress_percent ?? 0))}%</td>
                          <td><span className="badge bg-info text-dark">{getDisplayTaskStatus(t)}</span></td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => setReviewTaskId(t.id)}
                            >
                              {t.status === 'UNDER_REVIEW' ? 'Review' : 'View'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 6. Activity */}
        {activeTab === 'activity' && (
          <div className="card">
            <div className="card-header fw-bold">Project Activity</div>
            <div className="card-body">
              {activities.length === 0 ? (
                <p className="text-muted mb-0">No activity recorded for this project yet.</p>
              ) : (
                <ul className="list-group list-group-flush">
                  {activities.map((a) => (
                    <li key={a.id} className="list-group-item px-0 d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <div className="fw-semibold small">{a.message}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>{a.event_type}</div>
                      </div>
                      <span className="text-muted small">{fmtDate(a.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Module Modal */}
      {moduleModal && (
        <ModuleEditorModal
          initialData={moduleModal.data}
          onSave={handleSaveModule}
          onRequestReassign={(mod) => {
            setModuleModal(null);
            setAssigningModule(mod);
          }}
          onClose={() => setModuleModal(null)}
        />
      )}

      {/* Create / Edit Feature Modal (planning only, no employee assignment) */}
      {featureModal && (
        <FeatureEditorModal
          initialData={featureModal.data}
          onSave={(form) => handleSaveFeature(featureModal.moduleId, form)}
          onClose={() => setFeatureModal(null)}
        />
      )}

      {/* Assign Module Modal */}
      {assigningModule && (
        <AssignModuleModal
          project={project}
          module={assigningModule}
          onAssigned={loadWorkspace}
          onClose={() => setAssigningModule(null)}
        />
      )}

      {/* Review Module Task Modal */}
      {reviewTaskId && (
        <TaskReviewModal
          taskId={reviewTaskId}
          onClose={async () => {
            setReviewTaskId(null);
            await loadWorkspace();
          }}
        />
      )}
    </div>
  );
}

function ModuleEditorModal({ initialData, onSave, onRequestReassign, onClose }) {
  const isEditing = Boolean(initialData);
  const { members } = useManagerPortal();
  const [name, setName] = useState(initialData?.name || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [priority, setPriority] = useState(initialData?.priority || 'MEDIUM');
  const [deadline, setDeadline] = useState(initialData?.deadline ? String(initialData.deadline).slice(0, 10) : '');
  const [status, setStatus] = useState(initialData?.status || 'PLANNING');
  const [employeeUserId, setEmployeeUserId] = useState(initialData?.assigned_to || '');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const directoryEmployees = useMemo(
    () =>
      (members || []).filter(
        (m) => m.status === 'Active' && ['EMPLOYEE', 'INTERN'].includes(String(m.role || '').toUpperCase())
      ),
    [members]
  );

  const filteredEmployees = useMemo(() => {
    const q = employeeSearch.trim().toLowerCase();
    if (!q) return directoryEmployees;
    return directoryEmployees.filter((emp) =>
      [emp.name, emp.employeeCode, emp.designation, emp.department, emp.branchName, emp.email]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [directoryEmployees, employeeSearch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Module name is required.');
      return;
    }
    if (!isEditing && !employeeUserId) {
      setError('Please select an employee to assign this module.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        priority,
        deadline: deadline || null,
        status,
        ...(!isEditing ? { employee_user_id: employeeUserId } : {})
      });
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save module.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pm-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <div className="pm-modal">
        <div className="pm-modal__head">
          <h2 className="pm-modal__title">{isEditing ? 'Edit Module' : 'Create Module'}</h2>
          <button type="button" className="pm-modal__close" onClick={onClose} disabled={saving}>&times;</button>
        </div>
        <form className="pm-modal__form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-danger py-2 px-3 small mb-0">{error}</div>}
          <div className="pm-field">
            <label className="pm-field__label" htmlFor="mod-name">Module Name *</label>
            <input id="mod-name" className="pm-field__input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="pm-field">
            <label className="pm-field__label" htmlFor="mod-desc">Description</label>
            <textarea id="mod-desc" rows={3} className="pm-field__input pm-field__textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="pm-field-row">
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="mod-priority">Priority</label>
              <select id="mod-priority" className="pm-field__input pm-field__select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="mod-deadline">Deadline</label>
              <input id="mod-deadline" type="date" className="pm-field__input" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
          </div>
          <div className="pm-field">
            <label className="pm-field__label" htmlFor="mod-status">Status</label>
            <select id="mod-status" className="pm-field__input pm-field__select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="PLANNING">Planning</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="ON_HOLD">On Hold</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          {!isEditing ? (
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="mod-employee-search">
                Assign Employee *
              </label>
              <input
                id="mod-employee-search"
                type="search"
                className="pm-field__input mb-2"
                placeholder="Search by name, employee ID, designation, department, or branch…"
                value={employeeSearch}
                onChange={(e) => setEmployeeSearch(e.target.value)}
                disabled={saving}
              />
              <select
                id="mod-employee"
                aria-label="Assign Employee"
                className="pm-field__input pm-field__select"
                value={employeeUserId}
                onChange={(e) => setEmployeeUserId(e.target.value)}
                disabled={saving}
                required
              >
                <option value="">Select an employee…</option>
                {filteredEmployees.map((emp) => {
                  const code = emp.employeeCode || '—';
                  const desig = emp.designation || emp.role || 'Employee';
                  const dept = emp.department || 'General';
                  const branch = emp.branchName || '—';
                  return (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} · {code} · {desig} · {dept} · {branch}
                    </option>
                  );
                })}
              </select>
              {filteredEmployees.length === 0 && (
                <span className="small text-warning mt-1">
                  No matching active team members found.
                </span>
              )}
            </div>
          ) : (
            <div className="p-2 rounded d-flex justify-content-between align-items-center gap-2 flex-wrap" style={{ background: 'var(--cmp-slate-50)', border: '1px solid var(--cmp-slate-200)' }}>
              <div className="small">
                <strong>Assigned Employee:</strong> {initialData?.assigned_to_name || 'Unassigned'}
              </div>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => onRequestReassign?.(initialData)}
                disabled={saving}
              >
                {initialData?.assigned_to ? 'Reassign Employee' : 'Assign Employee'}
              </button>
            </div>
          )}

          <div className="pm-modal__footer">
            <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="pm-btn pm-btn--save" disabled={saving}>
              {saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Module'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function FeatureEditorModal({ initialData, onSave, onClose }) {
  const [name, setName] = useState(initialData?.name || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [deliverables, setDeliverables] = useState(initialData?.expected_deliverables || '');
  const [priority, setPriority] = useState(initialData?.priority || 'MEDIUM');
  const [deadline, setDeadline] = useState(initialData?.deadline ? String(initialData.deadline).slice(0, 10) : '');
  const [dependencies, setDependencies] = useState(initialData?.dependencies || '');
  const [status, setStatus] = useState(initialData?.status || 'PLANNING');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Feature name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        expected_deliverables: deliverables.trim(),
        priority,
        deadline: deadline || null,
        dependencies: dependencies.trim(),
        status
      });
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save feature.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pm-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <div className="pm-modal">
        <div className="pm-modal__head">
          <h2 className="pm-modal__title">{initialData ? 'Edit Feature' : 'Add Module Feature'}</h2>
          <button type="button" className="pm-modal__close" onClick={onClose} disabled={saving}>&times;</button>
        </div>
        <form className="pm-modal__form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-danger py-2 px-3 small mb-0">{error}</div>}
          <div className="pm-field">
            <label className="pm-field__label" htmlFor="feat-name">Feature Name *</label>
            <input id="feat-name" className="pm-field__input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="pm-field">
            <label className="pm-field__label" htmlFor="feat-desc">Description</label>
            <textarea id="feat-desc" rows={2} className="pm-field__input pm-field__textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="pm-field">
            <label className="pm-field__label" htmlFor="feat-deliv">Expected Deliverables</label>
            <textarea id="feat-deliv" rows={2} className="pm-field__input pm-field__textarea" value={deliverables} onChange={(e) => setDeliverables(e.target.value)} />
          </div>
          <div className="pm-field-row">
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="feat-priority">Priority</label>
              <select id="feat-priority" className="pm-field__input pm-field__select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="feat-deadline">Deadline</label>
              <input id="feat-deadline" type="date" className="pm-field__input" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
          </div>
          <div className="pm-field-row">
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="feat-deps">Dependencies</label>
              <input id="feat-deps" className="pm-field__input" placeholder="e.g. Auth API" value={dependencies} onChange={(e) => setDependencies(e.target.value)} />
            </div>
            <div className="pm-field">
              <label className="pm-field__label" htmlFor="feat-status">Status</label>
              <select id="feat-status" className="pm-field__input pm-field__select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="PLANNING">Planning</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          </div>
          <div className="pm-modal__footer">
            <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="pm-btn pm-btn--save" disabled={saving}>
              {saving ? 'Saving…' : initialData ? 'Save Changes' : 'Add Feature'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProjectWorkspacePage;
