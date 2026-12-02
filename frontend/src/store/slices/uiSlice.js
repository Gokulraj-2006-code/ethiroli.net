import { createSlice } from '@reduxjs/toolkit';

// Below 992px (.portalSidebar becomes a fixed off-canvas drawer matching
// Bootstrap's lg breakpoint and the max-width: 991.98px block in admin.css).
// Narrow viewports start with the drawer closed so it does not cover content.
export const SIDEBAR_DRAWER_BREAKPOINT = 992;
const isDrawerViewport = typeof window !== 'undefined' && window.innerWidth < SIDEBAR_DRAWER_BREAKPOINT;

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem('et_theme') || localStorage.getItem('cmp_portal_theme');
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

const initialState = {
  theme: getInitialTheme(),
  sidebarOpen: !isDrawerViewport
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setTheme: (state, action) => {
      const nextTheme = action.payload === 'dark' ? 'dark' : 'light';
      state.theme = nextTheme;
      try {
        localStorage.setItem('et_theme', nextTheme);
        localStorage.setItem('cmp_portal_theme', nextTheme);
      } catch {
        // Ignore storage errors
      }
    },
    toggleTheme: (state) => {
      const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
      state.theme = nextTheme;
      try {
        localStorage.setItem('et_theme', nextTheme);
        localStorage.setItem('cmp_portal_theme', nextTheme);
      } catch {
        // Ignore storage errors
      }
    },
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action) => {
      state.sidebarOpen = Boolean(action.payload);
    }
  }
});

export const { setTheme, toggleTheme, toggleSidebar, setSidebarOpen } = uiSlice.actions;
export default uiSlice.reducer;
