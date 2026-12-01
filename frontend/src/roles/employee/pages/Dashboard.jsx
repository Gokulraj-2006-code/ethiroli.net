import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import AdminPage from '../../../common/components/AdminPage/AdminPage.jsx';
import employeePortalApi from '../../../services/api/employeePortalApi.js';
import axiosInstance from '../../../services/api/axiosInstance.js';
import { useAuth } from '../../../common/hooks/useAuth.js';
import {
  formatClock,
  formatDuration,
  openSessionElapsedSeconds,
  liveWorkedMinutes,
  punchStatusLabel,
  punchStatusClass,
} from '../utils/attendanceFormat.js';

export default function Dashboard() {
  const { user } = useAuth();
  const isIntern = user?.role === 'INTERN';
  const displayName = user?.full_name || (isIntern ? 'Intern' : 'Employee');
  const [data, setData] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [bellNotifications, setBellNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [punching, setPunching] = useState(false);
  const [punchMsg, setPunchMsg] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [fetchedAt, setFetchedAt] = useState(null);

  const fetchOverview = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [overviewRes, tasksRes, bellRes] = await Promise.allSettled([
        employeePortalApi.getDashboardOverview(),
        employeePortalApi.getTasks(),
        axiosInstance.get('/v1/bell-notifications', { params: { limit: 5 } }),
      ]);
      if (overviewRes.status === 'rejected') throw overviewRes.reason;
      const overview = overviewRes.value?.data || overviewRes.value;
      setData(overview);
      setFetchedAt(Date.now());

      if (tasksRes.status === 'fulfilled') {
        const list = Array.isArray(tasksRes.value?.data)
          ? tasksRes.value.data
          : (Array.isArray(tasksRes.value) ? tasksRes.value : []);
        setTasks(list);
      }
      if (bellRes.status === 'fulfilled') {
        const bellData = bellRes.value?.data?.data ?? bellRes.value?.data ?? bellRes.value;
        setBellNotifications(Array.isArray(bellData?.notifications) ? bellData.notifications : []);
      }
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load dashboard overview');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    const refresh = () => fetchOverview(true);
    window.addEventListener('ethiroli:task-event', refresh);
    window.addEventListener('ethiroli:socket-reconnected', refresh);
    return () => {
      window.removeEventListener('ethiroli:task-event', refresh);
      window.removeEventListener('ethiroli:socket-reconnected', refresh);
    };
  }, [fetchOverview]);

  // Same attendance source as the Attendance page, so both always agree.
  const todayAttendance = data?.todayAttendance || data?.attendance || null;
  const isCheckedIn = Boolean(todayAttendance?.is_punched_in);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds(openSessionElapsedSeconds(todayAttendance));
    }, 1000);
    return () => clearInterval(timer);
  }, [todayAttendance]);

  const handlePunchIn = async () => {
    setPunching(true);
    setPunchMsg('');
    setError(null);
    try {
      await employeePortalApi.punchAttendance('CHECK_IN');
      setPunchMsg('Punched in successfully!');
      await fetchOverview();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to punch in');
    } finally {
      setPunching(false);
    }
  };

  // Punch Out only fires after the employee confirms in the modal.
  const handleConfirmPunchOut = async () => {
    if (punching) return;
    setPunching(true);
    setConfirmError('');
    try {
      await employeePortalApi.punchAttendance('CHECK_OUT');
      setShowConfirm(false);
      setPunchMsg('Punched out successfully!');
      await fetchOverview();
    } catch (err) {
      setConfirmError(err.response?.data?.message || err.message || 'Punch out failed. Please try again.');
    } finally {
      setPunching(false);
    }
  };

  const leaveBalances = data?.leaveBalances || [];
  const taskSource = useMemo(
    () => (tasks.length > 0 ? tasks : (data?.upcomingTasks || [])),
    [tasks, data?.upcomingTasks]
  );
  const pendingCount = useMemo(
    () => taskSource.filter((t) => t.status === 'PENDING').length,
    [taskSource]
  );
  const inProgressCount = useMemo(
    () => taskSource.filter((t) => t.status === 'IN_PROGRESS').length,
    [taskSource]
  );
  const upcomingDeadlines = useMemo(
    () => [...taskSource]
      .filter((t) => !['COMPLETED', 'CANCELLED'].includes(t.status))
      .sort((a, b) => String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')))
      .slice(0, 5),
    [taskSource]
  );

  return (
    <AdminPage
      title={`Welcome back, ${displayName}`}
      subtitle={data?.employee?.designation ? `${data.employee.designation} · Daily overview` : 'Your daily attendance, tasks, and updates'}
      loading={loading}
      error={error}
      onRetry={() => fetchOverview()}
      actions={null}
    >
      {punchMsg && (
        <div className="alert alert-success alert-dismissible fade show d-flex align-items-center mb-3" role="alert">
          <i className="bi bi-check-circle-fill me-2 fs-5"></i>
          <div>{punchMsg}</div>
          <button type="button" className="btn-close" onClick={() => setPunchMsg('')}></button>
        </div>
      )}

      {/* Row 1: Compact KPI Summary Cards */}
      <div className="row g-3 mb-4">
        {/* Today's Attendance */}
        <div className="col-sm-6 col-xl-3">
          <div className="card border shadow-sm h-100 p-3 bg-white">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-muted small text-uppercase fw-semibold">Today&apos;s Attendance</span>
              <span className={`badge ${punchStatusClass(todayAttendance)}`}>
                {punchStatusLabel(todayAttendance)}
              </span>
            </div>
            <div className="d-flex justify-content-between align-items-baseline mb-1">
              <span className="fs-4 fw-bold text-dark">
                {formatDuration(liveWorkedMinutes(todayAttendance, fetchedAt))}
              </span>
              <small className="text-muted">
                {(todayAttendance?.session_count ?? 0)} session{(todayAttendance?.session_count ?? 0) === 1 ? '' : 's'}
              </small>
            </div>
            <div className="text-muted small mb-2">
              {isCheckedIn
                ? `Since ${formatClock(todayAttendance?.current_session?.check_in_time)}`
                : (todayAttendance?.session_count ? 'All sessions complete' : 'Not punched in yet')}
            </div>
            <div className="mt-auto">
              {!isCheckedIn ? (
                <button
                  className="btn btn-sm btn-primary w-100"
                  disabled={punching}
                  onClick={handlePunchIn}
                >
                  {punching ? 'Punching In...' : 'Punch In'}
                </button>
              ) : (
                <button
                  className="btn btn-sm btn-outline-danger w-100"
                  disabled={punching}
                  onClick={() => { setConfirmError(''); setShowConfirm(true); }}
                >
                  Punch Out
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Pending Tasks */}
        <div className="col-sm-6 col-xl-3">
          <div className="card border shadow-sm h-100 p-3 bg-white">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-muted small text-uppercase fw-semibold">Pending Tasks</span>
              <i className="bi bi-hourglass-split text-warning fs-5"></i>
            </div>
            <div className="fs-3 fw-bold text-dark mb-1">{pendingCount}</div>
            <div className="text-muted small mb-2">Awaiting start</div>
            <div className="mt-auto pt-2 border-top">
              <Link to="/app/employee/tasks" className="text-primary text-decoration-none small fw-semibold">
                Open My Tasks &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Tasks In Progress */}
        <div className="col-sm-6 col-xl-3">
          <div className="card border shadow-sm h-100 p-3 bg-white">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-muted small text-uppercase fw-semibold">In Progress</span>
              <i className="bi bi-play-circle text-primary fs-5"></i>
            </div>
            <div className="fs-3 fw-bold text-dark mb-1">{inProgressCount}</div>
            <div className="text-muted small mb-2">Active deliverables</div>
            <div className="mt-auto pt-2 border-top">
              <Link to="/app/employee/tasks" className="text-primary text-decoration-none small fw-semibold">
                Update progress &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Leave Balance */}
        <div className="col-sm-6 col-xl-3">
          <div className="card border shadow-sm h-100 p-3 bg-white">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-muted small text-uppercase fw-semibold">Leave Balance</span>
              <i className="bi bi-calendar-check text-success fs-5"></i>
            </div>
            <div className="d-flex justify-content-between align-items-baseline mb-2">
              {leaveBalances.length ? leaveBalances.slice(0, 3).map((b) => (
                <div key={b.leave_type} className="text-center">
                  <div className="fw-bold text-dark fs-5">{b.balance ?? b.total_credited}</div>
                  <small className="text-muted" style={{ fontSize: '0.7rem' }}>{b.leave_type}</small>
                </div>
              )) : <span className="text-muted small">No balance configured</span>}
            </div>
            <div className="mt-auto pt-2 border-top">
              <Link to="/app/employee/leave-calendar" className="text-primary text-decoration-none small fw-semibold">
                Leave &amp; Calendar &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Upcoming Deadlines & Recent Notifications */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card border shadow-sm h-100 bg-white">
            <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
              <h6 className="mb-0 fw-bold">Upcoming Deadlines</h6>
              <Link to="/app/employee/tasks" className="small text-primary text-decoration-none">
                View all
              </Link>
            </div>
            <div className="card-body p-3">
              {upcomingDeadlines.length === 0 ? (
                <div className="text-center py-4 text-muted small">No upcoming task deadlines.</div>
              ) : (
                <div className="list-group list-group-flush">
                  {upcomingDeadlines.map((t) => (
                    <Link
                      key={t.id}
                      to={`/app/employee/tasks/${t.id}`}
                      className="list-group-item list-group-item-action px-0 py-2 d-flex justify-content-between align-items-center"
                    >
                      <div className="pe-2">
                        <div className="fw-semibold text-dark small">{t.description}</div>
                        <small className="text-muted">
                          Due: {t.due_date ? String(t.due_date).slice(0, 10) : 'No deadline'}
                        </small>
                      </div>
                      <span className={`badge ${t.status === 'IN_PROGRESS' ? 'bg-primary' : t.status === 'UNDER_REVIEW' ? 'bg-info text-dark' : 'bg-warning text-dark'}`}>
                        {t.status}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card border shadow-sm h-100 bg-white">
            <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
              <h6 className="mb-0 fw-bold">Recent Notifications</h6>
              <Link to="/app/employee/notifications" className="small text-primary text-decoration-none">
                View all
              </Link>
            </div>
            <div className="card-body p-3">
              {bellNotifications.length === 0 ? (
                <div className="text-center py-4 text-muted small">No recent notifications.</div>
              ) : (
                <div className="list-group list-group-flush">
                  {bellNotifications.slice(0, 5).map((n) => (
                    <Link
                      key={n.id}
                      to={n.action_url || '/app/employee/notifications'}
                      className="list-group-item list-group-item-action px-0 py-2"
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="fw-semibold text-dark small">{n.title}</span>
                        <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                          {n.created_at ? new Date(n.created_at).toLocaleDateString() : ''}
                        </small>
                      </div>
                      <p className="text-muted small mb-0 text-truncate">{n.message}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Punch Out Confirmation Modal (same flow as the Attendance page) */}
      {showConfirm && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dashConfirmPunchOutTitle"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 id="dashConfirmPunchOutTitle" className="modal-title fw-bold">Confirm Punch Out</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowConfirm(false)}
                  disabled={punching}
                  aria-label="Close"
                ></button>
              </div>
              <div className="modal-body">
                <p className="mb-3">Are you sure you want to punch out?</p>
                <div className="bg-light rounded-3 p-3 mb-3">
                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted small">Current session punch in:</span>
                    <span className="fw-semibold font-monospace text-dark">
                      {formatClock(todayAttendance?.current_session?.check_in_time)}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted small">Current working time:</span>
                    <span className="fw-bold font-monospace text-success">
                      {formatDuration(Math.floor(elapsedSeconds / 60))}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span className="text-muted small">Sessions completed today:</span>
                    <span className="fw-semibold text-dark">{todayAttendance?.session_count ?? 0}</span>
                  </div>
                </div>
                <p className="text-muted small mb-0">
                  If you punch out now, your current work session will end. Breaks are not
                  counted as working time.
                </p>
                {confirmError && (
                  <div className="alert alert-danger mt-3 mb-0 d-flex align-items-center" role="alert">
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>
                    <div>{confirmError}</div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={() => setShowConfirm(false)}
                  disabled={punching}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger d-flex align-items-center gap-2"
                  onClick={handleConfirmPunchOut}
                  disabled={punching}
                >
                  {punching ? (
                    <>
                      <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                      <span>Punching Out...</span>
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check2-circle"></i>
                      <span>Confirm Punch Out</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminPage>
  );
}
