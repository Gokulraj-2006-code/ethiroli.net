import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../services/api/axiosInstance.js';

export default function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const ref = useRef(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await axiosInstance.get('/v1/bell-notifications');
      const data = res?.data?.data ?? res?.data ?? res;
      const list = Array.isArray(data?.notifications) ? data.notifications : [];
      setNotifications(list);
      setUnread(Number(data?.unread_count ?? list.filter((n) => !n.is_read).length));
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load notifications');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => load({ silent: true }), 30000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const refreshOnTaskEvent = (e) => {
      const ev = e?.detail?.event;
      if (['task_assigned', 'task_approved', 'task_rejected', 'task_submitted', 'task_updated'].includes(ev)) {
        load({ silent: true });
      }
    };
    const refreshOnLeaveEvent = () => load({ silent: true });
    const refreshOnReconnect = () => load({ silent: true });
    window.addEventListener('ethiroli:task-event', refreshOnTaskEvent);
    window.addEventListener('ethiroli:leave-event', refreshOnLeaveEvent);
    window.addEventListener('ethiroli:socket-reconnected', refreshOnReconnect);
    return () => {
      window.removeEventListener('ethiroli:task-event', refreshOnTaskEvent);
      window.removeEventListener('ethiroli:leave-event', refreshOnLeaveEvent);
      window.removeEventListener('ethiroli:socket-reconnected', refreshOnReconnect);
    };
  }, [load]);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markRead = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await axiosInstance.patch(`/v1/bell-notifications/${encodeURIComponent(id)}/read`);
      setNotifications((prev) => prev.map((item) => (
        item.id === id ? { ...item, is_read: true, read_at: item.read_at || new Date().toISOString() } : item
      )));
      setUnread((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Could not mark notification as read');
    } finally {
      setBusyId(null);
    }
  };

  const markAll = async () => {
    if (markingAll || unread === 0) return;
    setMarkingAll(true);
    setError('');
    try {
      await axiosInstance.post('/v1/bell-notifications/read-all');
      const now = new Date().toISOString();
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true, read_at: item.read_at || now })));
      setUnread(0);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Could not mark all notifications as read');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleNotificationClick = async (n) => {
    if (!n.is_read) {
      await markRead(n.id);
    }
    setOpen(false);
    if (n.action_url) {
      navigate(n.action_url);
    }
  };

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        type="button"
        className="portalNotificationBtn"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Task Notifications"
        aria-expanded={open}
        title="Task & Work Notifications"
      >
        <i className="bi bi-bell"></i>
        {unread > 0 && (
          <span className="portalNotificationBadge">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div
          className="dropdown-menu show shadow-sm"
          style={{ position: 'absolute', right: 0, minWidth: 340, maxWidth: 380, maxHeight: 420, overflowY: 'auto', zIndex: 1050 }}
        >
          <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
            <strong>Notifications {unread > 0 ? `(${unread})` : ''}</strong>
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-sm btn-link p-0 text-decoration-none"
                onClick={() => load()}
                disabled={loading}
                title="Refresh notifications"
              >
                <i className="bi bi-arrow-clockwise"></i>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-link p-0 text-decoration-none"
                onClick={markAll}
                disabled={markingAll || unread === 0}
              >
                {markingAll ? 'Marking...' : 'Mark all read'}
              </button>
            </div>
          </div>
          {error && (
            <div className="px-3 py-2 text-danger small border-bottom d-flex justify-content-between align-items-center">
              <span>{error}</span>
              <button type="button" className="btn btn-sm btn-link p-0" onClick={() => load()}>Retry</button>
            </div>
          )}
          {loading && notifications.length === 0 ? (
            <div className="px-3 py-3 text-muted small text-center">Loading notifications...</div>
          ) : notifications.length === 0 ? (
            <div className="px-3 py-3 text-muted small text-center">No notifications yet.</div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                role="button"
                tabIndex={0}
                className={`px-3 py-2 border-bottom ${n.is_read ? '' : 'bg-light'}`}
                style={{ cursor: 'pointer', opacity: busyId === n.id ? 0.6 : 1 }}
                onClick={() => handleNotificationClick(n)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleNotificationClick(n);
                  }
                }}
              >
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div className="fw-semibold small text-dark">{n.title}</div>
                  {!n.is_read && <span className="badge bg-primary rounded-pill" style={{ fontSize: '0.65rem' }}>New</span>}
                </div>
                <div className="small text-muted">{n.message}</div>
                <div className="d-flex justify-content-between align-items-center mt-1">
                  <span className="small text-secondary" style={{ fontSize: '0.72rem' }}>
                    {n.created_at ? new Date(n.created_at).toLocaleString() : ''}
                  </span>
                  {n.action_url && (
                    <span className="small text-primary" style={{ fontSize: '0.72rem' }}>View task &rarr;</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
