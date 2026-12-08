/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useCallback, useContext, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import { setTheme, toggleTheme } from '../../store/slices/uiSlice.js';

const ThemeContext = createContext(null);

export const EMP_THEME_STORAGE_KEY = 'emp_portal_theme';

export const readStoredEmployeeTheme = () => {
  try {
    return localStorage.getItem(EMP_THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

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
  // Employee portal previously had a separate theme toggle. Keep a single
  // source of truth so all panels (including Employee) follow the global theme.
  const employeeTheme = theme;

  useEffect(() => {
    applyTheme(theme);
    try {
      localStorage.setItem(EMP_THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggle = () => {
    dispatch(toggleTheme());
  };

  const changeTheme = (nextTheme) => {
    dispatch(setTheme(nextTheme));
  };

  const setEmployeeTheme = useCallback((nextTheme) => {
    const normalized = nextTheme === 'dark' ? 'dark' : 'light';
    dispatch(setTheme(normalized));
  }, [dispatch]);

  const toggleEmployeeTheme = useCallback(() => {
    dispatch(toggleTheme());
  }, [dispatch]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggle,
        setTheme: changeTheme,
        employeeTheme,
        setEmployeeTheme,
        toggleEmployeeTheme
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
