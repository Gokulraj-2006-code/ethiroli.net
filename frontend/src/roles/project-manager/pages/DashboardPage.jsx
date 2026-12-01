import React, { useState } from 'react';
import { useAuth } from '../../../common/hooks/useAuth.js';
import { useManagerPortal } from '../context/useManagerPortal.js';
import { OverviewCards } from '../components/dashboard/OverviewCards.jsx';
import { ProjectProgress } from '../components/dashboard/ProjectProgress.jsx';
import { RecentActivities } from '../components/dashboard/RecentActivities.jsx';
import { UpcomingTasks } from '../components/dashboard/UpcomingTasks.jsx';
import { AssignTaskModal } from '../components/tasks/AssignTaskModal.jsx';
import { TaskReviewModal } from '../components/tasks/TaskReviewModal.jsx';
import { ManagerLeaveSection } from '../components/leaves/ManagerLeaveSection.jsx';
import { ApplyLeaveModal } from '../components/leaves/ApplyLeaveModal.jsx';
import '../styles/cmp-tokens.css';
import './DashboardPage.css';

const TODAY_LABEL = new Date().toLocaleDateString('en-US', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

export function DashboardPage() {
  const { user } = useAuth();
  const { loading, error, refreshPortalData } = useManagerPortal();
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveRefreshKey, setLeaveRefreshKey] = useState(0);
  const [leaveNotice, setLeaveNotice] = useState('');
  const [reviewTaskId, setReviewTaskId] = useState(null);

  const displayName = user?.full_name || user?.email?.split('@')[0] || 'Manager';
  const greeting = `Welcome back, ${displayName}!`;

  return (
    <div className="cmp-portal-scope">
      <div className="dash-page">
        {/* Welcome section */}
        <section className="dash-welcome" aria-labelledby="dash-welcome-title">
          <div className="dash-welcome__copy">
            <h2 id="dash-welcome-title" className="dash-welcome__heading">{greeting}</h2>
            <p className="dash-welcome__sub">
              Here is what&rsquo;s happening with your projects and assigned tasks today.
            </p>
          </div>
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <span className="dash-welcome__date" aria-label="Today's date">
              {TODAY_LABEL}
            </span>
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => setShowLeaveModal(true)}
            >
              Apply for Leave
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowAssignModal(true)}
            >
              + Assign Task
            </button>
          </div>
        </section>

        {leaveNotice && (
          <div className="alert alert-success alert-dismissible fade show mb-3" role="status">
            <span>{leaveNotice}</span>
            <button type="button" className="btn-close" aria-label="Dismiss" onClick={() => setLeaveNotice('')} />
          </div>
        )}

        {error && (
          <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => refreshPortalData()}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-4 text-secondary" role="status">Loading Manager Portal data…</div>
        ) : (
          <>
            <OverviewCards />

            <div className="dash-middle-row">
              <ProjectProgress />
              <RecentActivities />
            </div>

            <UpcomingTasks onSelectTask={(id) => setReviewTaskId(id)} />

            <ManagerLeaveSection
              refreshKey={leaveRefreshKey}
              onApplyLeave={() => setShowLeaveModal(true)}
            />
          </>
        )}
      </div>

      {showAssignModal && (
        <AssignTaskModal onClose={() => setShowAssignModal(false)} />
      )}
      {showLeaveModal && (
        <ApplyLeaveModal
          onClose={() => setShowLeaveModal(false)}
          onSuccess={() => {
            setShowLeaveModal(false);
            setLeaveNotice('Leave request submitted to HR for approval.');
            setLeaveRefreshKey((k) => k + 1);
          }}
        />
      )}
      {reviewTaskId && (
        <TaskReviewModal taskId={reviewTaskId} onClose={() => setReviewTaskId(null)} />
      )}
    </div>
  );
}

export default DashboardPage;
