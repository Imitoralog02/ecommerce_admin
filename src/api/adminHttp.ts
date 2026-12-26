import { API_BASE_URL } from './catalog';
import { adminRequestSignal, assertAdminRequestCurrent, captureAdminRequest, clearAdminToken, expireAdminSession, getAdminSessionState, refreshAdminSession, revokeTokens, AdminSessionError } from './adminSession';

export class AdminApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
export async function adminResponse(token: string, path: string, options: RequestInit = {}) {
  try {
    const session = captureAdminRequest(token);
    const signal = adminRequestSignal(session, options.signal);
    const send = async (access: string) => {
      signal?.throwIfAborted(); assertAdminRequestCurrent(session);
      const headers = new Headers(options.headers); headers.set('Accept', headers.get('Accept') || 'application/json'); headers.set('Authorization', `Bearer ${access}`);
      const names: Record<string, string> = { authorization: 'Authorization', accept: 'Accept', 'content-type': 'Content-Type', 'idempotency-key': 'Idempotency-Key' };
      const response = await fetch(`${API_BASE_URL}${path}`, { ...options, cache: 'no-store', signal, headers: Object.fromEntries([...headers].map(([name, value]) => [names[name] ?? name, value])) });
      signal?.throwIfAborted(); assertAdminRequestCurrent(session);
      return response;
    };
    let response = await send(session?.accessToken || token);
    if (response.status === 401 && session?.refreshToken) {
      const active = getAdminSessionState();
      if (active?.accessToken === session.accessToken) await refreshAdminSession(session.key);
      assertAdminRequestCurrent(session);
      if (options.body instanceof ReadableStream) throw new AdminApiError(409, 'Phiên đã làm mới. Hãy xác nhận gửi lại thao tác này.');
      response = await send(getAdminSessionState()!.accessToken);
    }
    if (!response.ok) {
      let message = response.status === 401 ? 'Phiên quản trị đã hết hạn. Vui lòng đăng nhập lại.' : response.status === 403 ? 'Tài khoản không có quyền quản trị mục này.' : `API trả về lỗi ${response.status}.`;
      try { const body = await response.json() as { message?: string }; if (typeof body.message === 'string' && response.status !== 401) message = body.message; } catch { /* Keep status-specific fallback. */ }
      if (response.status === 401) {
        if (session?.refreshToken) {
          const refresh = getAdminSessionState()?.refreshToken;
          expireAdminSession(session.key);
          if (refresh) void revokeTokens([refresh]);
          throw new AdminApiError(401, message);
        }
        if (session?.actorId) expireAdminSession(session.key); else clearAdminToken(token);
      }
      throw new AdminApiError(response.status, message);
    }
    return response;
  } catch (error) {
    if (error instanceof AdminApiError) throw error;
    if (error instanceof AdminSessionError) throw new AdminApiError(error.status, error.message);
    if (options.signal?.aborted || error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new AdminApiError(0, 'Không kết nối được API Gateway. Vui lòng thử lại.');
  }
}
export async function adminJson<T>(token: string, path: string, options: RequestInit = {}): Promise<T> {
  try {
    const session = captureAdminRequest(token);
    const response = await adminResponse(token, path, options);
    const text = await response.text(); assertAdminRequestCurrent(session);
    return (text ? JSON.parse(text) : undefined) as T;
  } catch (error) { if (error instanceof AdminSessionError) throw new AdminApiError(error.status, error.message); throw error; }
}
export function jsonBody(method: string, body: unknown, signal?: AbortSignal, extraHeaders: Record<string, string> = {}): RequestInit {
  return { method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...extraHeaders }, signal };
}
