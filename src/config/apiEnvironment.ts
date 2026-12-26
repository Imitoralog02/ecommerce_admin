export function resolveApiBaseUrl(value: string | undefined, mode: string, pageOrigin?: string): string {
  if (!['development', 'test', 'staging', 'production'].includes(mode)) throw new Error('Use development, staging or production Vite mode.');
  const base = value ?? '/api/v1';
  if (['staging', 'production'].includes(mode) && pageOrigin && new URL(pageOrigin).protocol !== 'https:') {
    throw new Error('Staging/production admin must be served over HTTPS. Use development mode for local HTTP previews.');
  }
  if (base === '/api/v1' || base === '/api/v1/') return '/api/v1';
  let url: URL;
  try { url = new URL(base); } catch { throw new Error('VITE_API_BASE_URL must be /api/v1 or an absolute API URL.'); }
  if (base.trim() !== base || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname.replace(/\/+$/, '') !== '/api/v1') {
    throw new Error('VITE_API_BASE_URL must end in /api/v1 without credentials, query or fragment.');
  }
  if (['staging', 'production'].includes(mode)) {
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (url.protocol !== 'https:' || host === 'localhost' || host.endsWith('.localhost') || host.startsWith('127.') || ['::1', '0.0.0.0', '10.0.2.2', '10.0.3.2'].includes(host)) {
      throw new Error('Staging/production VITE_API_BASE_URL must use HTTPS outside localhost/emulator.');
    }
  }
  return base.replace(/\/+$/, '');
}

export function adminSessionStorageKeys(mode: string) {
  if (!['development', 'test', 'staging', 'production'].includes(mode)) throw new Error('Unknown admin session environment.');
  const prefix = ['staging', 'production'].includes(mode) ? `${mode}:` : '';
  return { token: `${prefix}admin_access_token`, session: `${prefix}neora_admin_session_v2`, revocations: `${prefix}neora_admin_pending_revocations` };
}
