import React from 'react';
import AdminPage from '../../../common/components/AdminPage/AdminPage.jsx';
import TeamAttendanceCalendar from '../../../common/components/Attendance/TeamAttendanceCalendar.jsx';

export default function TeamAttendancePage() {
  return (
    <div className="emp-portal">
      <AdminPage
        title="Team Attendance"
        subtitle="Daily and monthly attendance for employees within your authorized branch and department scope."
      >
        <TeamAttendanceCalendar />
      </AdminPage>
    </div>
  );
}
