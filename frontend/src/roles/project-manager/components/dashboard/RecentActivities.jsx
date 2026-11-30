import React, { useMemo } from 'react';
import { useManagerPortal } from '../../context/useManagerPortal.js';
import './RecentActivities.css';

function fmtTime(val) {
  if (!val) return '';
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });
}

export function RecentActivities() {
  const { tasks } = useManagerPortal();

  const activities = useMemo(() => {
    const items = [];
    for (const t of tasks) {
      if (t.reviewed_at) {
        items.push({
          id: `rev-${t.id}`,
          text: `Task "${t.description}" was ${t.status === 'COMPLETED' ? 'approved' : 'returned for changes'}.`,
          actor: t.reviewed_by_name || 'Manager',
          time: fmtTime(t.reviewed_at),
          ts: new Date(t.reviewed_at).getTime(),
          colorClass: t.status === 'COMPLETED' ? 'ra-dot--green' : 'ra-dot--navy',
        });
      } else if (t.submitted_at) {
        items.push({
          id: `sub-${t.id}`,
          text: `Task "${t.description}" was submitted for review.`,
          actor: t.assigned_to_name || 'Employee',
          time: fmtTime(t.submitted_at),
          ts: new Date(t.submitted_at).getTime(),
          colorClass: 'ra-dot--indigo',
        });
      } else {
        items.push({
          id: `cre-${t.id}`,
          text: `Task "${t.description}" assigned to ${t.assigned_to_name || 'team member'}.`,
          actor: t.created_by_name || 'Manager',
          time: fmtTime(t.created_at),
          ts: t.created_at ? new Date(t.created_at).getTime() : 0,
          colorClass: 'ra-dot--blue',
        });
      }
    }
    return items.sort((a, b) => b.ts - a.ts).slice(0, 6);
  }, [tasks]);

  return (
    <section className="ra-section" aria-labelledby="ra-section-title">
      <div className="ra-section-header">
        <h2 id="ra-section-title" className="ra-section-title">Recent Activities</h2>
        <span className="ra-sample-badge">Live data</span>
      </div>
      {activities.length === 0 ? (
        <p className="text-secondary small mb-0">No task activity recorded yet. Assign a task to get started.</p>
      ) : (
        <ul className="ra-list" role="list">
          {activities.map((activity, index) => (
            <li key={activity.id} className="ra-item">
              <div className="ra-timeline">
                <span className={`ra-dot ${activity.colorClass}`} aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="8" />
                  </svg>
                </span>
                {index < activities.length - 1 && <span className="ra-line" aria-hidden="true" />}
              </div>
              <div className="ra-content">
                <p className="ra-text">{activity.text}</p>
                <div className="ra-meta">
                  <span className="ra-actor">{activity.actor}</span>
                  {activity.time && (
                    <>
                      <span className="ra-sep" aria-hidden="true">·</span>
                      <span className="ra-time">{activity.time}</span>
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
