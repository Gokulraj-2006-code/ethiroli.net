import React, { useState } from 'react';
import { ProjectSummaryCards } from '../components/projects/ProjectSummaryCards.jsx';
import { ProjectFilters } from '../components/projects/ProjectFilters.jsx';
import { ProjectTable } from '../components/projects/ProjectTable.jsx';
import { ProjectCard } from '../components/projects/ProjectCard.jsx';
import { ProjectDetailsModal } from '../components/projects/ProjectDetailsModal.jsx';
import { CreateProjectModal } from '../components/projects/CreateProjectModal.jsx';
import { AssignTaskModal } from '../components/tasks/AssignTaskModal.jsx';
import { useManagerPortal } from '../context/useManagerPortal.js';
import '../styles/cmp-tokens.css';
import './ProjectsPage.css';

export function PortalProjects() {
  const { projects, loading, error, refreshPortalData, createProject } = useManagerPortal();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [showAssignTask, setShowAssignTask] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);

  const filtered = projects.filter((p) => {
    const matchSearch =
      search.trim() === '' ||
      p.name.toLowerCase().includes(search.trim().toLowerCase());
    const matchStatus = statusFilter === 'All' || p.status === statusFilter;
    const matchPriority = priorityFilter === 'All' || p.priority === priorityFilter;
    return matchSearch && matchStatus && matchPriority;
  });

  function handleClearFilters() {
    setSearch('');
    setStatusFilter('All');
    setPriorityFilter('All');
  }

  return (
    <div className="cmp-portal-scope">
      <div className="proj-page">
        <header className="proj-page__header">
          <div className="proj-page__header-text">
            <nav className="proj-page__breadcrumb" aria-label="Breadcrumb">
              <span>Home</span>
              <span className="proj-page__breadcrumb-sep" aria-hidden="true">/</span>
              <span className="proj-page__breadcrumb-current" aria-current="page">Projects</span>
            </nav>
            <h1 className="proj-page__title">Projects</h1>
            <p className="proj-page__subtitle">
              Manage, track and assign work across your company projects.
            </p>
          </div>
          <div className="proj-page__actions">
            <button
              type="button"
              className="proj-page__create-btn"
              onClick={() => setShowCreateProject(true)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Create Project
            </button>
            <button
              type="button"
              className="proj-page__create-btn proj-page__create-btn--secondary"
              onClick={() => setShowAssignTask(true)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Assign Task
            </button>
          </div>
        </header>

        {error && (
          <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => refreshPortalData()}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-4 text-secondary" role="status">Loading projects…</div>
        ) : (
          <>
            <ProjectSummaryCards />

            <ProjectFilters
              search={search}
              statusFilter={statusFilter}
              priorityFilter={priorityFilter}
              onSearchChange={setSearch}
              onStatusChange={setStatusFilter}
              onPriorityChange={setPriorityFilter}
              onClearFilters={handleClearFilters}
            />

            <p className="proj-page__count" role="status" aria-live="polite">
              Showing <strong>{filtered.length}</strong> of <strong>{projects.length}</strong> projects
              <span className="proj-page__sample-badge">Live data</span>
            </p>

            <div className="proj-page__table-view">
              <ProjectTable projects={filtered} onViewDetails={(p) => setSelectedProject(p)} />
            </div>

            {filtered.length > 0 ? (
              <ul className="proj-page__card-grid" role="list">
                {filtered.map((p) => (
                  <li key={p.id}>
                    <ProjectCard project={p} onViewDetails={(proj) => setSelectedProject(proj)} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="proj-page__card-empty" role="status">
                <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 7h20M5 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2M6 7v13h12V7" />
                </svg>
                <p>No company projects found.</p>
              </div>
            )}
          </>
        )}
      </div>

      {showCreateProject && (
        <CreateProjectModal
          onSave={createProject}
          onClose={() => setShowCreateProject(false)}
        />
      )}
      {showAssignTask && (
        <AssignTaskModal onClose={() => setShowAssignTask(false)} />
      )}
      <ProjectDetailsModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}

export default PortalProjects;
