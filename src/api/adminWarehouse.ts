import { platformGet } from './adminPlatform';
import type { Page } from './adminPlatform';

export interface WarehouseStock {
  variant_id: string; product_id: string; piece_number: string; title: string;
  size: string; color: string; available: number; held: number; active: boolean;
}
export interface StockSearch { page: number; keyword: string; stockFilter: 'ALL' | 'HELD' | 'EMPTY' }
export interface StockSearchPage extends Page<WarehouseStock> {
  searchScope: 'ALL';
  summary: { variants: number; available: number; held: number; empty: number };
}

export async function searchWarehouseStock(token: string, warehouseId: string, search: StockSearch, signal?: AbortSignal) {
  const params = new URLSearchParams({ page: String(search.page), size: '50', stockFilter: search.stockFilter });
  if (search.keyword.trim()) params.set('keyword', search.keyword.trim());
  const result = await platformGet<StockSearchPage>(token, `/admin/warehouses/${encodeURIComponent(warehouseId)}/stock/search?${params}`, signal);
  if (result.searchScope !== 'ALL' || !result.summary) throw new Error('Dịch vụ kho chưa hỗ trợ tìm kiếm toàn bộ dữ liệu. Cần cập nhật Catalog Service.');
  return result;
}
