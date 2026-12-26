import { API_BASE_URL } from './catalog';
import { adminSessionStorageKeys } from '../config/apiEnvironment';

const keys = adminSessionStorageKeys(import.meta.env.MODE);
const TOKEN_KEY = keys.token;
const SESSION_KEY = keys.session;
const REVOKE_KEY = keys.revocations;
const SESSION_EVENT = 'neora-admin-session';
export interface AdminAuth {
  accessToken: string; refreshToken: string; expiresIn: number; refreshExpiresIn: number;
  user: { id: string; role: string; fullName: string }; scope: string;
}
interface Session {
  key: string; epoch: string; accessToken: string; refreshToken?: string;
  actorId?: string; scope?: string; expiresAt?: number; status: 'active' | 'reauth'; refreshError?: string;
}
export class AdminSessionError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
let cachedRaw = '', cached: Session | null = null;
let revision = 0;
let identityRevision = 0;
let logoutError = '';
const retiredKeys = new Set<string>();
const flights = new Map<string, Promise<void>>();
const controllers = new Map<string, AbortController>();
function emit() { revision++; window.dispatchEvent(new Event(SESSION_EVENT)); }
function read(): Session | null {
  const raw = sessionStorage.getItem(SESSION_KEY) || '';
  const access = sessionStorage.getItem(TOKEN_KEY) || '';
  if (raw !== cachedRaw || (cached && cached.accessToken !== access)) {
    cachedRaw = raw; cached = null;
    if (raw) {
      try { const value = JSON.parse(raw) as Session; if (value.key && value.epoch && ['active', 'reauth'].includes(value.status)) cached = value; } catch { /* Legacy access-only sessions remain usable until expiry. */ }
    }
  }
  if (!raw) {
    if (!access) cached = null;
    else if (!cached || cached.accessToken !== access) cached = { key: access, epoch: access, accessToken: access, status: 'active' };
  }
  return cached;
}
function write(value: Session | null) {
  const previous = read();
  if (previous?.epoch !== value?.epoch) identityRevision++;
  if (previous && previous.key !== value?.key) { retiredKeys.add(previous.key); retiredKeys.add(previous.accessToken); }
  if (value) { retiredKeys.delete(value.key); retiredKeys.delete(value.accessToken); }
  if (retiredKeys.size > 256) { const first = retiredKeys.values().next().value; if (first) retiredKeys.delete(first); }
  cached = value; cachedRaw = value ? JSON.stringify(value) : '';
  if (value) {
    sessionStorage.setItem(SESSION_KEY, cachedRaw);
    if (value.accessToken) sessionStorage.setItem(TOKEN_KEY, value.accessToken); else sessionStorage.removeItem(TOKEN_KEY);
  } else { sessionStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(TOKEN_KEY); }
  emit();
}
function abort(epoch?: string) { if (epoch) { controllers.get(epoch)?.abort(); controllers.delete(epoch); } }
export function getAdminToken() { return read()?.accessToken || ''; }
export function getAdminSessionKey() { return read()?.key || ''; }
export function getAdminSessionRevision() { return revision; }
export function getAdminSessionState() { return read(); }
export function getAdminLogoutError() { return logoutError || (pendingRevocations().length ? 'Server chưa xác nhận thu hồi phiên trước. Hãy thử thu hồi lại.' : ''); }
export function setAdminToken(token: string) {
  abort(read()?.epoch); logoutError = '';
  write(token ? { key: token, epoch: crypto.randomUUID(), accessToken: token, status: 'active' } : null);
}
export function clearAdminToken(expectedToken?: string) {
  const current = read();
  if (expectedToken !== undefined && current?.key !== expectedToken && current?.accessToken !== expectedToken) return;
  abort(current?.epoch); write(null);
}
export function subscribeAdminSession(listener: () => void) {
  window.addEventListener(SESSION_EVENT, listener); window.addEventListener('storage', listener);
  return () => { window.removeEventListener(SESSION_EVENT, listener); window.removeEventListener('storage', listener); };
}
export function beginAdminLogin() { return { epoch: read()?.epoch, revision: identityRevision }; }
export function completeAdminLogin(auth: AdminAuth, ticket = beginAdminLogin()) {
  if (ticket.revision !== identityRevision || ticket.epoch !== read()?.epoch) {
    void revokeTokens([auth.refreshToken]); throw new AdminSessionError(401, 'Phiên đã thay đổi. Vui lòng đăng nhập lại.');
  }
  const old = read();
  const resumed = old?.status === 'reauth' && old.actorId === auth.user.id && old.scope === auth.scope;
  abort(old?.epoch); logoutError = '';
  write({ key: resumed ? old.key : crypto.randomUUID(), epoch: crypto.randomUUID(), accessToken: auth.accessToken,
    refreshToken: auth.refreshToken, actorId: auth.user.id, scope: auth.scope,
    expiresAt: Date.now() + auth.expiresIn * 1000, status: 'active' });
  return resumed;
}
export function captureAdminRequest(token: string) {
  const current = read();
  if (!current) {
    if (retiredKeys.has(token)) throw new AdminSessionError(401, 'Phiên đã kết thúc.');
    return null; // Standalone API consumers supply their own token.
  }
  if (current.key !== token && current.accessToken !== token) throw new AdminSessionError(401, 'Phiên đăng nhập đã thay đổi.');
  if (current.status !== 'active') throw new AdminSessionError(401, 'Đăng nhập lại để tiếp tục. Nội dung đang nhập vẫn được giữ trong tab này.');
  return current;
}
export function assertAdminRequestCurrent(request: Session | null) {
  if (request && (read()?.epoch !== request.epoch || read()?.status !== 'active')) throw new AdminSessionError(401, 'Phiên đăng nhập đã thay đổi.');
}
export function adminRequestSignal(request: Session | null, signal?: AbortSignal | null) {
  if (!request) return signal;
  let controller = controllers.get(request.epoch);
  if (!controller) { controller = new AbortController(); controllers.set(request.epoch, controller); }
  return signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
}
function expire(epoch: string) {
  const current = read(); if (!current || current.epoch !== epoch) return;
  abort(epoch);
  if (!current.actorId) { write(null); return; }
  write({ ...current, epoch: crypto.randomUUID(), accessToken: '', refreshToken: undefined, expiresAt: undefined, status: 'reauth', refreshError: undefined });
}
export function expireAdminSession(key: string) { const current = read(); if (current?.key === key) expire(current.epoch); }
export function bindAdminIdentity(key: string, actorId: string, scope: string) {
  const current = read();
  if (current?.key === key && current.status === 'active' && (!current.actorId || !current.scope)) write({ ...current, actorId, scope });
}
function pendingRevocations(): string[] {
  try { const value: unknown = JSON.parse(sessionStorage.getItem(REVOKE_KEY) || '[]'); return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []; } catch { return []; }
}
function queueRevocations(tokens: string[]) {
  const values = [...new Set([...pendingRevocations(), ...tokens.filter(Boolean)])];
  if (values.length) sessionStorage.setItem(REVOKE_KEY, JSON.stringify(values)); else sessionStorage.removeItem(REVOKE_KEY);
}
async function authPost(path: string, body: unknown, signal?: AbortSignal) {
  return fetch(`${API_BASE_URL}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body), cache: 'no-store', signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000) });
}
export async function revokeTokens(tokens: string[]) {
  queueRevocations(tokens);
  let failed = false;
  for (const token of [...new Set(tokens.filter(Boolean))]) {
    try {
      const response = await authPost('/auth/logout', { refreshToken: token });
      if (!response.ok && response.status !== 401) { failed = true; continue; }
      const rest = pendingRevocations().filter(value => value !== token);
      if (rest.length) sessionStorage.setItem(REVOKE_KEY, JSON.stringify(rest)); else sessionStorage.removeItem(REVOKE_KEY);
    } catch { failed = true; }
  }
  logoutError = failed || pendingRevocations().length ? 'Đã đóng phiên trên tab này, nhưng server chưa xác nhận thu hồi đầy đủ. Hãy thử thu hồi lại.' : '';
  emit(); return !logoutError;
}
export async function retryAdminLogout() { return revokeTokens(pendingRevocations()); }
export async function logoutAdmin(expectedKey?: string) {
  const current = read();
  if (!current || (expectedKey !== undefined && current.key !== expectedKey && current.accessToken !== expectedKey)) return;
  const inFlight = flights.get(current.epoch);
  queueRevocations(current.refreshToken ? [current.refreshToken] : []);
  clearAdminToken(current.key);
  if (inFlight) await inFlight.catch(() => undefined); // A late rotated token is revoked by refresh itself.
  return retryAdminLogout();
}
export async function refreshAdminSession(key: string) {
  const current = read();
  if (!current || current.key !== key || current.status !== 'active') throw new AdminSessionError(401, 'Phiên đã thay đổi.');
  const existing = flights.get(current.epoch); if (existing) return existing;
  if (!current.refreshToken) { expire(current.epoch); throw new AdminSessionError(401, 'Phiên cũ cần đăng nhập lại để bật tự làm mới.'); }
  const operation = (async () => {
    let response: Response;
    try { response = await authPost('/auth/refresh', { refreshToken: current.refreshToken }); }
    catch { assertAdminRequestCurrent(current); write({ ...read()!, refreshError: 'Không làm mới được phiên. Kiểm tra kết nối và thử lại; form vẫn được giữ.' }); throw new AdminSessionError(0, 'Không làm mới được phiên. Vui lòng thử lại.'); }
    if (!response.ok) {
      if ([400, 401, 403].includes(response.status)) { expire(current.epoch); throw new AdminSessionError(401, 'Phiên không còn hợp lệ. Đăng nhập lại để tiếp tục.'); }
      assertAdminRequestCurrent(current); write({ ...read()!, refreshError: 'Server chưa làm mới được phiên. Form vẫn được giữ; hãy thử lại.' });
      throw new AdminSessionError(response.status, 'Server chưa làm mới được phiên.');
    }
    let auth: AdminAuth;
    try { auth = await response.json() as AdminAuth; }
    catch (cause) { expire(current.epoch); throw new AdminSessionError(401, cause instanceof Error ? 'Phản hồi làm mới phiên không hợp lệ. Vui lòng đăng nhập lại.' : 'Không xác minh được phiên.'); }
    if (read()?.epoch !== current.epoch || read()?.status !== 'active') { await revokeTokens(auth.refreshToken ? [auth.refreshToken] : []); throw new AdminSessionError(401, 'Phiên đã thay đổi.'); }
    if (typeof auth.accessToken !== 'string' || !auth.accessToken || typeof auth.refreshToken !== 'string' || !auth.refreshToken || auth.user?.id !== current.actorId || auth.user.role !== 'ADMIN' || !(auth.expiresIn > 0)) {
      if (auth.refreshToken) await revokeTokens([auth.refreshToken]); expire(current.epoch);
      throw new AdminSessionError(401, 'Quyền hoặc tài khoản đã thay đổi. Vui lòng đăng nhập lại.');
    }
    write({ ...current, accessToken: auth.accessToken, refreshToken: auth.refreshToken, expiresAt: Date.now() + auth.expiresIn * 1000, refreshError: undefined });
  })();
  flights.set(current.epoch, operation);
  try { await operation; } finally { if (flights.get(current.epoch) === operation) flights.delete(current.epoch); }
}

export async function requestAdminLogin(email: string, password: string, signal?: AbortSignal): Promise<AdminAuth> {
  let response: Response;
  try { response = await authPost('/auth/login', { email, password }, signal); }
  catch (error) { if (signal?.aborted) throw error; throw new Error('Không kết nối được API Gateway.', { cause: error }); }
  if (!response.ok) throw new Error(response.status === 401 ? 'Email hoặc mật khẩu không đúng.' : `Đăng nhập thất bại (${response.status}).`);
  const auth = await response.json() as AdminAuth;
  try {
    if (signal?.aborted) throw signal.reason;
    if (auth.user?.role !== 'ADMIN') throw new Error('Tài khoản này không có quyền ADMIN.');
    if (!auth.accessToken || !auth.refreshToken || !auth.user.id || !(auth.expiresIn > 0)) throw new Error('Phản hồi đăng nhập chưa đủ dữ liệu phiên.');
    const access = await fetch(`${API_BASE_URL}/admin/access`, { headers: { Authorization: `Bearer ${auth.accessToken}` }, cache: 'no-store', signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000) });
    if (!access.ok) throw new Error('Không xác minh được quyền quản trị.');
    const scope = await access.json() as { id: string; scope: string };
    if (scope.id !== auth.user.id || !['OWNER', 'OPERATIONS', 'CATALOG', 'SUPPORT'].includes(scope.scope)) throw new Error('Phạm vi quản trị chưa hợp lệ.');
    return { ...auth, scope: scope.scope };
  } catch (error) { if (auth.refreshToken) await revokeTokens([auth.refreshToken]); throw error; }
}
