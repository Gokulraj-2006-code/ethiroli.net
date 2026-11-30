import React from 'react';
import { useManagerPortal } from '../../context/useManagerPortal.js';
import { getDisplayTaskStatus } from '../../services/managerPortalApi.js';
import './UpcomingTasks.css';

const PRIORITY_CLASS = {
  CRITICAL: 'ut-priority--high',
  HIGH: 'ut-priority--high',
  MEDIUM: 'ut-priority--medium',
  LOW: 'ut-priority--low',
};

const STATUS_CLASS = {
  UNDER_REVIEW: 'ut-status--blue',
  IN_PROGRESS: 'ut-status--blue',
  COMPLETED: 'ut-status--blue',
  PENDING: 'ut-status--slate',
  BLOCKED: 'ut-status--slate',
  CANCELLED: 'ut-status--slate',
};

function fmtDue(val) {
  if (!val) return '—';
  const raw = String(val).slice(0, 10);
  const [y, m, d] = raw.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (!months[parseInt(m, 10) - 1]) return raw;
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`;
}

export function UpcomingTasks({ onSelectTask }) {
  const { tasks } = useManagerPortal();

  return (
    <section className="ut-section" aria-labelledby="ut-section-title">
      <div className="ut-section-header">
        <h2 id="ut-section-title" className="ut-section-title">Assigned Tasks &amp; Submissions</h2>
        <span className="ut-sample-badge">{tasks.length} total</span>
      </div>
      {tasks.length === 0 ? (
        <p className="text-secondary small mb-0">
          No tasks assigned yet. Click <strong>Assign Task</strong> above to create and assign a task.
        </p>
      ) : (
        <div className="ut-table-wrap" role="region" aria-label="Assigned tasks table" tabIndex={0}>
          <table className="ut-table">
            <thead>
              <tr>
                <th scope="col">Task</th>
                <th scope="col">Project / Feature</th>
                <th scope="col">Assignee</th>
                <th scope="col">Due</th>
                <th scope="col">Priority</th>
                <th scope="col">Progress</th>
                <th scope="col">Status</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => {
                const progress = Math.round(Number(task.progress_percent ?? 0));
                const displayStatus = getDisplayTaskStatus(task);
                return (
                  <tr key={task.id}>
                    <td className="ut-task-name">{task.description}</td>
                    <td className="ut-project-name">
                      {task.project_name || task.feature_name || 'General'}
                    </td>
                    <td>{task.assigned_to_name || 'Unassigned'}</td>
                    <td className="ut-due">{fmtDue(task.due_date)}</td>
                    <td>
                      <span className={`ut-priority ${PRIORITY_CLASS[task.priority] || 'ut-priority--medium'}`}>
                        {task.priority}
                      </span>
                    </td>
                    <td>{progress}%</td>
                    <td>
                      <span className={`ut-status ${STATUS_CLASS[task.status] || 'ut-status--slate'}`}>
                        {displayStatus}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => onSelectTask && onSelectTask(task.id)}
                      >
                        {task.status === 'UNDER_REVIEW' ? 'Review' : 'Details'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
