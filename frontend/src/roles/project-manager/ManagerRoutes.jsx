import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import '../employee/styles/employee-portal.css';
import { ManagerPortalProvider } from './context/ManagerPortalContext.jsx';
import { TaskReviewModal } from './components/tasks/TaskReviewModal.jsx';

const ManagerDashboard = lazy(() => import('./pages/Dashboard.jsx'));
const ManagerPortalDashboard = lazy(() => import('./pages/DashboardPage.jsx'));
const ManagerWorkspace = lazy(() => import('./pages/Workspace.jsx'));
const ManagerCompanyProjects = lazy(() => import('./pages/CompanyProjects.jsx'));
const ManagerPortalProjects = lazy(() => import('./pages/PortalProjects.jsx'));
const ProjectWorkspacePage = lazy(() => import('./pages/ProjectWorkspacePage.jsx'));
const ManagerPortalModules = lazy(() => import('./pages/ProjectModulesPage.jsx'));
const ManagerPortalFeatures = lazy(() => import('./pages/ProjectFeaturesPage.jsx'));
const ManagerPortalTeam = lazy(() => import('./pages/TeamMembersPage.jsx'));
const ManagerPortalReports = lazy(() => import('./pages/ReportsPage.jsx'));
const ManagerPortalSettings = lazy(() => import('./pages/SettingsPage.jsx'));
const ManagerTodos = lazy(() => import('./pages/Todos.jsx'));
const ManagerProfile = lazy(() => import('./pages/Profile.jsx'));
const ManagerAttendance = lazy(() => import('./pages/Attendance.jsx'));
const ManagerLeaves = lazy(() => import('./pages/Leaves.jsx'));
const ManagerTeamAttendance = lazy(() => import('./pages/TeamAttendancePage.jsx'));
const ManagerCalendar = lazy(() => import('./pages/Calendar.jsx'));
const ManagerMessages = lazy(() => import('./pages/Messages.jsx'));

function ManagerTaskDeepLink() {
  const { id } = useParams();
  const navigate = useNavigate();
  return (
    <>
      <ManagerPortalProjects />
      {id && (
        <TaskReviewModal
          taskId={id}
          onClose={() => navigate('/app/manager/portal-projects', { replace: true })}
        />
      )}
    </>
  );
}

export default function ManagerRoutes() {
  return (
    <ManagerPortalProvider>
      <Suspense fallback={<div className="p-4" role="status">Loading Manager workspace…</div>}>
        <Routes>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<ManagerPortalDashboard />} />
          <Route path="portal-dashboard" element={<Navigate to="/app/manager/dashboard" replace />} />
          <Route path="legacy-dashboard" element={<ManagerDashboard />} />
          <Route path="workspace" element={<ManagerWorkspace />} />
          <Route path="projects" element={<ManagerCompanyProjects />} />
          <Route path="portal-projects" element={<ManagerPortalProjects />} />
          <Route path="projects/:projectId" element={<ProjectWorkspacePage />} />
          <Route path="portal-projects/:projectId/modules" element={<ManagerPortalModules />} />
          <Route path="portal-projects/:projectId/features" element={<ManagerPortalFeatures />} />
          <Route path="portal-team" element={<ManagerPortalTeam />} />
          <Route path="portal-reports" element={<ManagerPortalReports />} />
          <Route path="portal-settings" element={<ManagerPortalSettings />} />
          <Route path="tasks/:id" element={<ManagerTaskDeepLink />} />
          <Route path="todos" element={<ManagerTodos />} />
          <Route path="profile" element={<ManagerProfile />} />
          <Route path="messages" element={<ManagerMessages />} />
          <Route path="attendance" element={<ManagerAttendance />} />
          <Route path="leaves" element={<ManagerLeaves />} />
          <Route path="team-attendance" element={<ManagerTeamAttendance />} />
          <Route path="calendar" element={<ManagerCalendar />} />
          <Route path="*" element={<Navigate to="/app/manager/dashboard" replace />} />
        </Routes>
      </Suspense>
    </ManagerPortalProvider>
  );
}
