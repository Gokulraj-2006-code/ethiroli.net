import { Link } from 'react-router-dom';
import AdminPage from '../../../common/components/AdminPage/AdminPage.jsx';
import SelfAttendancePanel, { selfAttendanceApi } from '../../../common/components/Attendance/SelfAttendancePanel.jsx';

export default function ManagerAttendance() {
  return (
    <div className="emp-portal">
      <AdminPage
        title="My Attendance"
        subtitle="Your live punch clock, monthly summary, and personal attendance history."
      >
        <SelfAttendancePanel api={selfAttendanceApi} embedded />
        <div className="emp-attendance-note card shadow-sm mt-3">
          <div className="card-body d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h2 className="h6 mb-1">Authorized Team Attendance</h2>
              <p className="mb-0 text-secondary small">
                View attendance records for employees within your authorized branch and department scope.
              </p>
            </div>
            <Link to="/app/manager/team-attendance" className="btn btn-outline-primary btn-sm">
              Open Team Attendance
            </Link>
          </div>
        </div>
      </AdminPage>
    </div>
  );
}
