/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
  const [employeeTheme, setEmployeeThemeState] = useState(readStoredEmployeeTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggle = () => {
    dispatch(toggleTheme());
  };

  const changeTheme = (nextTheme) => {
    dispatch(setTheme(nextTheme));
  };

  const setEmployeeTheme = useCallback((nextTheme) => {
    const normalized = nextTheme === 'dark' ? 'dark' : 'light';
    setEmployeeThemeState(normalized);
    try {
      localStorage.setItem(EMP_THEME_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleEmployeeTheme = useCallback(() => {
    setEmployeeThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(EMP_THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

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
