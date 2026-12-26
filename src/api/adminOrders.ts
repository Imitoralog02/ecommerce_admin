import type { ReportDataScope } from '../components/admin/ReportScopeSelect';
import { requestAdminLogin } from './adminSession';
import { adminJson, jsonBody } from './adminHttp';

export interface BackendOrder {
  id: string; status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'ABANDONED';
  inventoryState: string;
  items: { productId: string; title: string; quantity: number; unitPrice: number; selectedSize: string; selectedColor: string; imagePath?: string | null; subtotal?: number }[];
  total: number; paymentType: string; recipientName: string; phone: string; addressLine: string;
  trackingNumber: string | null; estimatedDelivery?: string | null; createdAt: string;
  subtotal?: number; discount?: number; shippingFee?: number; couponCode?: string | null; updatedAt?: string;
}
export interface AdminOrder { userId: string; order: BackendOrder }
export interface AdminOrdersPage { content: AdminOrder[]; page: number; totalElements: number; totalPages: number }
export interface OrderSearch { dataScope?: ReportDataScope; page: number; keyword: string; status: BackendOrder['status'] | ''; customerId?: string; from?: string; to?: string; paymentType?: string; size?: number }
export interface OrderSearchPage extends AdminOrdersPage {
  searchScope: 'ALL';
  summary: { total: number; needsAction: number; shipped: number; delivered: number; statusCounts?: Partial<Record<BackendOrder['status'], number>> };
}
export interface OrderEvent { eventId: string; sequence: number; fromStatus: string | null; toStatus: string | null; eventType: string; actorType: string | null; occurredAt: string; reasonCode: string | null }
export interface CodReceipt { orderId: string; amountDue: number; amountCollected: number; currency: string; status: string; collectionReference: string | null; collectedBy: string | null; collectedAt: string | null; legacyUnverified: boolean }
export interface FulfillmentUpdate { status: 'PROCESSING' | 'SHIPPED' | 'DELIVERED'; trackingNumber: string | null; estimatedDelivery: string | null; codCollection?: { amount: number; reference: string } }

export const loginAdmin = requestAdminLogin;
export const listAdminOrders = (token: string, page: number, signal?: AbortSignal) => adminJson<AdminOrdersPage>(token, `/admin/orders?page=${page}&size=20`, { signal });
export async function searchAdminOrders(token: string, search: OrderSearch, signal?: AbortSignal) {
  const params = new URLSearchParams({ page: String(search.page), size: String(search.size ?? 20) });
  if (search.keyword.trim()) params.set('keyword', search.keyword.trim());
  if (search.status) params.set('status', search.status);
  for (const key of ['customerId', 'from', 'to', 'paymentType', 'dataScope'] as const) if (search[key]) params.set(key, search[key]!);
  const result = await adminJson<OrderSearchPage>(token, `/admin/orders?${params}`, { signal });
  if (result.searchScope !== 'ALL' || !result.summary) throw new Error('Dịch vụ đơn hàng chưa hỗ trợ tìm kiếm toàn bộ dữ liệu. Cần cập nhật Order Service.');
  return result;
}
export const getAdminOrder = (token: string, id: string, signal?: AbortSignal) => adminJson<AdminOrder>(token, `/admin/orders/${encodeURIComponent(id)}`, { signal });
export const getOrderEvents = (token: string, id: string, signal?: AbortSignal) => adminJson<OrderEvent[]>(token, `/orders/${encodeURIComponent(id)}/events`, { signal });
export const getCodReceipt = (token: string, id: string, signal?: AbortSignal) => adminJson<CodReceipt>(token, `/orders/${encodeURIComponent(id)}/payment`, { signal });
export const advanceOrder = (token: string, id: string, input: FulfillmentUpdate, signal?: AbortSignal) => adminJson<BackendOrder>(token, `/orders/${encodeURIComponent(id)}/fulfillment`, jsonBody('PATCH', input, signal));
export async function allAdminOrders(token: string, signal?: AbortSignal) {
  const first = await listAdminOrders(token, 0, signal); const orders = new Map(first.content.map(o => [o.order.id, o]));
  if (first.totalPages > 500) throw new Error('Số đơn vượt phạm vi báo cáo trong trình duyệt. Cần API báo cáo chuyên biệt.');
  for (let page = 1; page < first.totalPages; page++) { if (signal?.aborted) throw signal.reason; const next = await listAdminOrders(token, page, signal); next.content.forEach(o => orders.set(o.order.id, o)); }
  return [...orders.values()];
}
