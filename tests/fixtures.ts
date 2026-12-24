import type { ReturnCase } from '../src/api/adminReturns';
export const ID = 'aabbccdd-1234-4567-89ab-123456789abc';
export const PHOTO = '11223344-1234-4567-89ab-123456789abc';
export function caseData(overrides: Partial<ReturnCase> = {}): ReturnCase {
  return {
    id: ID, orderId: 'order-fixture', status: 'SUBMITTED', solution: 'REFUND', reason: 'QUALITY',
    note: 'Đường may chưa đạt', maxRefundAmount: 90000, refundAmount: null, resolutionReference: null,
    createdAt: '2026-12-22T10:00:00Z', updatedAt: '2026-12-22T10:00:00Z',
    items: [{ productId: 'p', title: 'Đầm NÉORA', selectedSize: 'M', selectedColor: 'Đen', quantity: 1, targetSize: null }], imageIds: [],
    events: [{ sequence: 1, status: 'SUBMITTED', note: 'Đã tiếp nhận yêu cầu', createdAt: '2026-12-22T10:00:00Z' }], ...overrides,
  };
}
export function pageData(content = [caseData()], page = 0, totalPages = 1) {
  return { content, page, totalPages, totalElements: content.length, size: 20 };
}
export function json(value: unknown, status = 200) { return new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } }); }
export function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}
