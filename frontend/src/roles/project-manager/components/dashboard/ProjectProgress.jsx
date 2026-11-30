import React from 'react';
import { useManagerPortal } from '../../context/useManagerPortal.js';
import './ProjectProgress.css';

const STATUS_CLASS = {
  Completed: 'pp-status--green',
  'In Progress': 'pp-status--blue',
  Planning: 'pp-status--indigo',
  'On Hold': 'pp-status--indigo',
};

export function ProjectProgress() {
  const { projects } = useManagerPortal();
  const topProjects = projects.slice(0, 5);

  return (
    <section className="pp-section" aria-labelledby="pp-section-title">
      <div className="pp-section-header">
        <h2 id="pp-section-title" className="pp-section-title">Project Progress</h2>
        <span className="pp-sample-badge">Live data</span>
      </div>
      {topProjects.length === 0 ? (
        <p className="text-secondary small mb-0">No company projects assigned yet.</p>
      ) : (
        <div className="pp-list">
          {topProjects.map((project) => (
            <div key={project.id} className="pp-item" aria-label={`${project.name}: ${project.progress}% complete`}>
              <div className="pp-item-header">
                <div className="pp-item-info">
                  <span className="pp-item-name">{project.name}</span>
                  <span className="pp-item-team">{project.manager}</span>
                </div>
                <div className="pp-item-meta">
                  <span className={`pp-status ${STATUS_CLASS[project.status] || 'pp-status--blue'}`}>
                    {project.status}
                  </span>
                  <span className="pp-item-due">
                    {project.dueDate ? `Due ${project.dueDate}` : 'No due date'}
                  </span>
                </div>
              </div>
              <div className="pp-bar-wrap" role="progressbar" aria-valuenow={project.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${project.percent}% complete`}>
                <div className="pp-bar-fill" style={{ width: `${project.progress}%` }} />
              </div>
              <div className="pp-bar-label">
                <span>{project.progress}% complete</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
