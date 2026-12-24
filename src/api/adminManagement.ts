import { adminJson, jsonBody } from './adminHttp';

export interface ManagedProduct {
  id: string; pieceNumber: string; title: string; brand: string; subCategory: string | null; category: string;
  price: number; originalPrice: number | null; composition: string | null; description: string | null;
  availableSizes: string[]; availableColors: string[]; colorNames: string[]; imageType: string | null;
  imagePath: string | null; tag: string | null; heroPiece: boolean; active: boolean;
  rating: number; reviewCount: number; soldCount: number; createdAt: string; updatedAt: string;
}
export interface ProductInput {
  pieceNumber: string; title: string; brand: string; subCategory: string; category: string; price: number; originalPrice: number | null;
  composition: string; description: string; sizes: string[]; colors: { name: string; code: string }[];
  imageType: string; imagePath: string; tag: string; heroPiece: boolean; active: boolean;
}
export interface Variant { id: string; product_id: string; size: string; color: string; available: number; active: boolean }
export interface StockMovement { id: string; variantId: string; orderId: string | null; operationKey: string; kind: string; quantity: number; deltaAvailable: number; availableAfter: number; actorType: string; actorId: string; reason: string | null; occurredAt: string }
export interface PromotionInput { code: string; title: string; type: 'PERCENT' | 'FIXED' | 'SHIPPING'; value: number; minSubtotal: number | null; maxDiscount: number | null; startsAt: string | null; endsAt: string | null; active: boolean; maxTotalUses: number | null; maxUsesPerUser: number | null }
export interface ManagedPromotion extends PromotionInput { totalUses: number }
export interface SaleOffer { productId: string; salePrice: number; quota: number }
export interface SaleInput { title: string; startsAt: string; endsAt: string; active: boolean; offers: SaleOffer[] }
export interface ManagedSale extends SaleInput { id: string }
export interface AdminProfile { id: string; email: string; fullName: string; phone: string | null; role: string; createdAt: string }
export interface AdminNotification { id: string; title: string; message: string; type: string; referenceId: string; read: boolean; createdAt: string }

const productPath = (id: string) => `/admin/products/${encodeURIComponent(id)}`;
export const listManagedProducts = (token: string, signal?: AbortSignal) => adminJson<ManagedProduct[]>(token, '/admin/products', { signal });
export const getManagedProduct = (token: string, id: string, signal?: AbortSignal) => adminJson<ManagedProduct>(token, productPath(id), { signal });
export const saveManagedProduct = (token: string, id: string | null, input: ProductInput, signal?: AbortSignal, key?: string) => adminJson<ManagedProduct>(token, id ? productPath(id) : '/admin/products', jsonBody(id ? 'PUT' : 'POST', input, signal, key ? { 'Idempotency-Key': key } : {}));
export const listVariants = (token: string, id: string, signal?: AbortSignal) => adminJson<Variant[]>(token, `${productPath(id)}/variants`, { signal });
export const listStockMovements = (token: string, id: string, page: number, signal?: AbortSignal) => adminJson<StockMovement[]>(token, `${productPath(id)}/stock-movements?page=${page}&size=100`, { signal });
export const createVariant = (token: string, id: string, size: string, color: string, signal?: AbortSignal) => adminJson<{ id: string }>(token, `${productPath(id)}/variants`, jsonBody('POST', { size, color }, signal));
export const setVariantActive = (token: string, id: string, size: string, color: string, active: boolean, signal?: AbortSignal) => adminJson<void>(token, `${productPath(id)}/variants/active`, jsonBody('PATCH', { size, color, active }, signal));
export const adjustStock = (token: string, id: string, input: { size: string; color: string; delta: number; reason: string }, key: string, signal?: AbortSignal) => adminJson<{ available: number }>(token, `${productPath(id)}/stock-adjustments`, jsonBody('POST', input, signal, { 'Idempotency-Key': key }));
export const listManagedPromotions = (token: string, signal?: AbortSignal) => adminJson<ManagedPromotion[]>(token, '/admin/promotions', { signal });
export const createPromotion = (token: string, input: PromotionInput, signal?: AbortSignal, key?: string) => adminJson<ManagedPromotion>(token, '/admin/promotions', jsonBody('POST', input, signal, key ? { 'Idempotency-Key': key } : {}));
export const setPromotionActive = (token: string, code: string, active: boolean, signal?: AbortSignal) => adminJson<ManagedPromotion>(token, `/admin/promotions/${encodeURIComponent(code)}/active`, jsonBody('PATCH', { active }, signal));
export const listManagedSales = (token: string, signal?: AbortSignal) => adminJson<ManagedSale[]>(token, '/admin/flash-sales', { signal });
export const createSale = (token: string, input: SaleInput, signal?: AbortSignal, key?: string) => adminJson<ManagedSale>(token, '/admin/flash-sales', jsonBody('POST', input, signal, key ? { 'Idempotency-Key': key } : {}));
export const setSaleActive = (token: string, id: string, active: boolean, signal?: AbortSignal) => adminJson<ManagedSale>(token, `/admin/flash-sales/${encodeURIComponent(id)}/active`, jsonBody('PATCH', { active }, signal));
export const getAdminProfile = (token: string, signal?: AbortSignal) => adminJson<AdminProfile>(token, '/me', { signal });
export const saveAdminProfile = (token: string, fullName: string, phone: string, signal?: AbortSignal) => adminJson<AdminProfile>(token, '/me', jsonBody('PUT', { fullName, phone }, signal));
export const getAdminNotifications = (token: string, signal?: AbortSignal) => adminJson<AdminNotification[]>(token, '/notifications', { signal });
export const readAdminNotification = (token: string, id: string, signal?: AbortSignal) => adminJson<AdminNotification>(token, `/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH', signal });
