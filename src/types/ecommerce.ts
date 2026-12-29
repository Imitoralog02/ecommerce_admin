export type NavPageId =
  | 'overview'
  | 'orders'
  | 'returns'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'customers'
  | 'promotions'
  | 'app_storefront'
  | 'reviews_support'
  | 'analytics'
  | 'settings';

export type DateRangePreset = 'today' | '7d' | '30d' | 'quarter';

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  variant: 'success' | 'info' | 'warning' | 'danger';
}

export interface RevenueSeriesPoint {
  label: string;
  revenue: number;
  prevRevenue: number;
  orders: number;
  prevOrders: number;
}
