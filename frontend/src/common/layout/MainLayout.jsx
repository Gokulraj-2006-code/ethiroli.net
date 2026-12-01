import React, { useState, useEffect, useCallback } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { globalSearch } from '../../services/api/searchApi.js';
import { useAppSelector, useAppDispatch } from '../../store/hooks.js';
import { getFeed, markRead } from '../../services/api/feedApi.js';
import { fetchFeedSuccess, markFeedItemRead } from '../../store/slices/feedSlice.js';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';
import FeedItemDetail from './FeedItemDetail.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useTheme } from '../contexts/ThemeContext.jsx';

const isContactFeedItem = (item) => String(item?.entity_type || '').toLowerCase() === 'contactenquiry';

export default function MainLayout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);
  const feedItems = useAppSelector((state) => state.feed.items);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState({ users: [], leads: [] });

  useEffect(() => {
    const loadFeed = async () => {
      if (user?.role === 'SUPER_ADMIN') {
        dispatch(fetchFeedSuccess([]));
        return;
      }
      try {
        const data = await getFeed();
        dispatch(fetchFeedSuccess(data));
      } catch (err) {
        console.error('Failed to load feed:', err);
      }
    };
    loadFeed();
  }, [dispatch, user?.role]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (!searchQuery.trim()) {
        setSearchResults({ users: [], leads: [] });
        return;
      }
      try {
        const data = await globalSearch(searchQuery);
        setSearchResults(data);
      } catch (err) {
        console.error('Search failed:', err);
      }
    }, searchQuery.trim() ? 300 : 0);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const handleMarkAsRead = async (id) => {
    try {
      await markRead(id);
      dispatch(markFeedItemRead(id));
    } catch (err) {
      console.error(err);
    }
  };

  const [feedOpen, setFeedOpen] = useState(false);
  const unreadFeedCount = feedItems.filter((item) => !item.is_read).length;

  /**
   * The feed row whose full record is open, or null.
   *
   * Employee rows open the full record in a dialog. HR and CEO contact
   * notifications instead navigate to the matching enquiry. All other roles
   * keep the original plain-text tray behaviour.
   */
  const [selectedFeedItem, setSelectedFeedItem] = useState(null);

  const normalizedRole = String(user?.role || '').toUpperCase();
  const isEmployeePortal = ['EMPLOYEE', 'INTERN'].includes(normalizedRole);
  const themeCtx = useTheme();
  const employeeTheme = isEmployeePortal ? (themeCtx?.employeeTheme || 'light') : 'light';

  useEffect(() => {
    if (!isEmployeePortal) {
      document.documentElement.removeAttribute('data-emp-theme');
      return undefined;
    }
    document.documentElement.setAttribute('data-emp-theme', employeeTheme);
    return () => {
      document.documentElement.removeAttribute('data-emp-theme');
    };
  }, [isEmployeePortal, employeeTheme]);
  // Contact enquiries are actionable for the people who resolve them: opening
  // one takes HR / the CEO straight to the matching row on the enquiries page.
  const contactFeedPath = normalizedRole === 'HR'
    ? '/app/hr/enquiries'
    : normalizedRole === 'SUPER_ADMIN'
      ? '/app/super-admin/enquiries'
      : null;
  const isFeedItemActionable = (item) => isEmployeePortal || Boolean(contactFeedPath && isContactFeedItem(item));

  const openFeedItem = useCallback(
    (item) => {
      if (isEmployeePortal) {
        setSelectedFeedItem(item);
        return;
      }
      if (contactFeedPath && isContactFeedItem(item)) {
        setFeedOpen(false);
        navigate(contactFeedPath, { state: { enquiryId: item.entity_id } });
      }
    },
    [isEmployeePortal, contactFeedPath, navigate]
  );

  return (
    <div
      className="layoutContainer"
      data-emp-theme={isEmployeePortal ? employeeTheme : undefined}
    >
      <Sidebar />

      <div className={`mainWrapper ${sidebarOpen ? 'sidebarOpen' : ''}`}>
        <Navbar
          onSearchClick={() => setSearchOpen(true)}
          onToggleFeed={() => setFeedOpen((prev) => !prev)}
          unreadFeedCount={unreadFeedCount}
        />

        <div className="contentArea">
          <main className="mainContent" role="main">
            <Outlet />
          </main>
        </div>
      </div>

      {feedOpen && (
        <div 
          className="feedBackdrop" 
          onClick={() => setFeedOpen(false)} 
          aria-hidden="true" 
        />
      )}

      <aside className={`activityFeedTray ${feedOpen ? 'open' : ''}`} aria-label="Activity Feed">
        <div className="feedHeader">
          <div className="d-flex align-items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <i className="bi bi-bell-fill" style={{ color: 'var(--color-primary)' }}></i>
            <h3 style={{ margin: 0 }}>Activity Feed</h3>
            {unreadFeedCount > 0 && (
              <span className="badge" style={{ backgroundColor: 'var(--color-secondary)', color: '#fff', fontSize: '11px', padding: '2px 8px', borderRadius: '10px' }}>
                {unreadFeedCount} new
              </span>
            )}
          </div>
          <button 
            type="button" 
            className="closeBtn" 
            onClick={() => setFeedOpen(false)}
            aria-label="Close activity feed"
            style={{ background: 'none', border: 'none', fontSize: '28px', fontWeight: 700, lineHeight: 1, padding: '2px 6px', cursor: 'pointer', color: 'var(--color-text-muted)' }}
          >
            &times;
          </button>
        </div>
        <div className="feedBody">
          {feedItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--color-text-muted)' }}>
              <i className="bi bi-inbox" style={{ fontSize: '2rem', opacity: 0.5, display: 'block', marginBottom: '8px' }}></i>
              <p className="emptyFeed" style={{ margin: 0 }}>No recent activity.</p>
            </div>
          ) : (
            feedItems.map((item) => {
              const actionable = isFeedItemActionable(item);
              return (
              // Employee rows open the full record; HR / CEO contact-notification
              // rows jump to the matching entry on the enquiries page. Every
              // other role still renders exactly as it did before.
              <div
                key={item.id}
                className={`feedItem ${!item.is_read ? 'unreadItem' : ''}${actionable ? ' feedItem--clickable' : ''}`}
                {...(actionable
                  ? {
                    role: 'button',
                    tabIndex: 0,
                    'aria-label': `${isEmployeePortal ? 'Open notification' : 'Open contact enquiry'}: ${item.payload?.message || item.event_type}`,
                    onClick: () => openFeedItem(item),
                    onKeyDown: (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openFeedItem(item);
                      }
                    },
                  }
                  : {})}
              >
                <p className="feedText">{item.payload?.message || `Event: ${item.event_type}`}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                  <span className="feedTime">{new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {!item.is_read && (
                    <button
                      className="readBtn"
                      onClick={(e) => {
                        // Otherwise the row's own click handler also fires and the
                        // detail dialog opens behind the "mark as read" intent.
                        e.stopPropagation();
                        handleMarkAsRead(item.id);
                      }}
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
              );
            })
          )}
        </div>
      </aside>

      {isEmployeePortal && (
        <FeedItemDetail
          item={selectedFeedItem}
          onClose={() => setSelectedFeedItem(null)}
          onMarkRead={handleMarkAsRead}
        />
      )}

      {searchOpen && (
        <div className="overlay" onClick={() => setSearchOpen(false)}>
          <div className="modalContent" onClick={(e) => e.stopPropagation()}>
            <div className="modalHeader">
              <h3 className="modalTitle">Global Search</h3>
              <button className="closeBtn" onClick={() => setSearchOpen(false)}>&times;</button>
            </div>
            <div className="modalBody">
              <input
                type="text"
                placeholder="Search users or leads..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="inputField"
                autoFocus
              />
              <div className="searchResults">
                {searchResults.users.length > 0 && (
                  <div className="resultGroup">
                    <h4>Users</h4>
                    {searchResults.users.map((u) => (
                      <div key={u.id} className="resultItem" onClick={() => { setSearchOpen(false); navigate('/users'); }}>
                        <span>{u.full_name} ({u.role})</span>
                      </div>
                    ))}
                  </div>
                )}

                {searchResults.leads.length > 0 && (
                  <div className="resultGroup">
                    <h4>Leads</h4>
                    {searchResults.leads.map((l) => (
                      <div key={l.id} className="resultItem" onClick={() => { setSearchOpen(false); navigate('/leads'); }}>
                        <span>{l.name} - {l.status}</span>
                      </div>
                    ))}
                  </div>
                )}

                {searchQuery && searchResults.users.length === 0 && searchResults.leads.length === 0 && (
                  <p className="noResults">No matches found.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
