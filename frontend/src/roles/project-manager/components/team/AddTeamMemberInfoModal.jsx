import React, { useEffect, useRef } from 'react';
import '../projects/ProjectModal.css';

export function AddTeamMemberInfoModal({ onRefresh, onClose }) {
  const backdropRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => closeRef.current?.focus(), 50);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      className="pm-backdrop"
      ref={backdropRef}
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="atmi-title"
    >
      <div className="pm-modal">
        <div className="pm-modal__head">
          <h2 id="atmi-title" className="pm-modal__title">Add Team Member</h2>
          <button
            type="button"
            ref={closeRef}
            className="pm-modal__close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="pm-modal__body d-flex flex-column gap-3">
          <div className="alert alert-info mb-0" role="status">
            <strong>HR-Managed Employee Onboarding</strong>
            <p className="mb-0 mt-1 small">
              New employees and official employee records are created exclusively by HR through
              Ethiroli&rsquo;s HR Employee Management workflow (<code>/app/hr/employees</code>).
              Project Managers cannot directly create employee accounts.
            </p>
          </div>

          <div className="p-3 rounded-3 bg-light border small">
            <div className="fw-semibold mb-1">How to add a team member to your scope:</div>
            <ol className="mb-0 ps-3">
              <li>Ask your HR administrator to create the employee in the HR Portal.</li>
              <li>Ensure HR assigns the employee to your authorized branch/department scope.</li>
              <li>Click <strong>Refresh Directory</strong> below to load the new employee here.</li>
            </ol>
          </div>
        </div>

        <div className="pm-modal__footer">
          <button
            type="button"
            className="pm-btn pm-btn--save"
            onClick={() => {
              if (onRefresh) onRefresh();
              onClose();
            }}
          >
            Refresh Directory
          </button>
          <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
