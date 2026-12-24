import type { NavPageId } from '../types/ecommerce';
export type AdminScope = 'OWNER' | 'OPERATIONS' | 'CATALOG' | 'SUPPORT';
export type Permission = 'products' | 'inventory' | 'categories' | 'flashSales' | 'promotions' | 'ordersRead' | 'ordersWrite' | 'returns' | 'customersRead' | 'customersWrite' | 'reviews' | 'tickets' | 'storefront' | 'campaigns' | 'staff' | 'reports' | 'ownSettings';
const grants: Record<Exclude<AdminScope, 'OWNER'>, ReadonlySet<Permission>> = {
  OPERATIONS: new Set(['ordersRead', 'ordersWrite', 'returns', 'customersRead', 'reports', 'ownSettings']),
  CATALOG: new Set(['products', 'inventory', 'categories', 'flashSales', 'storefront', 'ownSettings']),
  SUPPORT: new Set(['ordersRead', 'customersRead', 'reviews', 'tickets', 'promotions', 'campaigns', 'ownSettings']),
};
export function hasPermission(scope: AdminScope | null, permission: Permission) { return scope === 'OWNER' || (scope !== null && grants[scope].has(permission)); }
export function canOpenPage(scope: AdminScope | null, page: NavPageId) {
  switch (page) {
    case 'overview': case 'analytics': return hasPermission(scope, 'reports');
    case 'orders': return hasPermission(scope, 'ordersRead');
    case 'returns': return hasPermission(scope, 'returns');
    case 'products': return hasPermission(scope, 'products');
    case 'categories': return hasPermission(scope, 'categories');
    case 'inventory': return hasPermission(scope, 'inventory');
    case 'customers': return hasPermission(scope, 'customersRead');
    case 'promotions': return hasPermission(scope, 'promotions') || hasPermission(scope, 'flashSales');
    case 'app_storefront': return hasPermission(scope, 'storefront') || hasPermission(scope, 'campaigns');
    case 'reviews_support': return hasPermission(scope, 'reviews') || hasPermission(scope, 'tickets');
    case 'settings': return hasPermission(scope, 'ownSettings');
  }
}
export function firstPage(scope: AdminScope): NavPageId { return scope === 'CATALOG' ? 'products' : scope === 'SUPPORT' ? 'reviews_support' : 'overview'; }
