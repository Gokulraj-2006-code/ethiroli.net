import { useState } from 'react'
import { getInitials } from '../services/teamService'
import { applyTheme, getSavedTheme } from '../services/themeService'
import { useTheme } from '../../../common/contexts/ThemeContext.jsx'
import {
  INITIAL_COMPANY_SETTINGS,
  INITIAL_NOTIFICATION_PREFS,
  INITIAL_PROFILE_SETTINGS,
  validateCompanySettings,
  validateImageUpload,
  validatePasswordChange,
  validateProfileSettings,
} from '../services/settingsService'
import '../styles/cmp-tokens.css'
import './SettingsPage.css'

const NOTIFICATION_ITEMS = [
  {
    key: 'emailNotifications',
    label: 'Email Notifications',
    desc: 'Receive daily digests and critical alerts via corporate email.',
  },
  {
    key: 'inAppNotifications',
    label: 'In-App Notifications',
    desc: 'Show real-time notification badges in the portal topbar.',
  },
  {
    key: 'projectUpdates',
    label: 'Project Updates',
    desc: 'Notify when project statuses, milestones, or timelines change.',
  },
  {
    key: 'featureReviewNotifications',
    label: 'Feature Review Notifications',
    desc: 'Alert when a feature owner submits work evidence for manager review.',
  },
  {
    key: 'deadlineReminders',
    label: 'Deadline Reminders',
    desc: 'Send reminders 48 hours before upcoming project or feature due dates.',
  },
]

export function SettingsPage() {
  // ── 1. Profile Settings State ─────────────────────────────────────────────
  const [profile, setProfile] = useState(INITIAL_PROFILE_SETTINGS)
  const [profileErrors, setProfileErrors] = useState({})
  const [profilePhotoError, setProfilePhotoError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')

  // ── 2. Account Security State ─────────────────────────────────────────────
  const [demoPassword, setDemoPassword] = useState('manager@123')
  const [securityForm, setSecurityForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [securityErrors, setSecurityErrors] = useState({})
  const [securitySuccess, setSecuritySuccess] = useState('')

  // ── 3. Company Settings State ─────────────────────────────────────────────
  const [company, setCompany] = useState(INITIAL_COMPANY_SETTINGS)
  const [companyErrors, setCompanyErrors] = useState({})
  const [companyLogoError, setCompanyLogoError] = useState('')
  const [companySuccess, setCompanySuccess] = useState('')

  // ── 4. Notification Preferences State ─────────────────────────────────────
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATION_PREFS)
  const [notifSuccess, setNotifSuccess] = useState('')

  // ── 5. Appearance State ───────────────────────────────────────────────────
  const themeCtx = useTheme()
  const [theme, setTheme] = useState(() => themeCtx?.theme || getSavedTheme())
  const [themeSuccess, setThemeSuccess] = useState('')

  // ── Handlers ──────────────────────────────────────────────────────────────
  function handleProfilePhotoChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const err = validateImageUpload(file)
    if (err) {
      setProfilePhotoError(err)
      return
    }
    setProfilePhotoError('')
    setProfile((prev) => ({ ...prev, photoUrl: URL.createObjectURL(file) }))
    setProfileSuccess('')
  }

  function handleSaveProfile(e) {
    e.preventDefault()
    const errs = validateProfileSettings(profile)
    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs)
      setProfileSuccess('')
      return
    }
    setProfileErrors({})
    setProfileSuccess('Profile settings saved successfully (demo state).')
  }

  function handleChangePassword(e) {
    e.preventDefault()
    const errs = validatePasswordChange(securityForm, demoPassword)
    if (Object.keys(errs).length > 0) {
      setSecurityErrors(errs)
      setSecuritySuccess('')
      return
    }
    setSecurityErrors({})
    setDemoPassword(securityForm.newPassword)
    setSecurityForm({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    })
    setSecuritySuccess('Password updated successfully for this demo session.')
  }

  function handleCompanyLogoChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const err = validateImageUpload(file)
    if (err) {
      setCompanyLogoError(err)
      return
    }
    setCompanyLogoError('')
    setCompany((prev) => ({ ...prev, logoUrl: URL.createObjectURL(file) }))
    setCompanySuccess('')
  }

  function handleSaveCompany(e) {
    e.preventDefault()
    const errs = validateCompanySettings(company)
    if (Object.keys(errs).length > 0) {
      setCompanyErrors(errs)
      setCompanySuccess('')
      return
    }
    setCompanyErrors({})
    setCompanySuccess('Company settings saved successfully (demo state).')
  }

  function handleToggleNotification(key) {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }))
    setNotifSuccess('')
  }

  function handleSaveNotifications(e) {
    e.preventDefault()
    setNotifSuccess('Notification preferences saved (demo state).')
  }

  function handleThemeChange(nextTheme) {
    const applied = applyTheme(nextTheme)
    themeCtx?.setTheme?.(applied)
    setTheme(applied)
    setThemeSuccess(
      `Appearance switched to ${applied === 'dark' ? 'Dark' : 'Light'} mode and saved.`
    )
  }

  return (
    <div className="cmp-portal-scope">
      <div className="sp-page">
        {/* Page Header */}
        <header className="sp-header">
          <div className="sp-header__text">
            <nav className="sp-breadcrumb" aria-label="Breadcrumb">
              <span>Home</span>
              <span className="sp-breadcrumb__sep" aria-hidden="true">/</span>
              <span className="sp-breadcrumb__current" aria-current="page">Settings</span>
            </nav>
            <h1 className="sp-title">Settings</h1>
            <p className="sp-subtitle">
              Manage your manager profile, account security, company details, notifications, and appearance.
            </p>
          </div>
          <span className="sp-sample-pill" aria-label="Demo mode">Demo mode · React state</span>
        </header>

        <div className="sp-grid">
          {/* ── 1. Profile Settings ────────────────────────────────────────── */}
          <section className="sp-card" aria-labelledby="sp-sec-profile">
            <div className="sp-card__head">
              <h2 id="sp-sec-profile" className="sp-card__title">1. Profile Settings</h2>
              <p className="sp-card__sub">Update your personal manager details and profile photo.</p>
            </div>

            {profileSuccess && (
              <div className="sp-alert sp-alert--success" role="status">{profileSuccess}</div>
            )}

            <form className="sp-form" onSubmit={handleSaveProfile} noValidate>
              <div className="sp-media-row">
                {profile.photoUrl ? (
                  <img
                    src={profile.photoUrl}
                    alt={profile.fullName}
                    className="sp-avatar-img"
                  />
                ) : (
                  <div className="sp-avatar-fallback" aria-hidden="true">
                    {getInitials(profile.fullName)}
                  </div>
                )}
                <div className="sp-media-controls">
                  <div className="sp-media-btns">
                    <label className="sp-btn-outline" htmlFor="sp-photo-input">
                      Upload Photo
                      <input
                        id="sp-photo-input"
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,.svg"
                        onChange={handleProfilePhotoChange}
                        className="sp-file-hidden"
                      />
                    </label>
                    {profile.photoUrl && (
                      <button
                        type="button"
                        className="sp-btn-text"
                        onClick={() => setProfile((p) => ({ ...p, photoUrl: '' }))}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <span className="sp-hint">PNG, JPG, WEBP or SVG up to 2 MB (local preview only).</span>
                  {profilePhotoError && (
                    <span className="sp-error" role="alert">{profilePhotoError}</span>
                  )}
                </div>
              </div>

              <div className={`sp-field ${profileErrors.fullName ? 'sp-field--error' : ''}`}>
                <label htmlFor="sp-full-name">Full Name</label>
                <input
                  id="sp-full-name"
                  type="text"
                  value={profile.fullName}
                  onChange={(e) => {
                    setProfile((p) => ({ ...p, fullName: e.target.value }))
                    if (profileErrors.fullName) setProfileErrors((er) => ({ ...er, fullName: '' }))
                    setProfileSuccess('')
                  }}
                />
                {profileErrors.fullName && (
                  <span className="sp-error" role="alert">{profileErrors.fullName}</span>
                )}
              </div>

              <div className={`sp-field ${profileErrors.email ? 'sp-field--error' : ''}`}>
                <label htmlFor="sp-email">Email Address</label>
                <input
                  id="sp-email"
                  type="email"
                  value={profile.email}
                  onChange={(e) => {
                    setProfile((p) => ({ ...p, email: e.target.value }))
                    if (profileErrors.email) setProfileErrors((er) => ({ ...er, email: '' }))
                    setProfileSuccess('')
                  }}
                />
                {profileErrors.email && (
                  <span className="sp-error" role="alert">{profileErrors.email}</span>
                )}
              </div>

              <div className={`sp-field ${profileErrors.designation ? 'sp-field--error' : ''}`}>
                <label htmlFor="sp-designation">Designation</label>
                <input
                  id="sp-designation"
                  type="text"
                  value={profile.designation}
                  onChange={(e) => {
                    setProfile((p) => ({ ...p, designation: e.target.value }))
                    if (profileErrors.designation) setProfileErrors((er) => ({ ...er, designation: '' }))
                    setProfileSuccess('')
                  }}
                />
                {profileErrors.designation && (
                  <span className="sp-error" role="alert">{profileErrors.designation}</span>
                )}
              </div>

              <div className="sp-form__actions">
                <button type="submit" className="sp-btn-primary">Save Profile</button>
              </div>
            </form>
          </section>

          {/* ── 2. Account Security ────────────────────────────────────────── */}
          <section className="sp-card" aria-labelledby="sp-sec-security">
            <div className="sp-card__head">
              <h2 id="sp-sec-security" className="sp-card__title">2. Account Security</h2>
              <p className="sp-card__sub">Update your account password (demo session password).</p>
            </div>

            {securitySuccess && (
              <div className="sp-alert sp-alert--success" role="status">{securitySuccess}</div>
            )}

            <form className="sp-form" onSubmit={handleChangePassword} noValidate>
              <div className={`sp-field ${securityErrors.currentPassword ? 'sp-field--error' : ''}`}>
                <label htmlFor="sp-cur-pw">Current Password</label>
                <input
                  id="sp-cur-pw"
                  type="password"
                  placeholder="Enter current password"
                  value={securityForm.currentPassword}
                  onChange={(e) => {
                    setSecurityForm((f) => ({ ...f, currentPassword: e.target.value }))
                    if (securityErrors.currentPassword) setSecurityErrors((er) => ({ ...er, currentPassword: '' }))
                    setSecuritySuccess('')
                  }}
                />
                {securityErrors.currentPassword && (
                  <span className="sp-error" role="alert">{securityErrors.currentPassword}</span>
                )}
              </div>

              <div className={`sp-field ${securityErrors.newPassword ? 'sp-field--error' : ''}`}>
                <label htmlFor="sp-new-pw">New Password</label>
                <input
                  id="sp-new-pw"
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={securityForm.newPassword}
                  onChange={(e) => {
                    setSecurityForm((f) => ({ ...f, newPassword: e.target.value }))
                    if (securityErrors.newPassword) setSecurityErrors((er) => ({ ...er, newPassword: '' }))
                    setSecuritySuccess('')
                  }}
                />
                {securityErrors.newPassword && (
                  <span className="sp-error" role="alert">{securityErrors.newPassword}</span>
                )}
              </div>

              <div className={`sp-field ${securityErrors.confirmPassword ? 'sp-field--error' : ''}`}>
                <label htmlFor="sp-confirm-pw">Confirm Password</label>
                <input
                  id="sp-confirm-pw"
                  type="password"
                  placeholder="Re-enter new password"
                  value={securityForm.confirmPassword}
                  onChange={(e) => {
                    setSecurityForm((f) => ({ ...f, confirmPassword: e.target.value }))
                    if (securityErrors.confirmPassword) setSecurityErrors((er) => ({ ...er, confirmPassword: '' }))
                    setSecuritySuccess('')
                  }}
                />
                {securityErrors.confirmPassword && (
                  <span className="sp-error" role="alert">{securityErrors.confirmPassword}</span>
                )}
              </div>

              <div className="sp-form__actions">
                <button type="submit" className="sp-btn-primary">Change Password</button>
              </div>
            </form>
          </section>

          {/* ── 3. Company Settings ────────────────────────────────────────── */}
          <section className="sp-card sp-card--wide" aria-labelledby="sp-sec-company">
            <div className="sp-card__head">
              <h2 id="sp-sec-company" className="sp-card__title">3. Company Settings</h2>
              <p className="sp-card__sub">Configure organisation branding and corporate workspace information.</p>
            </div>

            {companySuccess && (
              <div className="sp-alert sp-alert--success" role="status">{companySuccess}</div>
            )}

            <form className="sp-form" onSubmit={handleSaveCompany} noValidate>
              <div className="sp-media-row">
                {company.logoUrl ? (
                  <img
                    src={company.logoUrl}
                    alt={company.companyName}
                    className="sp-logo-img"
                  />
                ) : (
                  <div className="sp-logo-fallback" aria-hidden="true">
                    <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
                      <rect x="4" y="4" width="10" height="10" rx="2.5" fill="currentColor" />
                      <rect x="18" y="4" width="10" height="10" rx="2.5" fill="#60A5FA" />
                      <rect x="4" y="18" width="10" height="10" rx="2.5" fill="#93C5FD" />
                      <rect x="18" y="18" width="10" height="10" rx="2.5" fill="currentColor" />
                    </svg>
                  </div>
                )}
                <div className="sp-media-controls">
                  <div className="sp-media-btns">
                    <label className="sp-btn-outline" htmlFor="sp-logo-input">
                      Upload Company Logo
                      <input
                        id="sp-logo-input"
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,.svg"
                        onChange={handleCompanyLogoChange}
                        className="sp-file-hidden"
                      />
                    </label>
                    {company.logoUrl && (
                      <button
                        type="button"
                        className="sp-btn-text"
                        onClick={() => setCompany((c) => ({ ...c, logoUrl: '' }))}
                      >
                        Reset Logo
                      </button>
                    )}
                  </div>
                  <span className="sp-hint">PNG, JPG, WEBP or SVG up to 2 MB (local preview only).</span>
                  {companyLogoError && (
                    <span className="sp-error" role="alert">{companyLogoError}</span>
                  )}
                </div>
              </div>

              <div className="sp-field-row">
                <div className={`sp-field ${companyErrors.companyName ? 'sp-field--error' : ''}`}>
                  <label htmlFor="sp-company-name">Company Name</label>
                  <input
                    id="sp-company-name"
                    type="text"
                    value={company.companyName}
                    onChange={(e) => {
                      setCompany((c) => ({ ...c, companyName: e.target.value }))
                      if (companyErrors.companyName) setCompanyErrors((er) => ({ ...er, companyName: '' }))
                      setCompanySuccess('')
                    }}
                  />
                  {companyErrors.companyName && (
                    <span className="sp-error" role="alert">{companyErrors.companyName}</span>
                  )}
                </div>

                <div className="sp-field">
                  <label htmlFor="sp-company-industry">Industry</label>
                  <input
                    id="sp-company-industry"
                    type="text"
                    value={company.industry}
                    onChange={(e) => {
                      setCompany((c) => ({ ...c, industry: e.target.value }))
                      setCompanySuccess('')
                    }}
                  />
                </div>
              </div>

              <div className="sp-field-row">
                <div className={`sp-field ${companyErrors.website ? 'sp-field--error' : ''}`}>
                  <label htmlFor="sp-company-website">Website</label>
                  <input
                    id="sp-company-website"
                    type="url"
                    value={company.website}
                    onChange={(e) => {
                      setCompany((c) => ({ ...c, website: e.target.value }))
                      if (companyErrors.website) setCompanyErrors((er) => ({ ...er, website: '' }))
                      setCompanySuccess('')
                    }}
                  />
                  {companyErrors.website && (
                    <span className="sp-error" role="alert">{companyErrors.website}</span>
                  )}
                </div>

                <div className="sp-field">
                  <label htmlFor="sp-company-address">Headquarters Address</label>
                  <input
                    id="sp-company-address"
                    type="text"
                    value={company.address}
                    onChange={(e) => {
                      setCompany((c) => ({ ...c, address: e.target.value }))
                      setCompanySuccess('')
                    }}
                  />
                </div>
              </div>

              <div className="sp-field">
                <label htmlFor="sp-company-desc">Company Details</label>
                <textarea
                  id="sp-company-desc"
                  rows={2}
                  value={company.description}
                  onChange={(e) => {
                    setCompany((c) => ({ ...c, description: e.target.value }))
                    setCompanySuccess('')
                  }}
                />
              </div>

              <div className="sp-form__actions">
                <button type="submit" className="sp-btn-primary">Save Company Settings</button>
              </div>
            </form>
          </section>

          {/* ── 4. Notification Preferences ────────────────────────────────── */}
          <section className="sp-card" aria-labelledby="sp-sec-notif">
            <div className="sp-card__head">
              <h2 id="sp-sec-notif" className="sp-card__title">4. Notification Preferences</h2>
              <p className="sp-card__sub">Choose which operational and review alerts you receive.</p>
            </div>

            {notifSuccess && (
              <div className="sp-alert sp-alert--success" role="status">{notifSuccess}</div>
            )}

            <form className="sp-form" onSubmit={handleSaveNotifications}>
              <ul className="sp-toggle-list" role="list">
                {NOTIFICATION_ITEMS.map((item) => (
                  <li key={item.key} className="sp-toggle-row">
                    <div className="sp-toggle-text">
                      <span className="sp-toggle-label">{item.label}</span>
                      <span className="sp-toggle-desc">{item.desc}</span>
                    </div>
                    <label className="sp-switch">
                      <input
                        type="checkbox"
                        checked={notifications[item.key]}
                        onChange={() => handleToggleNotification(item.key)}
                        aria-label={item.label}
                      />
                      <span className="sp-switch__slider" />
                    </label>
                  </li>
                ))}
              </ul>

              <div className="sp-form__actions">
                <button type="submit" className="sp-btn-primary">Save Preferences</button>
              </div>
            </form>
          </section>

          {/* ── 5. Appearance ──────────────────────────────────────────────── */}
          <section className="sp-card" aria-labelledby="sp-sec-appearance">
            <div className="sp-card__head">
              <h2 id="sp-sec-appearance" className="sp-card__title">5. Appearance</h2>
              <p className="sp-card__sub">Switch between Light mode and Dark mode for the workspace.</p>
            </div>

            {themeSuccess && (
              <div className="sp-alert sp-alert--success" role="status">{themeSuccess}</div>
            )}

            <div className="sp-theme-grid" role="radiogroup" aria-label="Theme mode">
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'light'}
                className={`sp-theme-card ${theme === 'light' ? 'sp-theme-card--active' : ''}`}
                onClick={() => handleThemeChange('light')}
              >
                <div className="sp-theme-preview sp-theme-preview--light" aria-hidden="true">
                  <span className="sp-tp-bar" />
                  <span className="sp-tp-box" />
                </div>
                <div className="sp-theme-meta">
                  <strong>Light Mode</strong>
                  <span>Clean corporate white &amp; slate canvas</span>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={theme === 'dark'}
                className={`sp-theme-card ${theme === 'dark' ? 'sp-theme-card--active' : ''}`}
                onClick={() => handleThemeChange('dark')}
              >
                <div className="sp-theme-preview sp-theme-preview--dark" aria-hidden="true">
                  <span className="sp-tp-bar" />
                  <span className="sp-tp-box" />
                </div>
                <div className="sp-theme-meta">
                  <strong>Dark Mode</strong>
                  <span>Deep navy &amp; low-glare slate surfaces</span>
                </div>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default SettingsPage
