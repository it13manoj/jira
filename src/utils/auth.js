// Utility to decode JWT token payload safely
export function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(jsonPayload)
  } catch (e) {
    console.error('Failed to parse JWT token:', e)
    return null
  }
}

// Get primary application role from token
export function getUserRole() {
  const token = localStorage.getItem('token')
  if (!token) return null

  const payload = parseJwt(token)
  console.log('Decoded JWT payload:', payload) // Debugging line

  if (!payload) return null

  // Check if token is expired
  if (payload.exp) {
    const currentTime = Math.floor(Date.now() / 1000) // Current time in seconds
    if (payload.exp < currentTime) {
      console.warn('Token has expired. Removing from localStorage.')
      localStorage.removeItem('token')
      return null
    }
  }

  // 1. Check if 'roles' is an array (e.g., ["ROLE_ADMIN", "FACTOR_PASSWORD"])
  if (Array.isArray(payload.roles)) {
    // Filter out internal security factors like 'FACTOR_PASSWORD'
    const actualRole = payload.roles.find(
      r => r.startsWith('ROLE_') || r === 'ADMIN' || r === 'USERS'
    )
    return actualRole || payload.roles[0] || null
  }

  // 2. Fallback if 'role' is a plain string
  return payload.role || null
}
export const ADMIN_ROLES = ['ROLE_ADMIN', 'ADMIN']

export const INTEGRATION_ROLES = [
  'ROLE_ADMIN',
  'ADMIN',
  'ROLE_HR',
  'ROLE_WEBMANAGER',
  'ROLE_SEOMANAGER',
  'ROLE_SALESMANGER',
  'ROLE_MANAGER'
]

export const MANAGER_ROLES = [...INTEGRATION_ROLES]

export const LEAD_ROLES = [
  'ROLE_TEMALEADS',
  'ROLE_WEBLEADS',
  'ROLE_SEOLEADS',
  'ROLE_SALESLEAD',
  'ROLE_TEAMLEAD',
  'ROLE_LEAD'
]

export const DEVELOPER_ROLES = [
  'ROLE_DEVELOPER',
  'ROLE_ENGINEER',
  'ROLE_SEO',
  'ROLE_USERS',
  'ROLE_USER'
]

export const MANAGEMENT_ROLES = [
  ...MANAGER_ROLES,
  ...LEAD_ROLES
]

export const ALL_USER_ROLES = [
  ...MANAGEMENT_ROLES,
  'ROLE_USERS',
  'USERS',
  'ROLE_USER',
  'ROLE_ENGINEER',
  'ROLE_DEVELOPER',
  'ROLE_SEO'
]

// Helper to check if current user has a specific role
export function hasRole(requiredRole) {
  const currentRole = getUserRole()
  return currentRole === requiredRole
}

export function hasAnyRole(roles = []) {
  const currentRole = getUserRole()
  return Boolean(currentRole && roles.includes(currentRole))
}

export function hasIntegrationAccess() {
  return hasAnyRole(INTEGRATION_ROLES)
}

export function isAdmin() {
  return hasAnyRole(ADMIN_ROLES)
}

export function hasManagerAccess() {
  return hasAnyRole(MANAGER_ROLES)
}

export function hasLeadAccess() {
  return hasAnyRole(LEAD_ROLES)
}

export function hasManagementAccess() {
  return hasAnyRole(MANAGEMENT_ROLES)
}

export function isDeveloperOnly() {
  return !hasManagementAccess() && !hasIntegrationAccess()
}

export function getCurrentUserId() {
  const stored = localStorage.getItem('userId') || localStorage.getItem('user_id')
  return stored ? String(stored) : null
}
