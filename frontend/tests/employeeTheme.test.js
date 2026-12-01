import { beforeEach, describe, expect, it } from 'vitest';
import { EMP_THEME_STORAGE_KEY, readStoredEmployeeTheme } from '../src/common/contexts/ThemeContext.jsx';

describe('Employee Portal theme persistence & isolation', () => {
  const store = new Map();

  beforeEach(() => {
    store.clear();
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    };
  });

  it('uses an Employee-Portal-specific storage key', () => {
    expect(EMP_THEME_STORAGE_KEY).toBe('emp_portal_theme');
  });

  it('defaults to light mode when no preference is stored', () => {
    expect(readStoredEmployeeTheme()).toBe('light');
  });

  it('ignores global/manager theme keys so portals stay isolated', () => {
    localStorage.setItem('et_theme', 'dark');
    localStorage.setItem('cmp_portal_theme', 'dark');
    expect(readStoredEmployeeTheme()).toBe('light');
  });

  it('restores dark mode when emp_portal_theme is dark', () => {
    localStorage.setItem('emp_portal_theme', 'dark');
    expect(readStoredEmployeeTheme()).toBe('dark');
  });

  it('falls back to light mode for invalid stored values', () => {
    localStorage.setItem('emp_portal_theme', 'invalid');
    expect(readStoredEmployeeTheme()).toBe('light');
  });
});
