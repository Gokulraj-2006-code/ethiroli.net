import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import RouteLoader from '../../common/components/RouteLoader/RouteLoader.jsx';
import ConfirmProvider from '../../common/components/ConfirmDialog/ConfirmContext';
import './styles/employee-portal.css';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Tasks = lazy(() => import('./pages/Tasks.jsx'));
const Attendance = lazy(() => import('./pages/Attendance.jsx'));
const Leaves = lazy(() => import('./pages/Leaves.jsx'));
const Documents = lazy(() => import('./pages/Documents.jsx'));
const Payslips = lazy(() => import('./pages/Payslips.jsx'));
const Notifications = lazy(() => import('./pages/Notifications.jsx'));
const Messages = lazy(() => import('./pages/Messages.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));

export default function EmployeeRoutes() {
  return (
    <ConfirmProvider>
      <div className="emp-portal">
        <Suspense fallback={<RouteLoader label="Loading Employee Portal…" />}>
          <Routes>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="tasks/:id" element={<Tasks />} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="leave-calendar" element={<Leaves defaultTab="leaves" />} />
            <Route path="leaves" element={<Leaves defaultTab="leaves" />} />
            <Route path="calendar" element={<Leaves defaultTab="calendar" />} />
            <Route path="documents" element={<Documents />} />
            <Route path="payslips" element={<Payslips />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="messages" element={<Messages />} />
            <Route path="profile" element={<Profile />} />
            <Route path="*" element={<Navigate to="/app/employee/dashboard" replace />} />
          </Routes>
        </Suspense>
      </div>
    </ConfirmProvider>
  );
}
