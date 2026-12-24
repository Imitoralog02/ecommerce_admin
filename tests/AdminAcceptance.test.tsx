import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { AdminProvider } from '../src/context/AdminContext';
import { AdminAccessProvider } from '../src/auth/AdminAccessProvider';
import { useAdminAccess } from '../src/auth/AdminAccessContext';
import { canOpenPage, hasPermission } from '../src/auth/adminPermissions';
import { setAdminToken } from '../src/api/adminSession';
import { CreationStatus } from '../src/components/admin/CreationStatus';
import { useCreationRequest } from '../src/hooks/useCreationRequest';
import { ManualOrderForm } from '../src/components/admin/ManualOrderForm';
import { WarehousePanel } from '../src/components/admin/WarehousePanel';
import { deferred, json } from './fixtures';
import { product } from './managementFixtures';

const key = 'aabbccdd-1234-4567-89ab-123456789abc';
function ReceiptProbe({ token = 'token' }: { token?: string }) {
  const creation = useCreationRequest(token, 'product');
  return <><CreationStatus request={creation} done={() => {}} /><button disabled={creation.blocked} onClick={() => creation.key()}>Submit probe</button></>;
}

describe('admin scopes and receipt recovery', () => {
  it('maps operational, catalog and support workflows independently', () => {
    expect(canOpenPage('SUPPORT', 'inventory')).toBe(false); expect(hasPermission('SUPPORT', 'ordersWrite')).toBe(false);
    expect(canOpenPage('SUPPORT', 'orders')).toBe(true); expect(canOpenPage('CATALOG', 'promotions')).toBe(true);
    expect(hasPermission('CATALOG', 'promotions')).toBe(false); expect(hasPermission('CATALOG', 'flashSales')).toBe(true);
    expect(canOpenPage('OPERATIONS', 'returns')).toBe(true); expect(canOpenPage('OPERATIONS', 'products')).toBe(false);
    expect(canOpenPage(null, 'settings')).toBe(false);
  });
  it('rejects stale access responses when the session changes', async () => {
    const old = deferred<Response>();
    vi.mocked(fetch).mockImplementation(async (_input, init) => (init?.headers as Record<string, string>).Authorization === 'Bearer old' ? old.promise : json({ id: 'next', scope: 'SUPPORT' }));
    function Probe() { const access = useAdminAccess(); return <p>{access.actorId}:{access.scope}</p>; }
    setAdminToken('old'); render(<AdminProvider><AdminAccessProvider><Probe /></AdminAccessProvider></AdminProvider>);
    act(() => setAdminToken('next')); await screen.findByText('next:SUPPORT');
    await act(async () => { old.resolve(json({ id: 'old', scope: 'OWNER' })); });
    expect(screen.queryByText('old:OWNER')).toBeNull();
  });
  it('redirects support away from the default product page before loading its APIs', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async input => {
      const path = String(input); if (path.endsWith('/admin/access')) return json({ id: 'support', scope: 'SUPPORT' });
      if (path.includes('/admin/reviews/workspace?')) return json({page:{content:[],totalPages:0,totalElements:0},summary:{total:0,pending:0,published:0,hidden:0,average:0},searchScope:'ALL'});
      throw new Error('Unexpected scope request ' + path);
    });
    setAdminToken('support'); render(<App />);
    await screen.findByText('Đánh giá & hỗ trợ NÉORA');
    expect(fetcher.mock.calls.some(([path]) => String(path).includes('/admin/products'))).toBe(false);
    expect(screen.queryByRole('button', { name: 'Quản lý kho' })).toBeNull();
  });
  it('recovers a committed create on reopen without allowing a duplicate submission', async () => {
    sessionStorage.setItem('neora:create:standalone:product', key);
    const fetcher = vi.mocked(fetch).mockResolvedValue(json({ id: 'created-before-disconnect' }));
    render(<ReceiptProbe />); await screen.findByText(/created-before-disconnect/);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Submit probe' }).disabled).toBe(true);
    expect(fetcher.mock.calls[0][0]).toBe(`/api/v1/admin/products/requests/${key}`);
    expect(fetcher.mock.calls.every(([, init]) => !init?.method)).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: /Đã kiểm tra, quay lại/ }));
    expect(sessionStorage.getItem('neora:create:standalone:product')).toBeNull();
  });
  it('keeps the same receipt when no committed result exists and stores no form data', async () => {
    sessionStorage.setItem('neora:create:standalone:product', key);
    vi.mocked(fetch).mockResolvedValue(json({ message: 'Chưa có kết quả' }, 404));
    render(<ReceiptProbe />);
    await waitFor(() => expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Submit probe' }).disabled).toBe(false));
    await userEvent.click(screen.getByRole('button', { name: 'Submit probe' }));
    expect(sessionStorage.getItem('neora:create:standalone:product')).toBe(key);
  });
  it('blocks new submissions while recovery is unavailable and does not share another actor receipt', async () => {
    sessionStorage.setItem('neora:create:other:product', key);
    const fetcher = vi.mocked(fetch).mockResolvedValue(json({}, 503));
    const { unmount } = render(<ReceiptProbe />);
    await waitFor(() => expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Submit probe' }).disabled).toBe(false));
    expect(fetcher).not.toHaveBeenCalled(); unmount();
    sessionStorage.setItem('neora:create:standalone:product', key); render(<ReceiptProbe />);
    await screen.findByRole('button', { name: 'Kiểm tra lại yêu cầu' });
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Submit probe' }).disabled).toBe(true);
  });
});

describe('new management workflows', () => {
  it('requires a server quote and confirmation, then retries one COD request without admin prices', async () => {
    let attempts = 0; const done = vi.fn();
    const fetcher = vi.mocked(fetch).mockImplementation(async (input, init) => {
      const path = String(input);
      if (path.includes('/admin/customers?')) return json({ content: [{ id: 'customer', full_name: 'Khách test', email: 'fixture@example.test', enabled: true, phone: '0900000000' }], totalPages: 1 });
      if (path.includes('/products?')) return json({ content: [product({ price: 150000 })], totalPages: 1 });
      if (path.includes('/availability?')) return json({ available: 10 });
      if (path.endsWith('/admin/orders/quote')) return json({ pricing: { subtotal: 100000, shippingFee: 0, discount: 0, total: 100000, quoteFingerprint: 'a'.repeat(64) }, lines: [{ title: 'Giá từ server', size: 'M', color: 'Đen', quantity: 1, unitPrice: 100000 }] });
      if (path.endsWith('/admin/orders') && init?.method === 'POST') { attempts++; return attempts === 1 ? json({ message: 'Mất phản hồi' }, 503) : json({ id: 'new-order' }); }
      throw new Error('Unexpected ' + path);
    });
    render(<ManualOrderForm token="admin" done={done} lock={() => {}} />);
    await userEvent.click(await screen.findByRole('button', { name: /Khách test · fixture/ }));
    await userEvent.click(await screen.findByRole('button', { name: /150.000/ }));
    const phonePattern = screen.getByLabelText('Điện thoại nhận hàng').getAttribute('pattern')!;
    const phoneRule = new RegExp('^(?:' + phonePattern + ')$', 'v');
    expect(phoneRule.test('+84 (900) 000-000')).toBe(true); expect(phoneRule.test('invalid-phone')).toBe(false);
    await userEvent.type(screen.getByLabelText('Địa chỉ nhận hàng'), 'Địa chỉ kiểm thử');
    await userEvent.click(screen.getByRole('button', { name: 'Lấy báo giá để kiểm tra' }));
    await screen.findByText(/Tổng COD:/);
    expect(fetcher.mock.calls.filter(([path]) => String(path).endsWith('/admin/orders'))).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận tạo đơn COD' })); await screen.findByText('Mất phản hồi');
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận tạo đơn COD' })); await waitFor(() => expect(done).toHaveBeenCalledWith('new-order'));
    const calls = fetcher.mock.calls.filter(([path]) => String(path).endsWith('/admin/orders'));
    expect(calls[0][1]?.body).toEqual(calls[1][1]?.body); expect(calls[0][1]?.headers).toEqual(calls[1][1]?.headers);
    const body = JSON.parse(calls[0][1]?.body as string); expect(body.draft.lines).toEqual([{ productId: 'p', size: 'M', color: 'Đen', quantity: 1 }]); expect(body.quoteFingerprint).toBe('a'.repeat(64)); expect(body).not.toHaveProperty('total');
  });
  it('shows default warehouse holds and permits transfer only after choosing another active warehouse', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async (input, init) => {
      const path = String(input);
      if (path.endsWith('/admin/warehouses')) return json([{ id: 'default', name: 'Kho mặc định', active: true }, { id: 'other', name: 'Kho phụ', active: true }]);
      if (path.includes('/stock/search?')) return json({ content: [{ variant_id: 'variant', title: 'Áo test', size: 'M', color: 'Đen', available: 3, held: 7 }], totalElements: 1, totalPages: 1, searchScope: 'ALL', summary: { variants: 1, available: 3, held: 7, empty: 0 } });
      if (path.includes('/movements?')) return json([]);
      if (path.endsWith('/transfers') && init?.method === 'POST') return json({ id: 'transfer' });
      throw new Error('Unexpected ' + path);
    });
    render(<WarehousePanel token="admin" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Chuyển kho' }));
    await userEvent.type(screen.getByLabelText('Số lượng chuyển'), '2'); await userEvent.type(screen.getByLabelText('Lý do nghiệp vụ'), 'Phân bổ hàng');
    await userEvent.click(screen.getByRole('button', { name: 'Xem lại nghiệp vụ kho' }));
    expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận ghi nhận kho' }));
    await waitFor(() => expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true));
    const write = fetcher.mock.calls.find(([, init]) => init?.method === 'POST')![1]!;
    expect(JSON.parse(write.body as string)).toEqual({ variantId: 'variant', sourceId: 'default', destinationId: 'other', quantity: 2, reason: 'Phân bổ hàng' }); expect(write.headers).toHaveProperty('Idempotency-Key');
  });
});
