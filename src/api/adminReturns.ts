import type { ReportDataScope } from '../components/admin/ReportScopeSelect';
import { adminResponse as request, AdminApiError } from './adminHttp';
export { AdminApiError } from './adminHttp';

import type { AdminOrder } from './adminOrders';

export type ReturnStatus = 'SUBMITTED' | 'APPROVED' | 'RETURN_IN_TRANSIT' | 'RECEIVED'
  | 'EXCHANGE_SHIPPED' | 'COMPLETED' | 'REFUND_RECORDED' | 'REJECTED' | 'CANCELLED';
export type ReturnSolution = 'EXCHANGE' | 'REFUND';
export type ReturnReason = 'SIZE' | 'QUALITY' | 'NOT_AS_DESCRIBED' | 'CHANGE_OF_MIND' | 'OTHER';

export interface ReturnCase {
  id: string;
  orderId: string;
  reason: ReturnReason;
  solution: ReturnSolution;
  note: string;
  status: ReturnStatus;
  maxRefundAmount: number;
  refundAmount: number | null;
  resolutionReference: string | null;
  createdAt: string;
  updatedAt: string;
  items: { productId: string; title: string; selectedSize: string; selectedColor: string; quantity: number; targetSize: string | null }[];
  imageIds: string[];
  events: { sequence: number; status: ReturnStatus; note: string; createdAt: string }[];
}
export interface ReturnPage { content: ReturnCase[]; page: number; size: number; totalElements: number; totalPages: number }
export interface ReturnStatusUpdate { status: ReturnStatus; note: string; reference?: string; amount?: number }

export async function listAdminReturns(token: string, page: number, signal?: AbortSignal, dataScope?:ReportDataScope): Promise<ReturnPage> {
  return (await request(token, `/admin/returns?page=${page}&size=20${dataScope ? `&dataScope=${dataScope}` : ''}`, { signal })).json();
}
export async function getAdminReturn(token: string, id: string, signal?: AbortSignal): Promise<ReturnCase> {
  return (await request(token, `/admin/returns/${encodeURIComponent(id)}`, { signal })).json();
}
export async function updateAdminReturn(token: string, id: string, update: ReturnStatusUpdate, signal?: AbortSignal): Promise<ReturnCase> {
  return (await request(token, `/admin/returns/${encodeURIComponent(id)}/status`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(update), signal,
  })).json();
}
export async function getReturnOrder(token: string, id: string, signal?: AbortSignal): Promise<AdminOrder> {
  return (await request(token, `/admin/orders/${encodeURIComponent(id)}`, { signal })).json();
}
export async function getAdminEvidence(token: string, id: string, image: string, signal?: AbortSignal): Promise<Blob> {
  const response = await request(token, `/admin/returns/${encodeURIComponent(id)}/images/${encodeURIComponent(image)}`, { signal });
  if (response.headers.get('content-type')?.split(';')[0].trim() !== 'image/jpeg') {
    throw new AdminApiError(502, 'Dữ liệu ảnh minh chứng không hợp lệ.');
  }
  return response.blob();
}
