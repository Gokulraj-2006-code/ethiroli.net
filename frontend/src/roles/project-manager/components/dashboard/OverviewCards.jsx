import React from 'react';
import { useManagerPortal } from '../../context/useManagerPortal.js';
import './OverviewCards.css';

export function OverviewCards() {
  const { projects, tasks } = useManagerPortal();

  const totalProjects = projects.length;
  const activeProjects = projects.filter((p) => p.status === 'In Progress' || p.status === 'Planning').length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const underReviewCount = tasks.filter((t) => t.status === 'UNDER_REVIEW').length;
  const completionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const cards = [
    {
      id: 'total-projects',
      label: 'Total Projects',
      value: totalProjects,
      support: totalProjects ? `${activeProjects} active` : 'No projects assigned yet',
      colorClass: 'oc-card--blue',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 7h20M5 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2M6 7v13h12V7" />
        </svg>
      ),
    },
    {
      id: 'active-projects',
      label: 'Active Projects',
      value: activeProjects,
      support: `${projects.filter((p) => p.status === 'Completed').length} completed`,
      colorClass: 'oc-card--navy',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
    {
      id: 'total-tasks',
      label: 'Total Tasks',
      value: totalTasks,
      support: `${underReviewCount} awaiting review`,
      colorClass: 'oc-card--indigo',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      ),
    },
    {
      id: 'completed-tasks',
      label: 'Completed Tasks',
      value: completedTasks,
      support: `${completionPct}% completion rate`,
      colorClass: 'oc-card--green',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 12l3 3 5-5" />
        </svg>
      ),
    },
  ];

  return (
    <section className="oc-section" aria-labelledby="oc-section-title">
      <h2 id="oc-section-title" className="oc-section-title sr-only">Overview metrics</h2>
      <ul className="oc-grid" role="list">
        {cards.map((card) => (
          <li key={card.id} className={`oc-card ${card.colorClass}`} aria-label={`${card.label}: ${card.value}`}>
            <div className="oc-card__icon-wrap" aria-hidden="true">
              {card.icon}
            </div>
            <div className="oc-card__body">
              <span className="oc-card__value">{card.value}</span>
              <span className="oc-card__label">{card.label}</span>
            </div>
            <span className="oc-card__support">{card.support}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
