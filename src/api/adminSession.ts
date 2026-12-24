const TOKEN_KEY = 'admin_access_token';
const SESSION_EVENT = 'neora-admin-session';

export function getAdminToken(): string {
  return sessionStorage.getItem(TOKEN_KEY) || '';
}

export function setAdminToken(token: string) {
  sessionStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function clearAdminToken(expectedToken?: string) {
  if (expectedToken !== undefined && getAdminToken() !== expectedToken) return;
  sessionStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function subscribeAdminSession(listener: () => void) {
  window.addEventListener(SESSION_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(SESSION_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}
