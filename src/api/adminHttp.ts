import { API_BASE_URL } from './catalog';
import { clearAdminToken } from './adminSession';

export class AdminApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
export async function adminResponse(token: string, path: string, options: RequestInit = {}) {
  let response: Response;
  try { response = await fetch(`${API_BASE_URL}${path}`, { ...options, cache: 'no-store', headers: { Accept: 'application/json', ...options.headers, Authorization: `Bearer ${token}` } }); }
  catch (error) { if (options.signal?.aborted) throw error; throw new AdminApiError(0, 'Không kết nối được API Gateway. Vui lòng thử lại.'); }
  if (options.signal?.aborted) throw options.signal.reason;
  if (!response.ok) {
    let message = response.status === 401 ? 'Phiên quản trị đã hết hạn. Vui lòng đăng nhập lại.' : response.status === 403 ? 'Tài khoản không có quyền quản trị mục này.' : `API trả về lỗi ${response.status}.`;
    try { const body = await response.json() as { message?: string }; if (typeof body.message === 'string' && response.status !== 401) message = body.message; } catch { /* Keep status-specific fallback. */ }
    if (response.status === 401) clearAdminToken(token);
    throw new AdminApiError(response.status, message);
  }
  return response;
}
export async function adminJson<T>(token: string, path: string, options: RequestInit = {}): Promise<T> {
  const response = await adminResponse(token, path, options);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
export function jsonBody(method: string, body: unknown, signal?: AbortSignal, extraHeaders: Record<string, string> = {}): RequestInit {
  return { method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...extraHeaders }, signal };
}
