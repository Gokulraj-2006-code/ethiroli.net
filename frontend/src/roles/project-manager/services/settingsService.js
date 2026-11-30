// ─── Demo Settings Data ───────────────────────────────────────────────────────
// All data below is for demonstration purposes only.
// No connection to any database or backend API.

export const INITIAL_PROFILE_SETTINGS = {
  fullName: 'Alex Morgan',
  email: 'manager@company.com',
  designation: 'Engineering Manager',
  photoUrl: '',
}

export const INITIAL_COMPANY_SETTINGS = {
  companyName: 'Company Manager Portal Corp',
  industry: 'Enterprise Software & Operations',
  website: 'https://company-portal.example.com',
  address: '500 Enterprise Way, Suite 400, San Francisco, CA',
  description: 'Centralised project delivery, feature review, and team performance workspace.',
  logoUrl: '',
}

export const INITIAL_NOTIFICATION_PREFS = {
  emailNotifications: true,
  inAppNotifications: true,
  projectUpdates: true,
  featureReviewNotifications: true,
  deadlineReminders: true,
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const MAX_IMAGE_BYTES = 2 * 1024 * 1024 // 2 MB

export function validateProfileSettings(profile) {
  const errs = {}
  if (!profile.fullName.trim()) {
    errs.fullName = 'Full name is required.'
  }
  if (!profile.email.trim()) {
    errs.email = 'Email address is required.'
  } else if (!EMAIL_REGEX.test(profile.email.trim())) {
    errs.email = 'Please enter a valid corporate email address.'
  }
  if (!profile.designation.trim()) {
    errs.designation = 'Designation is required.'
  }
  return errs
}

export function validatePasswordChange({ currentPassword, newPassword, confirmPassword }, expectedCurrentPassword) {
  const errs = {}
  if (!currentPassword) {
    errs.currentPassword = 'Current password is required.'
  } else if (expectedCurrentPassword && currentPassword !== expectedCurrentPassword) {
    errs.currentPassword = 'Current password is incorrect (demo password: manager@123).'
  }

  if (!newPassword) {
    errs.newPassword = 'New password is required.'
  } else if (newPassword.length < 6) {
    errs.newPassword = 'New password must be at least 6 characters.'
  } else if (newPassword === currentPassword) {
    errs.newPassword = 'New password must be different from the current password.'
  }

  if (!confirmPassword) {
    errs.confirmPassword = 'Please confirm your new password.'
  } else if (confirmPassword !== newPassword) {
    errs.confirmPassword = 'Passwords do not match.'
  }

  return errs
}

export function validateCompanySettings(company) {
  const errs = {}
  if (!company.companyName.trim()) {
    errs.companyName = 'Company name is required.'
  }
  if (company.website.trim()) {
    try {
      const u = new URL(company.website.trim())
      if (u.protocol !== 'http:' && u.protocol !== 'https:') {
        errs.website = 'Website must start with http:// or https://'
      }
    } catch {
      errs.website = 'Please enter a valid website URL.'
    }
  }
  return errs
}

export function validateImageUpload(file) {
  if (!file) return 'No file selected.'
  const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
  if (!allowed.includes(file.type)) {
    return 'Unsupported image format. Allowed: PNG, JPG, WEBP, SVG.'
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image exceeds the 2 MB size limit.'
  }
  return ''
}
