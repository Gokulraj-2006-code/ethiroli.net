export const THEME_STORAGE_KEY = 'cmp_portal_theme'
export const GLOBAL_THEME_STORAGE_KEY = 'et_theme'

export function getSavedTheme() {
  try {
    const saved =
      window.localStorage.getItem(GLOBAL_THEME_STORAGE_KEY) ||
      window.localStorage.getItem(THEME_STORAGE_KEY)
    return saved === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function applyTheme(theme) {
  const normalized = theme === 'dark' ? 'dark' : 'light'
  document.documentElement.setAttribute('data-theme', normalized)
  document.documentElement.className = normalized
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, normalized)
    window.localStorage.setItem(GLOBAL_THEME_STORAGE_KEY, normalized)
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
  return normalized
}

export function initTheme() {
  const saved = getSavedTheme()
  document.documentElement.setAttribute('data-theme', saved)
  return saved
}
