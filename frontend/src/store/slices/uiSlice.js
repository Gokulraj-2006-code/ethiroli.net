import { createSlice } from '@reduxjs/toolkit';

// Below this width .portalSidebar becomes a fixed off-canvas drawer
// (see the max-width: 768px block in styles/admin.css). Starting it open
// covered the entire page with the drawer plus its dimming backdrop on load,
// so narrow viewports get the closed default instead. The threshold matches
// that media query on purpose: between 768px and 992px the sidebar is still an
// inline flex column, and hiding it there would leave no navigation at all.
const isDrawerViewport = typeof window !== 'undefined' && window.innerWidth < 768;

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
    }
  }
});

export const { setTheme, toggleTheme, toggleSidebar } = uiSlice.actions;
export default uiSlice.reducer;
