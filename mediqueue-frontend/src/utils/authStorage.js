// Dedicated sessionStorage helper for JWT authentication.
// Uses sessionStorage so bearer tokens clear automatically when the tab closes
// and never interferes with unrelated localStorage dashboard demo data.

const TOKEN_KEY = "mediqueue_access_token";
const USER_KEY = "mediqueue_auth_user";
const LEGACY_DEMO_AUTH_KEY = "mediqueue_demo_session";

export function getStoredToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const raw = window.sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(token, user) {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_KEY, token);
    }
    if (user) {
      window.sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore storage quota/privacy mode errors.
  }
}

export function clearStoredSession() {
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(USER_KEY);
    // Clean up legacy Phase-0 frontend-only auth key if present.
    window.localStorage.removeItem(LEGACY_DEMO_AUTH_KEY);
  } catch {
    // Ignore storage removal errors.
  }
}
