import { describe, expect, it, vi } from 'vitest';
import { adminJson, jsonBody } from '../src/api/adminHttp';
import { beginAdminLogin, completeAdminLogin, getAdminToken, getAdminSessionKey, getAdminSessionState, refreshAdminSession, logoutAdmin, getAdminLogoutError, retryAdminLogout, requestAdminLogin, expireAdminSession, setAdminToken, bindAdminIdentity } from '../src/api/adminSession';
import type { AdminAuth } from '../src/api/adminSession';
import { deferred, json } from './fixtures';

const auth = (access = 'access-a', refresh = 'refresh-a', id = 'actor-a', scope = 'OWNER'): AdminAuth => ({ accessToken: access, refreshToken: refresh, expiresIn: 1800, refreshExpiresIn: 3600, user: { id, role: 'ADMIN', fullName: 'QA' }, scope });
function login(value = auth()) { completeAdminLogin(value); return getAdminSessionKey(); }
const bearer = (init?: RequestInit) => new Headers(init?.headers).get('Authorization');
const body = (init?: RequestInit) => JSON.parse(init?.body as string) as Record<string, unknown>;

describe('admin token rotation and request fencing', () => {
  it('legacy access-only tabs can reauthenticate without losing actor-bound drafts', async () => {
    setAdminToken('legacy'); bindAdminIdentity('legacy', 'actor-a', 'OWNER'); vi.mocked(fetch).mockResolvedValue(json({}, 401));
    await expect(adminJson('legacy', '/admin/read')).rejects.toMatchObject({ status: 401 });
    expect(getAdminSessionKey()).toBe('legacy'); expect(getAdminSessionState()?.status).toBe('reauth');
    expect(completeAdminLogin(auth())).toBe(true); expect(getAdminSessionKey()).toBe('legacy');
  });
  it('malformed refresh success fails closed into reauthentication', async () => {
    const key = login(); vi.mocked(fetch).mockResolvedValue(new Response('not-json', { status: 200 }));
    await expect(refreshAdminSession(key)).rejects.toMatchObject({ status: 401 }); expect(getAdminToken()).toBe(''); expect(getAdminSessionState()?.status).toBe('reauth');
  });
  it('callbacks retaining a retired session key cannot send a new request after logout', async () => {
    const key = login(); vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 })); await logoutAdmin(key); vi.mocked(fetch).mockClear();
    await expect(adminJson(key, '/admin/write', jsonBody('POST', {}))).rejects.toMatchObject({ status: 401 }); expect(fetch).not.toHaveBeenCalled();
  });
  it('rotates a token pair once for concurrent 401s and keeps the UI session key', async () => {
    const key = login(), pending = deferred<Response>();
    const fetcher = vi.mocked(fetch).mockImplementation(async (url, init) => String(url).endsWith('/auth/refresh') ? pending.promise : bearer(init) === 'Bearer access-a' ? json({}, 401) : json({ ok: true }));
    const calls = [adminJson(key, '/admin/one'), adminJson(key, '/admin/two')];
    await vi.waitFor(() => expect(fetcher.mock.calls.filter(([url]) => String(url).endsWith('/auth/refresh'))).toHaveLength(1));
    pending.resolve(json(auth('access-b', 'refresh-b')));
    expect(await Promise.all(calls)).toEqual([{ ok: true }, { ok: true }]);
    expect(getAdminToken()).toBe('access-b'); expect(getAdminSessionKey()).toBe(key);
    expect(JSON.parse(sessionStorage.getItem('neora_admin_session_v2')!).refreshToken).toBe('refresh-b');
    expect(localStorage.length).toBe(0);
  });
  it('replays a write only after an explicit 401 with identical body and idempotency key', async () => {
    const key = login();
    const fetcher = vi.mocked(fetch).mockImplementation(async (url, init) => String(url).endsWith('/auth/refresh') ? json(auth('access-b', 'refresh-b')) : bearer(init) === 'Bearer access-a' ? json({}, 401) : json({ id: 'saved' }));
    const payload = { title: 'Draft', recipient: 'QA' };
    expect(await adminJson(key, '/admin/products', jsonBody('POST', payload, undefined, { 'Idempotency-Key': 'same-key' }))).toEqual({ id: 'saved' });
    const writes = fetcher.mock.calls.filter(([url]) => String(url).endsWith('/admin/products'));
    expect(writes).toHaveLength(2); expect(writes[0][1]?.body).toBe(writes[1][1]?.body);
    expect(writes[1][1]?.headers).toMatchObject({ 'Idempotency-Key': 'same-key', Authorization: 'Bearer access-b' });
  });
  it('does not retry an uncertain network write or a 5xx/403', async () => {
    const key = login();
    for (const failure of ['network', 503, 403] as const) {
      const fetcher = vi.mocked(fetch).mockReset();
      if (failure === 'network') fetcher.mockRejectedValue(new Error('offline')); else fetcher.mockResolvedValue(json({}, failure));
      await expect(adminJson(key, '/admin/write', jsonBody('POST', { title: 'Keep' }))).rejects.toBeInstanceOf(Error);
      expect(fetcher).toHaveBeenCalledTimes(1); expect(getAdminSessionKey()).toBe(key);
    }
  });
  it('a second resource 401 requests reauthentication without a refresh loop', async () => {
    const key = login();
    const fetcher = vi.mocked(fetch).mockImplementation(async url => String(url).endsWith('/auth/refresh') ? json(auth('access-b', 'refresh-b')) : json({}, 401));
    await expect(adminJson(key, '/admin/private')).rejects.toMatchObject({ status: 401 });
    expect(fetcher.mock.calls.filter(([url]) => String(url).endsWith('/auth/refresh'))).toHaveLength(1);
    await vi.waitFor(() => expect(fetcher.mock.calls.filter(([url]) => String(url).endsWith('/auth/logout')).map(([, init]) => body(init).refreshToken)).toContain('refresh-b'));
    expect(getAdminSessionState()?.status).toBe('reauth'); expect(getAdminToken()).toBe(''); expect(getAdminSessionKey()).toBe(key);
  });
  it('refresh rejection keeps a reauth identity but removes credentials', async () => {
    const key = login(); vi.mocked(fetch).mockResolvedValue(json({}, 401));
    await expect(refreshAdminSession(key)).rejects.toMatchObject({ status: 401 });
    expect(getAdminSessionKey()).toBe(key); expect(getAdminSessionState()?.status).toBe('reauth');
    expect(sessionStorage.getItem('admin_access_token')).toBeNull(); expect(sessionStorage.getItem('neora_admin_session_v2')).not.toContain('refresh-a');
    await expect(adminJson(key, '/admin/private')).rejects.toMatchObject({ status: 401 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('temporary refresh failure keeps form/session and allows a manual retry', async () => {
    const key = login(); vi.mocked(fetch).mockResolvedValueOnce(json({}, 503));
    await expect(refreshAdminSession(key)).rejects.toMatchObject({ status: 503 });
    expect(getAdminSessionState()?.status).toBe('active'); expect(getAdminSessionState()?.refreshError).toBeTruthy();
    vi.mocked(fetch).mockResolvedValueOnce(json(auth('access-b', 'refresh-b')));
    await refreshAdminSession(key); expect(getAdminToken()).toBe('access-b'); expect(getAdminSessionState()?.refreshError).toBeUndefined();
  });
  it('an aborted waiter does not cancel a shared refresh or send its mutation', async () => {
    const key = login(), pending = deferred<Response>(), controller = new AbortController();
    const fetcher = vi.mocked(fetch).mockImplementation(async (url, init) => String(url).endsWith('/auth/refresh') ? pending.promise : bearer(init) === 'Bearer access-a' ? json({}, 401) : json({ ok: true }));
    const aborted = adminJson(key, '/admin/write', jsonBody('POST', {}, controller.signal));
    const observed = expect(aborted).rejects.toBeInstanceOf(Error);
    const retained = adminJson(key, '/admin/keep');
    await vi.waitFor(() => expect(fetcher.mock.calls.some(([url]) => String(url).endsWith('/auth/refresh'))).toBe(true));
    controller.abort(); pending.resolve(json(auth('access-b', 'refresh-b')));
    await observed; expect(await retained).toEqual({ ok: true });
    expect(fetcher.mock.calls.filter(([url]) => String(url).endsWith('/admin/write'))).toHaveLength(1);
  });
  it('late success or 401 cannot expose old data or expire a replacement login', async () => {
    for (const status of [200, 401]) {
      const key = login(), pending = deferred<Response>(); vi.mocked(fetch).mockReturnValueOnce(pending.promise);
      const response = adminJson(key, '/admin/slow'); const rejected = expect(response).rejects.toBeInstanceOf(Error);
      login(auth('access-new', 'refresh-new', 'actor-new')); pending.resolve(json({ private: 'old' }, status));
      await rejected; expect(getAdminToken()).toBe('access-new');
    }
  });
  it('late rotation after logout is revoked rather than restoring a logged out session', async () => {
    const key = login(), pending = deferred<Response>();
    const fetcher = vi.mocked(fetch).mockImplementation(async url => String(url).endsWith('/auth/refresh') ? pending.promise : new Response(null, { status: 204 }));
    const refresh = refreshAdminSession(key); const rejected = expect(refresh).rejects.toBeInstanceOf(Error);
    const logout = logoutAdmin(key); expect(getAdminToken()).toBe('');
    pending.resolve(json(auth('late-access', 'late-refresh'))); await rejected; await logout;
    const revoked = fetcher.mock.calls.filter(([url]) => String(url).endsWith('/auth/logout')).map(([, init]) => body(init).refreshToken);
    expect(revoked).toContain('late-refresh'); expect(revoked).toContain('refresh-a'); expect(getAdminToken()).toBe(''); expect(getAdminLogoutError()).toBe('');
  });
  it('logout failure keeps an explicit server-revocation retry without an active session', async () => {
    const key = login(); vi.mocked(fetch).mockRejectedValueOnce(new Error('offline'));
    expect(await logoutAdmin(key)).toBe(false); expect(getAdminToken()).toBe(''); expect(getAdminSessionKey()).toBe(''); expect(getAdminLogoutError()).toContain('server chưa xác nhận');
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect(await retryAdminLogout()).toBe(true); expect(getAdminLogoutError()).toBe(''); expect(sessionStorage.getItem('neora_admin_pending_revocations')).toBeNull();
  });
  it('logout revokes the rotated token; a stale logout callback cannot log out a new actor', async () => {
    const key = login(); const fetcher = vi.mocked(fetch).mockResolvedValueOnce(json(auth('access-b', 'refresh-b'))).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await refreshAdminSession(key); await logoutAdmin(key);
    expect(body(fetcher.mock.calls[1][1]).refreshToken).toBe('refresh-b');
    login(auth('new', 'new-refresh', 'new-actor')); await logoutAdmin(key); expect(getAdminToken()).toBe('new');
  });
  it('resumes only the same actor AND scope and rejects stale login completions', async () => {
    const first = login(); expireAdminSession(first); expect(completeAdminLogin(auth('next', 'next-refresh'))).toBe(true); expect(getAdminSessionKey()).toBe(first);
    expireAdminSession(first); expect(completeAdminLogin(auth('next2', 'next-refresh2', 'actor-a', 'SUPPORT'))).toBe(false); expect(getAdminSessionKey()).not.toBe(first);
    const ticket = beginAdminLogin(); login(auth('replacement', 'replace-refresh', 'actor-b')); vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 204 }));
    expect(() => completeAdminLogin(auth('stale', 'stale-refresh'), ticket)).toThrow('Phiên đã thay đổi');
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled()); expect(getAdminToken()).toBe('replacement');
  });
  it('rejects refreshed CUSTOMER identity and revokes its newly issued token', async () => {
    const key = login(); const invalid = auth('wrong', 'wrong-refresh'); invalid.user.role = 'CUSTOMER';
    vi.mocked(fetch).mockResolvedValueOnce(json(invalid)).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(refreshAdminSession(key)).rejects.toMatchObject({ status: 401 });
    expect(getAdminSessionState()?.status).toBe('reauth'); expect(getAdminToken()).toBe('');
  });
  it('authenticates without Bearer and verifies actual actor/scope before session install', async () => {
    const fetcher = vi.mocked(fetch).mockResolvedValueOnce(json(auth())).mockResolvedValueOnce(json({ id: 'actor-a', scope: 'SUPPORT' }));
    const value = await requestAdminLogin('qa@example.test', 'Example123!');
    expect(value.scope).toBe('SUPPORT'); expect(bearer(fetcher.mock.calls[0][1])).toBeNull(); expect(bearer(fetcher.mock.calls[1][1])).toBe('Bearer access-a'); expect(getAdminToken()).toBe('');
  });
});
