import { describe, expect, it, vi } from 'vitest';
import { adjustStock, createPromotion, createSale, createVariant, getManagedProduct, listManagedProducts, listStockMovements, listVariants, readAdminNotification, saveAdminProfile, saveManagedProduct, setPromotionActive, setSaleActive, setVariantActive } from '../src/api/adminManagement';
import { advanceOrder, allAdminOrders, getCodReceipt, getOrderEvents } from '../src/api/adminOrders';
import { integer, localDate, productInput, promotionInput, saleInput } from '../src/utils/adminForms';
import { json } from './fixtures';
import { product, productWrite, orderRow } from './managementFixtures';

describe('remaining backend contracts', () => {
  it('maps admin product CRUD and preserves draft flag without immutable fields', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async () => json(product()));
    await listManagedProducts('admin'); await getManagedProduct('admin', 'p &'); await saveManagedProduct('admin', null, productWrite()); await saveManagedProduct('admin', 'p &', productWrite());
    expect(fetcher.mock.calls.map(([path]) => path)).toEqual(['/api/v1/admin/products', '/api/v1/admin/products/p%20%26', '/api/v1/admin/products', '/api/v1/admin/products/p%20%26']);
    expect(fetcher.mock.calls[2][1]?.method).toBe('POST'); expect(fetcher.mock.calls[3][1]?.method).toBe('PUT');
    const body = JSON.parse(fetcher.mock.calls[3][1]?.body as string); expect(body).toEqual(productWrite()); expect(body).not.toHaveProperty('soldCount');
  });
  it('uses raw variant endpoints, paged stock history and empty-body PATCH', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async () => new Response(null, { status: 200 }));
    await listVariants('admin', 'p &'); await listStockMovements('admin', 'p &', 2); await createVariant('admin', 'p &', 'M', 'Đen'); await setVariantActive('admin', 'p &', 'M', 'Đen', false);
    expect(fetcher.mock.calls.map(([path]) => path)).toEqual(['/api/v1/admin/products/p%20%26/variants', '/api/v1/admin/products/p%20%26/stock-movements?page=2&size=100', '/api/v1/admin/products/p%20%26/variants', '/api/v1/admin/products/p%20%26/variants/active']);
    expect(JSON.parse(fetcher.mock.calls[3][1]?.body as string)).toEqual({ size: 'M', color: 'Đen', active: false });
  });
  it('stock adjustment sends stable key and signed delta, never an absolute replacement', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async () => json({ available: 3 }));
    await adjustStock('admin', 'p', { size: 'M', color: 'Đen', delta: -2, reason: 'Kiểm kê' }, 'test-key-123');
    expect(fetcher.mock.calls[0][1]?.headers).toMatchObject({ Authorization: 'Bearer admin', 'Idempotency-Key': 'test-key-123' });
    expect(JSON.parse(fetcher.mock.calls[0][1]?.body as string)).toEqual({ size: 'M', color: 'Đen', delta: -2, reason: 'Kiểm kê' });
  });
  it('campaign and voucher creation are separate from activation', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async () => json({}));
    await createPromotion('admin', { code: 'NEORA', title: 'Test', type: 'PERCENT', value: 10, minSubtotal: null, maxDiscount: null, startsAt: null, endsAt: null, maxTotalUses: null, maxUsesPerUser: null, active: false });
    await setPromotionActive('admin', 'NEORA &', true); await createSale('admin', { title: 'Sale', startsAt: '2026-12-23T00:00:00Z', endsAt: '2026-12-24T00:00:00Z', offers: [{ productId: 'p', salePrice: 80000, quota: 3 }], active: false }); await setSaleActive('admin', 'sale &', true);
    expect(fetcher.mock.calls.map(([path]) => path)).toEqual(['/api/v1/admin/promotions', '/api/v1/admin/promotions/NEORA%20%26/active', '/api/v1/admin/flash-sales', '/api/v1/admin/flash-sales/sale%20%26/active']);
    expect(JSON.parse(fetcher.mock.calls[2][1]?.body as string).active).toBe(false);
  });
  it('fulfillment carries actual COD collection and receipt/events are independent reads', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async () => json({}));
    const input = { status: 'DELIVERED' as const, trackingNumber: null, estimatedDelivery: null, codCollection: { amount: 100000, reference: 'COD-TEST' } };
    await advanceOrder('admin', 'o &', input); await getOrderEvents('admin', 'o &'); await getCodReceipt('admin', 'o &');
    expect(fetcher.mock.calls.map(([path]) => path)).toEqual(['/api/v1/orders/o%20%26/fulfillment', '/api/v1/orders/o%20%26/events', '/api/v1/orders/o%20%26/payment']); expect(JSON.parse(fetcher.mock.calls[0][1]?.body as string)).toEqual(input);
  });
  it('profile only writes own name and phone; notification read is owner endpoint', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async () => json({})); await saveAdminProfile('admin', 'Admin mới', 'fixture-phone'); await readAdminNotification('admin', 'n &');
    expect(fetcher.mock.calls[0][0]).toBe('/api/v1/me'); expect(JSON.parse(fetcher.mock.calls[0][1]?.body as string)).toEqual({ fullName: 'Admin mới', phone: 'fixture-phone' }); expect(fetcher.mock.calls[1][0]).toBe('/api/v1/notifications/n%20%26/read'); expect(fetcher.mock.calls[1][1]?.method).toBe('PATCH');
  });
  it('reporting reads every order page and deduplicates shifting pages', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async input => String(input).includes('page=0') ? json({ content: [orderRow('a')], page: 0, totalPages: 2, totalElements: 2 }) : json({ content: [orderRow('a'), orderRow('b')], page: 1, totalPages: 2, totalElements: 2 }));
    expect((await allAdminOrders('admin')).map(o => o.order.id)).toEqual(['a', 'b']); expect(fetcher).toHaveBeenCalledTimes(2);
  });
});

function form(values: Record<string, string>) { const f = document.createElement('form'); for (const [name, value] of Object.entries(values)) { const input = document.createElement('input'); input.name = name; input.value = value; f.append(input); } return f; }
describe('business input validation', () => {
  it('new product is always draft; private media and duplicate sizes are rejected', () => {
    const f = form({ pieceNumber: 'NEW', title: 'Sản phẩm', brand: 'NÉORA', category: 'Đầm', price: '100000', sizes: 'M, L', imagePath: 'assets/test.jpg', active: 'on' });
    const colors = [{ name: 'Đen', code: '#000000' }]; expect(productInput(f, null, colors).active).toBe(false);
    (f.elements.namedItem('imagePath') as HTMLInputElement).value = 'media:private'; expect(() => productInput(f, null, colors)).toThrow('Ảnh');
    (f.elements.namedItem('imagePath') as HTMLInputElement).value = ''; (f.elements.namedItem('sizes') as HTMLInputElement).value = 'M, M'; expect(() => productInput(f, null, colors)).toThrow('trùng');
  });
  it('percentage limits and actual date intervals are validated before POST', () => {
    const f = form({ code: 'neora', title: 'Test', type: 'PERCENT', value: '101', startsAt: '2026-12-24T10:00', endsAt: '2026-12-23T10:00' });
    expect(() => promotionInput(f)).toThrow('100'); (f.elements.namedItem('value') as HTMLInputElement).value = '10'; expect(() => promotionInput(f)).toThrow('kết thúc');
    (f.elements.namedItem('endsAt') as HTMLInputElement).value = '2026-12-25T10:00'; const body = promotionInput(f); expect(body.code).toBe('NEORA'); expect(body.startsAt).toBe(new Date('2026-12-24T10:00').toISOString()); expect(body.active).toBe(false);
  });
  it('flash offers reject duplicate products, high price and invalid quotas', () => {
    const f = form({ title: 'Sale', startsAt: '2026-12-23T10:00', endsAt: '2026-12-24T10:00' }); const offer = { productId: 'p', salePrice: '80000', quota: '5' };
    expect(() => saleInput(f, [offer, offer], [product()])).toThrow('một lần'); expect(() => saleInput(f, [{ ...offer, salePrice: '100000' }], [product()])).toThrow('thấp hơn'); expect(() => saleInput(f, [{ ...offer, quota: '0' }], [product()])).toThrow(); expect(saleInput(f, [offer], [product()]).active).toBe(false);
  });
  it('rejects fractional, zero delta bounds and unsafe integers', () => {
    expect(integer('-2', 'Kho', -10, 10)).toBe(-2); for (const value of ['1.5', '1e5', '9007199254740993', '']) expect(() => integer(value, 'Kho')).toThrow(); expect(localDate('')).toBeNull();
  });
});
