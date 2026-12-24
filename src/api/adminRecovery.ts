import { API_BASE_URL } from './catalog';
import { jsonBody } from './adminHttp';

async function recovery(path: string, body: Record<string, string>, signal: AbortSignal) {
  let response: Response;
  try { response = await fetch(API_BASE_URL + path, { ...jsonBody('POST', body, signal), cache: 'no-store' }); }
  catch (error) { if (signal.aborted) throw error; throw new Error('Không kết nối được API Gateway. Vui lòng thử lại.', { cause: error }); }
  if (!response.ok) {
    let message = 'Không thể khôi phục mật khẩu (' + response.status + ').';
    try { const data = await response.json() as { message?: string }; if (data.message) message = data.message; } catch { /* Keep fallback. */ }
    throw new Error(message);
  }
}
export const requestAdminPasswordReset = (email: string, signal: AbortSignal) => recovery('/auth/password-reset/request', { email }, signal);
export const confirmAdminPasswordReset = (email: string, code: string, newPassword: string, signal: AbortSignal) => recovery('/auth/password-reset/confirm', { email, code, newPassword }, signal);
