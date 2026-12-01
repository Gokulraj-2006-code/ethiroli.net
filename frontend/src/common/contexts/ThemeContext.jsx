/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import { setTheme, toggleTheme } from '../../store/slices/uiSlice.js';

const ThemeContext = createContext(null);

/**
 * Applies the selected theme to the document.
 *
 * `data-theme` drives the portal theme layer (styles/portal-theme.css) and
 * `data-bs-theme` switches Bootstrap's own component variables. The legacy
 * `dark` / `light` classes are kept for backwards compatibility, but are
 * toggled with classList so other document classes are never clobbered.
 */
const applyTheme = (theme) => {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.setAttribute('data-bs-theme', theme);
  root.classList.remove('dark', 'light');
  root.classList.add(theme);
  root.style.colorScheme = theme;
};

export const ThemeProvider = ({ children }) => {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state?.ui?.theme) || 'light';

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggle = () => {
    dispatch(toggleTheme());
  };

  const changeTheme = (nextTheme) => {
    dispatch(setTheme(nextTheme));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggle, setTheme: changeTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
