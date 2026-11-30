import React from 'react';
import { useManagerPortal } from '../../context/useManagerPortal.js';
import './ProjectSummaryCards.css';

export function ProjectSummaryCards() {
  const { projects } = useManagerPortal();

  const total = projects.length;
  const active = projects.filter((p) => p.status === 'In Progress' || p.status === 'Planning').length;
  const completed = projects.filter((p) => p.status === 'Completed').length;
  const onHold = projects.filter((p) => p.status === 'On Hold').length;

  const cards = [
    {
      id: 'psc-total',
      label: 'Total Projects',
      value: total,
      support: 'Assigned company projects',
      colorClass: 'psc-card--blue',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 7h20M5 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2M6 7v13h12V7" />
        </svg>
      ),
    },
    {
      id: 'psc-active',
      label: 'Active Projects',
      value: active,
      support: 'In progress or planning',
      colorClass: 'psc-card--navy',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
    {
      id: 'psc-completed',
      label: 'Completed',
      value: completed,
      support: 'Delivered projects',
      colorClass: 'psc-card--green',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 12l3 3 5-5" />
        </svg>
      ),
    },
    {
      id: 'psc-hold',
      label: 'On Hold',
      value: onHold,
      support: 'Paused or awaiting input',
      colorClass: 'psc-card--amber',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="10" y1="15" x2="10" y2="9" />
          <line x1="14" y1="15" x2="14" y2="9" />
        </svg>
      ),
    },
  ];

  return (
    <section className="psc-section" aria-labelledby="psc-title">
      <h2 id="psc-title" className="sr-only">Project summary</h2>
      <ul className="psc-grid" role="list">
        {cards.map((card) => (
          <li
            key={card.id}
            className={`psc-card ${card.colorClass}`}
            aria-label={`${card.label}: ${card.value}`}
          >
            <div className="psc-card__icon-wrap" aria-hidden="true">
              {card.icon}
            </div>
            <div className="psc-card__body">
              <span className="psc-card__value">{card.value}</span>
              <span className="psc-card__label">{card.label}</span>
            </div>
            <span className="psc-card__support">{card.support}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
