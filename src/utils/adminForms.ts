import type { ManagedProduct, ProductInput, PromotionInput, SaleInput } from '../api/adminManagement';

export function integer(value: string, label: string, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const n = Number(value); if (!/^-?\d+$/.test(value.trim()) || !Number.isSafeInteger(n) || n < min || n > max) throw new Error(`${label} phải là số nguyên từ ${min} đến ${max}.`); return n;
}
export function localDate(value: string) { if (!value) return null; const date = new Date(value); if (!Number.isFinite(date.getTime())) throw new Error('Ngày giờ không hợp lệ.'); return date.toISOString(); }
export function localDateInput(value: string | null) { if (!value) return ''; const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
export function productInput(form: HTMLFormElement, original: ManagedProduct | null, colors: { name: string; code: string }[]): ProductInput {
  const f = new FormData(form); const text = (key: string) => String(f.get(key) ?? '').trim();
  const sizes = text('sizes').split(',').map(s => s.trim()).filter(Boolean);
  const normalized = colors.map(c => ({ name: c.name.trim(), code: c.code.trim() }));
  if (new Set(sizes).size !== sizes.length || !sizes.length || !normalized.length || new Set(normalized.map(c => c.name)).size !== normalized.length) throw new Error('Size/màu không được trống hoặc trùng.');
  if (normalized.some(c => !c.name || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(c.code))) throw new Error('Mỗi màu cần tên và mã màu hex hợp lệ.');
  const imagePath = text('imagePath');
  if (imagePath && !/^(assets\/|https?:\/\/|\/api\/v1\/catalog-images\/)/.test(imagePath)) throw new Error('Ảnh phải là asset hoặc URL công khai; ảnh riêng tư không dùng cho catalog.');
  return { pieceNumber: text('pieceNumber'), title: text('title'), brand: text('brand'), category: text('category'), subCategory: text('subCategory'),
    price: integer(text('price'), 'Giá bán', 1), originalPrice: text('originalPrice') ? integer(text('originalPrice'), 'Giá gốc') : null,
    composition: text('composition'), description: text('description'), imageType: text('imageType'), imagePath, tag: text('tag'),
    sizes, colors: normalized, heroPiece: f.has('heroPiece'), active: original !== null && f.has('active') };
}
export function promotionInput(form: HTMLFormElement): PromotionInput {
  const f = new FormData(form); const text = (key: string) => String(f.get(key) ?? '').trim();
  const type = text('type') as PromotionInput['type'];
  const raw = text('value'), value = Number(raw);
  if (!/^\d+(\.\d{1,2})?$/.test(raw) || !Number.isFinite(value) || value <= 0 || !['PERCENT', 'FIXED', 'SHIPPING'].includes(type) || (type === 'PERCENT' && value > 100)) throw new Error('Giá trị ưu đãi không hợp lệ (phần trăm tối đa 100).');
  const startsAt = localDate(text('startsAt')), endsAt = localDate(text('endsAt'));
  if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) throw new Error('Ngày kết thúc phải sau ngày bắt đầu.');
  return { code: text('code').toUpperCase(), title: text('title'), type, value, minSubtotal: text('minSubtotal') ? integer(text('minSubtotal'), 'Đơn tối thiểu') : null,
    maxDiscount: text('maxDiscount') ? integer(text('maxDiscount'), 'Giảm tối đa') : null, startsAt, endsAt, active: false,
    maxTotalUses: text('maxTotalUses') ? integer(text('maxTotalUses'), 'Tổng lượt', 1) : null, maxUsesPerUser: text('maxUsesPerUser') ? integer(text('maxUsesPerUser'), 'Lượt mỗi người', 1) : null };
}
export function saleInput(form: HTMLFormElement, offers: { productId: string; salePrice: string; quota: string }[], products: ManagedProduct[]): SaleInput {
  const f = new FormData(form), startsAt = localDate(String(f.get('startsAt') ?? '')), endsAt = localDate(String(f.get('endsAt') ?? ''));
  if (!startsAt || !endsAt || new Date(endsAt) <= new Date(startsAt)) throw new Error('Khoảng thời gian flash sale không hợp lệ.');
  if (!offers.length || new Set(offers.map(o => o.productId)).size !== offers.length) throw new Error('Mỗi sản phẩm chỉ được xuất hiện một lần.');
  const normalized = offers.map(o => { const p = products.find(p => p.id === o.productId), price = integer(o.salePrice, 'Giá sale', 1); if (!p || price >= p.price) throw new Error('Giá sale phải thấp hơn giá thường của sản phẩm.'); return { productId: o.productId, salePrice: price, quota: integer(o.quota, 'Suất sale', 1, 1_000_000) }; });
  return { title: String(f.get('title') ?? '').trim(), startsAt, endsAt, offers: normalized, active: false };
}

