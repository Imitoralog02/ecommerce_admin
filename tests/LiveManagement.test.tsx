import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { setAdminToken, clearAdminToken } from '../src/api/adminSession';
import { LiveProductsPage } from '../src/pages/LiveProductsPage';
import { LiveInventoryPage } from '../src/pages/LiveInventoryPage';
import { LivePromotionsPage } from '../src/pages/LivePromotionsPage';
import { LiveOrdersPage } from '../src/pages/LiveOrdersPage';
import { LiveSettingsPage } from '../src/pages/LiveSettingsPage';
import { LiveReportingPage } from '../src/pages/LiveReportingPage';
import { LiveReviewsPage } from '../src/pages/LiveReviewsPage';
import { deferred, json } from './fixtures';
import { orderRow, product } from './managementFixtures';

function routes(extra: (path: string, init?: RequestInit) => Response | Promise<Response> | undefined) {
  return vi.mocked(fetch).mockImplementation(async (input, init) => {
    const path = String(input), response = extra(path, init); if (response) return response;
    if (path === '/api/v1/admin/products') return json([product()]);
    if (path === '/api/v1/admin/products/p') return json(product());
    if (path === '/api/v1/admin/promotions' || path === '/api/v1/admin/flash-sales') return json([]);
    throw new Error(`Unexpected test request ${path}`);
  });
}
function signIn() { setAdminToken('fixture-admin'); }
async function newProductFields() { await screen.findByLabelText('Mã sản phẩm'); await userEvent.type(screen.getByLabelText('Mã sản phẩm'), 'NEW-1'); await userEvent.type(screen.getByLabelText('Tên sản phẩm'), 'Sản phẩm mới'); await userEvent.type(screen.getByLabelText('Danh mục'), 'Đầm'); await userEvent.type(screen.getByLabelText('Giá bán (VND)'), '100000'); await userEvent.type(screen.getByLabelText('Tên màu 1'), 'Đen'); }

describe('product management', () => {
  it('edits authoritative product fields while preserving full catalog metadata', async () => {
    const fetcher = routes((path, init) => path === '/api/v1/admin/products/p' && init?.method === 'PUT' ? json(product({ title: 'Tên mới', active: false })) : undefined);
    signIn(); render(<LiveProductsPage />); await userEvent.click(await screen.findByRole('button', { name: 'Sửa sản phẩm' })); await screen.findByLabelText('Tên sản phẩm');
    await userEvent.clear(screen.getByLabelText('Tên sản phẩm')); await userEvent.type(screen.getByLabelText('Tên sản phẩm'), 'Tên mới'); await userEvent.click(screen.getByLabelText('Mở bán')); await userEvent.click(screen.getByRole('button', { name: 'Lưu sản phẩm' }));
    await waitFor(() => expect(fetcher.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(true));
    const body = JSON.parse(fetcher.mock.calls.find(([, init]) => init?.method === 'PUT')![1]!.body as string);
    expect(body).toMatchObject({ title: 'Tên mới', active: false, heroPiece: true, tag: 'MỚI', composition: 'Linen', colors: [{ name: 'Đen', code: '#000000' }], sizes: ['M', 'L'] });
    expect(body).not.toHaveProperty('rating'); expect(body).not.toHaveProperty('createdAt');
  });
  it('creates a draft and does not allow publishing before variants exist', async () => {
    const fetcher = routes((path, init) => path === '/api/v1/admin/products' && init?.method === 'POST' ? json(product({ id: 'new', active: false }), 201) : undefined);
    signIn(); render(<LiveProductsPage />); await userEvent.click(screen.getByRole('button', { name: 'Tạo sản phẩm nháp' })); await newProductFields(); expect(screen.getByLabelText<HTMLInputElement>('Mở bán').disabled).toBe(true); await userEvent.click(screen.getByRole('button', { name: 'Lưu sản phẩm' }));
    await waitFor(() => expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true)); const body = JSON.parse(fetcher.mock.calls.find(([, init]) => init?.method === 'POST')![1]!.body as string); expect(body.active).toBe(false);
  });
  it('ambiguous create retries the same persisted receipt and logout clears private editor', async () => {
    const fetcher = routes((path, init) => path === '/api/v1/admin/products' && init?.method === 'POST' ? json({ message: 'Dịch vụ tạm ngừng' }, 503) : undefined);
    signIn(); render(<LiveProductsPage />); await userEvent.click(screen.getByRole('button', { name: 'Tạo sản phẩm nháp' })); await newProductFields(); await userEvent.click(screen.getByRole('button', { name: 'Lưu sản phẩm' })); await screen.findByText('Dịch vụ tạm ngừng');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Lưu sản phẩm' }).matches(':disabled')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Lưu sản phẩm' }));
    await waitFor(() => expect(fetcher.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(2));
    const attempts = fetcher.mock.calls.filter(([, init]) => init?.method === 'POST');
    expect(attempts[0][1]?.headers).toEqual(attempts[1][1]?.headers); expect(attempts[0][1]?.body).toEqual(attempts[1][1]?.body);
    expect(sessionStorage.getItem('neora:create:standalone:product')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Đăng xuất quản trị' })); expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('pending save blocks closing the editor', async () => {
    const pending = deferred<Response>(); routes((path, init) => path.endsWith('/p') && init?.method === 'PUT' ? pending.promise : undefined);
    signIn(); render(<LiveProductsPage />); await userEvent.click(await screen.findByRole('button', { name: 'Sửa sản phẩm' })); await screen.findByLabelText('Tên sản phẩm'); await userEvent.click(screen.getByRole('button', { name: 'Lưu sản phẩm' }));
    expect(within(screen.getByRole('dialog')).getAllByRole<HTMLButtonElement>('button', { name: 'Đóng' }).every(button => button.matches(':disabled'))).toBe(true);
    await act(async () => { clearAdminToken('fixture-admin'); pending.resolve(json(product())); }); expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('inventory management', () => {
  it('retries signed adjustment with exactly the same idempotency key', async () => {
    let attempts = 0, available = 5;
    const fetcher = routes((path, init) => {
      if (path.endsWith('/variants')) return json([{ id: 'v', product_id: 'p', size: 'M', color: 'Đen', available, active: true }]);
      if (path.includes('/stock-movements?')) return json([]);
      if (path.endsWith('/stock-adjustments') && init?.method === 'POST') { attempts++; if (attempts === 1) return json({ message: 'Chưa nhận được kết quả' }, 503); available = 4; return json({ available }); }
    }); signIn(); render(<LiveInventoryPage />); await userEvent.click(screen.getByRole('button', { name: 'Biến thể theo sản phẩm' })); await userEvent.click(await screen.findByRole('button', { name: 'Điều chỉnh kho M/Đen' }));
    await userEvent.type(screen.getByLabelText('Số lượng thay đổi'), '-2'); await userEvent.type(screen.getByLabelText('Lý do điều chỉnh'), 'Kiểm kê'); await userEvent.click(screen.getByRole('button', { name: 'Xem lại điều chỉnh' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ghi nhận điều chỉnh' })); await screen.findAllByText('Chưa nhận được kết quả'); await userEvent.click(screen.getByRole('button', { name: 'Ghi nhận điều chỉnh' }));
    await screen.findByText('Đã ghi nhận. Khả dụng hiện tại: 4'); const calls = fetcher.mock.calls.filter(([path]) => String(path).endsWith('/stock-adjustments')); expect(calls).toHaveLength(2);
    expect(calls[0][1]?.headers).toEqual(calls[1][1]?.headers); expect(calls[0][1]?.body).toEqual(calls[1][1]?.body); expect(JSON.parse(calls[0][1]?.body as string).delta).toBe(-2);
  });
  it('maps variant active PATCH with no body response and creates catalog size/color', async () => {
    const fetcher = routes((path, init) => {
      if (path.endsWith('/variants/active')) return new Response(null, { status: 200 });
      if (path.endsWith('/variants')) return init?.method === 'POST' ? json({ id: 'v' }) : json([{ id: 'v', product_id: 'p', size: 'M', color: 'Đen', available: 5, active: true }]);
      if (path.includes('/stock-movements?')) return json([]);
    }); signIn(); render(<LiveInventoryPage />); await userEvent.click(screen.getByRole('button', { name: 'Biến thể theo sản phẩm' })); await userEvent.click(await screen.findByRole('button', { name: 'Ẩn biến thể' })); await waitFor(() => expect(fetcher.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(true));
    await userEvent.click(screen.getByRole('button', { name: 'Tạo biến thể' })); await waitFor(() => expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true));
    const body = JSON.parse(fetcher.mock.calls.find(([, init]) => init?.method === 'PATCH')![1]!.body as string); expect(body).toEqual({ size: 'M', color: 'Đen', active: false });
  });
});

describe('promotions and sales', () => {
  it('validates percentage and creates voucher disabled', async () => {
    const fetcher = routes((path, init) => path.endsWith('/promotions') && init?.method === 'POST' ? json({}, 201) : undefined);
    signIn(); render(<LivePromotionsPage />); await userEvent.click(screen.getByRole('button', { name: 'Thêm ưu đãi' })); await userEvent.type(screen.getByLabelText('Mã ưu đãi'), 'neora'); await userEvent.type(screen.getByLabelText('Tên ưu đãi'), 'Mã thử'); await userEvent.type(screen.getByLabelText('Giá trị giảm'), '101'); await userEvent.click(screen.getByRole('button', { name: 'Tạo mã ưu đãi' }));
    await screen.findByText(/phần trăm tối đa 100/); expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
    await userEvent.clear(screen.getByLabelText('Giá trị giảm')); await userEvent.type(screen.getByLabelText('Giá trị giảm'), '10'); await userEvent.click(screen.getByRole('button', { name: 'Tạo mã ưu đãi' }));
    await waitFor(() => expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true)); expect(JSON.parse(fetcher.mock.calls.find(([, init]) => init?.method === 'POST')![1]!.body as string)).toMatchObject({ code: 'NEORA', value: 10, type: 'PERCENT', active: false, maxUsesPerUser: null });
  });
  it('creates flash sale with quota then explicitly confirms activation', async () => {
    let created = false;
    const campaign = { id: 's', title: 'Sale kiểm thử', startsAt: '2030-01-01T10:00:00Z', endsAt: '2030-01-02T10:00:00Z', active: false, offers: [{ productId: 'p', salePrice: 80000, quota: 5 }] };
    const fetcher = routes((path, init) => { if (path.endsWith('/flash-sales')) { if (init?.method === 'POST') { created = true; return json(campaign, 201); } return json(created ? [campaign] : []); } if (path.endsWith('/s/active')) return json({ ...campaign, active: true }); });
    signIn(); render(<LivePromotionsPage />); await userEvent.click(screen.getByRole('button',{name:'Flash sale'})); await waitFor(() => expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Thêm flash sale' }).disabled).toBe(false)); await userEvent.click(screen.getByRole('button', { name: 'Thêm flash sale' }));
    await userEvent.type(screen.getByLabelText('Tên chiến dịch'), 'Sale kiểm thử'); fireEvent.change(screen.getByLabelText('Bắt đầu flash sale'), { target: { value: '2030-01-01T10:00' } }); fireEvent.change(screen.getByLabelText('Kết thúc flash sale'), { target: { value: '2030-01-02T10:00' } }); await userEvent.type(screen.getByLabelText('Giá sale 1'), '80000'); await userEvent.type(screen.getByLabelText('Suất sale 1'), '5'); await userEvent.click(screen.getByRole('button', { name: 'Tạo chiến dịch' }));
    await screen.findByText('Sale kiểm thử'); expect(fetcher.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: 'Bật chiến dịch' })); await userEvent.click(screen.getByRole('button', { name: 'Xác nhận chiến dịch' })); await waitFor(() => expect(fetcher.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(true));
    const create = fetcher.mock.calls.find(([, init]) => init?.method === 'POST'); expect(JSON.parse(create![1]!.body as string)).toMatchObject({ active: false, offers: [{ productId: 'p', salePrice: 80000, quota: 5 }] });
  });
});

describe('orders COD, reporting and profile', () => {
  it('delivered transition requires exact collected COD and receipt reference', async () => {
    let delivered = false;
    const fetcher = routes((path, init) => {
      const row = orderRow('o', delivered ? 'DELIVERED' : 'SHIPPED');
      if (path.startsWith('/api/v1/admin/orders?')) return json({ content: [row], page: 0, totalPages: 1, totalElements: 1, searchScope: 'ALL', summary: { total: 1, needsAction: 0, shipped: delivered ? 0 : 1, delivered: delivered ? 1 : 0 } });
      if (path === '/api/v1/admin/orders/o') return json(row);
      if (path.endsWith('/events')) return json([{ eventId: 'e', sequence: 1, fromStatus: 'PROCESSING', toStatus: 'SHIPPED', eventType: 'UPDATED', actorType: 'ADMIN', occurredAt: '2026-12-21T10:00:00Z' }]);
      if (path.endsWith('/payment')) return json({ orderId: 'o', amountDue: 100000, amountCollected: delivered ? 100000 : 0, status: delivered ? 'COLLECTED' : 'NOT_COLLECTED', currency: 'VND', legacyUnverified: false, collectionReference: delivered ? 'COD-TEST' : null, collectedBy: delivered ? 'admin' : null, collectedAt: null });
      if (path.endsWith('/fulfillment') && init?.method === 'PATCH') { delivered = true; return json(row.order); }
    }); signIn(); render(<LiveOrdersPage />); await userEvent.click(await screen.findByRole('button', { name: 'Chi tiết đơn' })); await screen.findByLabelText('Số tiền COD đã thu');
    await userEvent.type(screen.getByLabelText('Số tiền COD đã thu'), '90000'); await userEvent.type(screen.getByLabelText('Mã biên nhận COD'), 'COD-TEST'); await userEvent.click(screen.getByLabelText('Đã thu và đối soát đủ tiền COD')); await userEvent.click(screen.getByRole('button', { name: 'Xem lại giao hàng' })); await screen.findByText(/Phải xác nhận đã thu đúng/); expect(fetcher.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(false);
    await userEvent.clear(screen.getByLabelText('Số tiền COD đã thu')); await userEvent.type(screen.getByLabelText('Số tiền COD đã thu'), '100000'); await userEvent.click(screen.getByRole('button', { name: 'Xem lại giao hàng' })); await userEvent.click(screen.getByRole('button', { name: 'Xác nhận trạng thái giao hàng' }));
    await screen.findByText('COLLECTED'); const patch = fetcher.mock.calls.find(([, init]) => init?.method === 'PATCH'); expect(JSON.parse(patch![1]!.body as string)).toEqual({ status: 'DELIVERED', trackingNumber: null, estimatedDelivery: null, codCollection: { amount: 100000, reference: 'COD-TEST' } });
  });
  it('profile update writes no role/email and marks only own notification read', async () => {
    const profile = { id: 'admin', email: 'admin@example.test', fullName: 'Admin', phone: '', role: 'ADMIN', createdAt: '2026-12-21T00:00:00Z' };
    const notification = { id: 'n', title: 'Thông báo kiểm thử', message: 'Chỉ của tài khoản này', type: 'SYSTEM', referenceId: 'o', read: false, createdAt: '2026-12-21T00:00:00Z' };
    const fetcher = routes((path, init) => { if (path === '/api/v1/me') return json(init?.method === 'PUT' ? { ...profile, fullName: 'Admin mới' } : profile); if (path === '/api/v1/notifications') return json([notification]); if (path.endsWith('/n/read')) return json({ ...notification, read: true }); });
    signIn(); render(<LiveSettingsPage />); await screen.findByLabelText('Tên hiển thị ADMIN'); await userEvent.clear(screen.getByLabelText('Tên hiển thị ADMIN')); await userEvent.type(screen.getByLabelText('Tên hiển thị ADMIN'), 'Admin mới'); await userEvent.click(screen.getByRole('button', { name: 'Lưu hồ sơ ADMIN' }));
    await waitFor(() => expect(fetcher.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(true)); expect(JSON.parse(fetcher.mock.calls.find(([, init]) => init?.method === 'PUT')![1]!.body as string)).toEqual({ fullName: 'Admin mới', phone: '' });
    await userEvent.click(screen.getByRole('button',{name:'Hộp thư'})); await userEvent.click(await screen.findByRole('button', { name: 'Đánh dấu đã đọc' })); await waitFor(() => expect(screen.queryByRole('button', { name: 'Đánh dấu đã đọc' })).toBeNull());
  });
  it('uses server reports and verified COD rather than downloading every order',async()=>{
    const fetcher=routes(path=>{
      if(path.includes('/reports/workspace'))return json({from:'2026-12-01',to:'2026-12-02',timezone:'UTC',current:{orders:1,ordered_value:999000,customers:1,delivered:1,cod_receipts:1,collected:100000},previous:{orders:0,ordered_value:0,customers:0,delivered:0,cod_receipts:0,collected:0},daily:[{day:'2026-12-01',orders:1,ordered_value:999000,collected:100000}],previousDaily:[{day:'2026-11-30',orders:0,ordered_value:0,collected:0}],recentOrders:[],statuses:[],payments:[],channels:[],products:[],areas:[]});
      if(path.includes('/admin/products/metrics'))return json({products:[],warehouses:[],lowStockThreshold:5});
      if(path.includes('/admin/reports/'))return json({timezone:'UTC',orders:[],cod:[],refunds:[]});
      if(path.includes('/admin/returns?'))return json({content:[],totalElements:0,totalPages:0});
    });
    signIn();render(<LiveReportingPage section="overview"/>);await screen.findByText('1 biên nhận đã xác minh');
    const card=screen.getAllByText('COD đã thu')[0].closest<HTMLElement>('.card')!;expect(within(card).getByText('100k ₫')).toBeTruthy();
    expect(fetcher.mock.calls.some(([input])=>String(input).includes('/admin/orders?'))).toBe(false);
  });
  it('real review counts replace seeded product counters and unsupported moderation is omitted', async () => {
    const fetcher = routes(path => path.includes('/products/p/reviews?') ? json({ content: [], totalPages: 0, totalElements: 0, summary: { count: 7, averageRating: 3.7 } }) : undefined);
    signIn(); render(<LiveReviewsPage />); await screen.findByText('7 đánh giá · Trung bình 3.7/5'); expect(screen.queryByRole('button', { name: 'Ẩn đánh giá' })).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText('Lọc đánh giá'), 'WITH_IMAGES'); await waitFor(() => expect(fetcher.mock.calls.some(([path]) => String(path).includes('filter=WITH_IMAGES'))).toBe(true));
  });
  it('late private product list cannot appear after logout', async () => {
    const pending = deferred<Response>(); routes(path => path === '/api/v1/admin/products' ? pending.promise : undefined); signIn(); render(<LiveProductsPage />); await userEvent.click(screen.getByRole('button', { name: 'Đăng xuất quản trị' })); await act(async () => pending.resolve(json([product()]))); expect(screen.queryByText('Đầm kiểm thử')).toBeNull(); expect(screen.getByLabelText('Email ADMIN')).toBeTruthy();
  });
});
