import { adminJson, adminResponse, jsonBody } from './adminHttp';
import { API_BASE_URL } from './catalog';
export interface Page<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number }
export interface Category { id: string; name: string; parent_id: string | null; description: string; position: number; visible: boolean; product_count?: number }
export interface CatalogImage { id: string; url: string; width: number; height: number; archived: boolean; sizeBytes: number }
export interface Banner { id: string; title: string; subtitle: string; cta_text: string; badge_text: string; theme: string; image_id: string | null; target_type: string; target_value: string | null; position: number; active: boolean; starts_at: string | null; ends_at: string | null }
export interface Customer { id: string; email: string; full_name: string; phone: string | null; enabled: boolean; note: string; admin_scope?: string; tier?: string; points?: number; created_at?: string }
export interface Review { id: string; product_id: string; order_id: string; rating: number; comment: string; status: string; shop_reply: string | null; moderation_reason: string | null; imageIds: string[] }
export interface Ticket { id: string; user_id: string; order_id: string | null; subject: string; topic: string; status: string; priority: string; imageIds?: string[]; messages?: { id: string; actor_type: string; body: string; created_at: string }[] }
export interface Campaign { id: string; title: string; message: string; status: 'DRAFT' | 'SENT' | 'CANCELLED'; recipients: number; read_count: number }
export interface StorefrontConfig { app_name: string; support_email: string; hotline: string; low_stock_threshold: number }
export interface Audit { id: string; actor_id: string; action: string; resource_id: string; created_at: string }
export const platformGet = <T>(token: string, path: string, signal?: AbortSignal) => adminJson<T>(token, path, { signal });
export const platformSave = <T = void>(token: string, path: string, method: string, input: unknown, signal?: AbortSignal, key?: string) => adminJson<T>(token, path, jsonBody(method, input, signal, key ? { 'Idempotency-Key': key } : {}));
export const platformDelete = (token: string, path: string, signal?: AbortSignal) => adminJson<void>(token, path, { method: 'DELETE', signal });
export function catalogImageUrl(path: string) {
  if (path.startsWith('/api/v1/')) return `${API_BASE_URL.replace(/\/api\/v1\/?$/, '')}${path}`;
  return path;
}
export async function uploadCatalogImage(token: string, file: File, key: string, signal?: AbortSignal) {
  if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 8 * 1024 * 1024) throw new Error('Chọn ảnh JPEG/PNG tối đa 8 MB.');
  const body = new FormData(); body.append('file', file); body.append('publish', 'true');
  return adminJson<CatalogImage>(token, '/admin/catalog-images', { method: 'POST', body, signal, headers: { 'Idempotency-Key': key } });
}
export async function privateAdminImage(token: string, path: string, signal: AbortSignal) {
  const response = await adminResponse(token, path, { signal, headers: { Accept: 'image/jpeg' } });
  return response.blob();
}
