import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import uiReducer, {
  SIDEBAR_DRAWER_BREAKPOINT,
  setSidebarOpen,
  toggleSidebar,
} from '../src/store/slices/uiSlice.js';
import { getNavigationForRole } from '../src/common/layout/navigationConfig.js';
import { ROLES } from '../src/common/utils/roleRouting.js';

const FRONTEND_SRC = path.resolve(import.meta.dirname, '..', 'src');

describe('CEO Portal hamburger toggle and sidebar navigation', () => {
  it('toggles and explicitly sets sidebar state cleanly in uiSlice', () => {
    expect(SIDEBAR_DRAWER_BREAKPOINT).toBe(992);
    const expanded = uiReducer({ theme: 'light', sidebarOpen: true }, toggleSidebar());
    expect(expanded.sidebarOpen).toBe(false);

    const reopened = uiReducer(expanded, toggleSidebar());
    expect(reopened.sidebarOpen).toBe(true);

    const closed = uiReducer(reopened, setSidebarOpen(false));
    expect(closed.sidebarOpen).toBe(false);
  });

  it('preserves every existing CEO Portal module in order with valid SuperAdminApp routes', () => {
    const items = getNavigationForRole(ROLES.SUPER_ADMIN);
    expect(items).toEqual([
      { label: 'Company overview', path: '/app/super-admin/dashboard', icon: 'dashboard' },
      { label: 'Contact enquiries', path: '/app/super-admin/enquiries', icon: 'mail' },
      { label: 'Leave monitoring', path: '/app/super-admin/leaves', icon: 'event' },
      { label: 'Staff administration', path: '/app/super-admin/staff', icon: 'people' },
      { label: 'Deactivation requests', path: '/app/super-admin/deactivation-requests', icon: 'person_off' },
      { label: 'Annual budgets', path: '/app/super-admin/budgets', icon: 'wallet2' },
      { label: 'Company projects', path: '/app/super-admin/projects', icon: 'folder2' },
      { label: 'Reports & analytics', path: '/app/super-admin/reports', icon: 'bar_chart' },
      { label: 'Panel monitoring', path: '/app/super-admin/monitoring', icon: 'monitor_heart' },
      { label: 'To-Dos', path: '/app/super-admin/todos', icon: 'check2-square' },
      { label: 'My Profile', path: '/app/super-admin/profile', icon: 'person' },
    ]);

    const appSource = fs.readFileSync(path.join(FRONTEND_SRC, 'roles', 'super-admin', 'SuperAdminApp.jsx'), 'utf8');
    expect(appSource).toContain('<ConfirmProvider>');
    for (const item of items) {
      const relativeSegment = item.path.replace('/app/super-admin/', '');
      expect(appSource).toContain(`path="${relativeSegment}"`);
    }
  });

  it('maps every CEO Material-named icon in Sidebar.jsx ICON_MAP', () => {
    const sidebarSource = fs.readFileSync(path.join(FRONTEND_SRC, 'common', 'layout', 'Sidebar.jsx'), 'utf8');
    expect(sidebarSource).toContain("mail: 'bi-envelope'");
    expect(sidebarSource).toContain("event: 'bi-calendar-event'");
    expect(sidebarSource).toContain("person_off: 'bi-person-dash'");
    expect(sidebarSource).toContain("people: 'bi-people'");
    expect(sidebarSource).toContain("dashboard: 'bi-speedometer2'");
    expect(sidebarSource).toContain("monitor_heart: 'bi-activity'");
    expect(sidebarSource).toContain("person: 'bi-person-circle'");
  });

  it('keeps drawer breakpoint and accessibility attributes aligned across Sidebar, Navbar, and admin.css', () => {
    const sidebarSource = fs.readFileSync(path.join(FRONTEND_SRC, 'common', 'layout', 'Sidebar.jsx'), 'utf8');
    const navbarSource = fs.readFileSync(path.join(FRONTEND_SRC, 'common', 'layout', 'Navbar.jsx'), 'utf8');
    const adminCss = fs.readFileSync(path.join(FRONTEND_SRC, 'styles', 'admin.css'), 'utf8');

    expect(sidebarSource).toContain('id="portal-main-sidebar"');
    expect(sidebarSource).toContain('portalSidebarBackdrop d-lg-none');
    expect(navbarSource).toContain('aria-controls="portal-main-sidebar"');
    expect(navbarSource).toContain('aria-expanded={sidebarOpen}');
    expect(adminCss).toContain('@media (max-width: 991.98px)');
    expect(adminCss).toContain('.portalSidebar.closed');
    expect(adminCss).toContain('.portalSidebar.mobileOpen');
  });
});
