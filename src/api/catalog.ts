import { resolveApiBaseUrl } from '../config/apiEnvironment';

export const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL, import.meta.env.MODE, typeof window === 'undefined' ? undefined : window.location.origin);

export interface CatalogProduct {
  id: string;
  pieceNumber: string;
  title: string;
  brand: string;
  category: string;
  subCategory: string;
  price: number;
  originalPrice: number | null;
  description: string;
  availableSizes: string[];
  colorNames: string[];
  imagePath: string | null;
  rating: number;
  reviewCount: number;
  soldCount: number;
  updatedAt: string;
}

export interface CatalogPage {
  content: CatalogProduct[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface CatalogCategory {
  name: string;
  productCount: number;
}

export interface Availability {
  productId: string;
  size: string;
  color: string;
  available: number;
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { signal, headers: { Accept: 'application/json' } });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('Không kết nối được API Gateway. Kiểm tra backend tại localhost:8080.', { cause: error });
  }
  if (!response.ok) {
    let message = `API trả về lỗi ${response.status}`;
    try {
      const body = await response.json() as { message?: string; detail?: string };
      message = body.message || body.detail || message;
    } catch { /* response is not JSON */ }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export function getProducts(params: { page: number; size: number; keyword?: string; category?: string }, signal?: AbortSignal) {
  const query = new URLSearchParams({ page: String(params.page), size: String(params.size) });
  if (params.keyword) query.set('keyword', params.keyword);
  if (params.category) query.set('category', params.category);
  return getJson<CatalogPage>(`/products?${query}`, signal);
}

export function getCategories(signal?: AbortSignal) {
  return getJson<CatalogCategory[]>('/categories', signal);
}

export function getAvailability(productId: string, size: string, color: string, signal?: AbortSignal) {
  const query = new URLSearchParams({ size, color });
  return getJson<Availability>(`/products/${encodeURIComponent(productId)}/availability?${query}`, signal);
}
