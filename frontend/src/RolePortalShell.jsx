import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store/index.js';
import { AuthProvider } from './common/contexts/AuthContext.jsx';
import { SocketProvider } from './common/contexts/SocketContext.jsx';
import { ThemeProvider } from './common/contexts/ThemeContext.jsx';
import PrivateRoute from './common/components/PrivateRoute/PrivateRoute.jsx';
import Unauthorized from './common/components/Unauthorized/Unauthorized.jsx';
import MainLayout from './common/layout/MainLayout.jsx';
import { ROLES } from './common/utils/roleRouting.js';
import ScrollToTop from './common/utils/ScrollToTop.jsx';
import ActivateAccount from './roles/public/pages/ActivateAccount.jsx';
import './styles/panel-visuals.css';
import './styles/portal-theme.css';

/**
 * RolePortalShell - the shared bootstrap for every role portal entry
 * (super-admin.html, hr.html, employee.html).
 *
 * It owns the provider stack (Redux / theme / auth / socket) and the router,
 * registers the portal-specific login + alias routes, and mounts the role's
 * route tree at `/app/<slug>/*` behind the same PrivateRoute + MainLayout
 * combination AdminApp uses, so a portal behaves identically to the shared
 * admin console for that role.
 *
 * @param {string}   slug          URL namespace of the portal, e.g. "student".
 * @param {React.Element} loginPage The portal's login screen.
 * @param {string[]} allowedRoles  Roles permitted inside this portal.
 * @param {React.Element} routes   The role route tree (e.g. `<StudentRoutes />`).
 */
export default function RolePortalShell({ slug, loginPage, allowedRoles, routes }) {
  const home = `/app/${slug}/dashboard`;
  const login = `/auth/${slug}/login`;

  // Scopes the shared colorful panel layer to the current portal. The cleanup
  // only removes the attribute if this shell still owns it, so navigating
  // between portal entries cannot clear another portal's scope.
  useEffect(() => {
    document.documentElement.setAttribute('data-portal', slug);
    return () => {
      if (document.documentElement.getAttribute('data-portal') === slug) {
        document.documentElement.removeAttribute('data-portal');
      }
    };
  }, [slug]);

  return (
    <Provider store={store}>
      <ThemeProvider>
        <AuthProvider portalScope={slug}>
          <SocketProvider>
            <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <ScrollToTop />
              <Routes>
                <Route path="/activate" element={<ActivateAccount />} />
                {/* Portal login screens (canonical + historic aliases). */}
                <Route path={login} element={loginPage} />
                <Route path={`/${slug}/login`} element={<Navigate to={login} replace />} />
                <Route path={`/app/${slug}/login`} element={<Navigate to={login} replace />} />
                <Route path="/auth/login" element={<Navigate to={login} replace />} />
                <Route path="/login" element={<Navigate to={login} replace />} />
                <Route path="/auth/super-admin/login" element={loginPage} />
                {/* Legacy alias: historic links pointed at the retired Admin portal login. */}
                <Route path="/auth/admin/login" element={loginPage} />

                {/* Document / clean-URL aliases: /student.html, /student, /app/student */}
                <Route path={`/${slug}.html`} element={<Navigate to={home} replace />} />
                <Route path={`/${slug}`} element={<Navigate to={home} replace />} />
                <Route path={`/app/${slug}`} element={<Navigate to={home} replace />} />
                <Route path="/app" element={<Navigate to={home} replace />} />
                <Route path="/" element={<Navigate to={home} replace />} />
                <Route path="/unauthorized" element={<Unauthorized />} />

                {/* Guarded portal routes */}
                <Route element={<PrivateRoute allowedRoles={Object.values(ROLES)} />}>
                  <Route element={<MainLayout />}>
                    <Route element={<PrivateRoute allowedRoles={allowedRoles} />}>
                      <Route path={`/app/${slug}/*`} element={routes} />
                    </Route>
                  </Route>
                </Route>

                {/* Unknown paths land on this portal's dashboard (guards handle auth/roles). */}
                <Route path="*" element={<Navigate to={home} replace />} />
              </Routes>
            </Router>
          </SocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </Provider>
  );
}
