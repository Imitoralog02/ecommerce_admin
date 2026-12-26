import type { ReportDataScope } from '../components/admin/ReportScopeSelect';
import { platformGet } from './adminPlatform';
import type { Page } from './adminPlatform';
import type { AdminOrder } from './adminOrders';

export interface ProductMetric { product_id: string; variant_count: number; available: number; held: number }
export interface WarehouseMetric { id: string; name: string; active: boolean; position: number; available: number; held: number }
export interface CatalogMetrics { products: ProductMetric[]; warehouses: WarehouseMetric[]; lowStockThreshold: number }
export interface InventoryProduct { id: string; title: string; piece_number: string; image_path: string | null; active: boolean; available: number; held: number; variant_count: number; warehouses: Record<string, number> }
export interface InventoryOverview { page: Page<InventoryProduct>; summary: { products: number; available: number; held: number; empty: number }; warehouses: { id: string; name: string; active: boolean }[]; lowStockThreshold: number; searchScope: 'ALL' }
export interface PeriodSummary { orders: number; ordered_value: number; customers: number; delivered: number; cod_receipts: number; collected: number }
export interface ReportDay { day: string; orders: number; ordered_value: number; collected: number }
export interface WorkspaceReport {
  from: string; to: string; timezone: string; current: PeriodSummary; previous: PeriodSummary;
  daily: ReportDay[]; previousDaily: ReportDay[]; recentOrders: AdminOrder[];
  statuses: { status: string; count: number }[];
  payments: { payment_type: string; count: number; ordered_value: number }[];
  channels: { channel: 'CUSTOMER' | 'ADMIN'; count: number }[];
  products: { product_id: string; title: string; units: number; item_value: number }[];
  areas: { area: string; orders: number; ordered_value: number }[];
}
export interface CustomerOrderSummary { user_id: string; order_count: number; delivered_value: number; collected: number; last_order_at: string | null }
export interface ProductSales { product_id: string; units: number }

export async function getCatalogMetrics(token: string, signal?: AbortSignal) {
  const result = await platformGet<CatalogMetrics>(token, '/admin/products/metrics', signal);
  if (!Array.isArray(result.products) || !Array.isArray(result.warehouses)) throw new Error('Cần cập nhật dịch vụ Catalog để đọc tồn kho tổng hợp.');
  return result;
}
export const getWorkspaceReport = (token: string, from: string, to: string, signal?: AbortSignal, dataScope:ReportDataScope='BUSINESS') => platformGet<WorkspaceReport>(token, `/admin/reports/workspace?${new URLSearchParams({ from, to, dataScope })}`, signal);
export async function getInventoryOverview(token: string, search: { page: number; keyword: string; stockFilter: 'ALL' | 'LOW' | 'EMPTY'; size?: number }, signal?: AbortSignal) {
  const params = new URLSearchParams({ page: String(search.page), size: String(search.size ?? 20), keyword: search.keyword, stockFilter: search.stockFilter });
  const result = await platformGet<InventoryOverview>(token, `/admin/warehouses/overview?${params}`, signal);
  if (result.searchScope !== 'ALL') throw new Error('Dịch vụ kho chưa hỗ trợ bảng phân bổ toàn bộ dữ liệu.');
  return result;
}
export const getCustomerOrderSummaries = (token: string, ids: string[], signal?: AbortSignal, dataScope:ReportDataScope='BUSINESS') => ids.length ? platformGet<CustomerOrderSummary[]>(token, `/admin/orders/customer-summary?${new URLSearchParams({ userIds: ids.join(','), dataScope })}`, signal) : Promise.resolve([]);
export const getProductSales = (token: string, signal?: AbortSignal) => platformGet<ProductSales[]>(token, '/admin/orders/product-sales', signal);
