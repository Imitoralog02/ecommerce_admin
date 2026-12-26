import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LiveReturnsPage } from '../src/pages/LiveReturnsPage';
import { getAdminToken, setAdminToken } from '../src/api/adminSession';
import { caseData, deferred, ID, json, pageData, PHOTO } from './fixtures';
import type { ReturnCase } from '../src/api/adminReturns';
import App from '../src/App';

function mockRoutes(row: ReturnCase = caseData(), extra?: (path: string, init?: RequestInit) => Response | Promise<Response> | undefined) {
  return vi.mocked(fetch).mockImplementation((input, init) => {
    const path = String(input);
    const custom = extra?.(path, init); if (custom) return Promise.resolve(custom);
    if (path.includes('/images/')) return Promise.resolve(new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/jpeg' } }));
    if (path.startsWith('/api/v1/admin/returns?')) return Promise.resolve(json(pageData([row])));
    if (path === `/api/v1/admin/returns/${row.id}`) return Promise.resolve(json(row));
    return Promise.reject(new Error(`Unexpected test endpoint: ${path}`));
  });
}
async function openCase() { await userEvent.click(await screen.findByRole('button', { name: 'Xem yêu cầu' })); await screen.findByRole('heading', { name: 'Sản phẩm cần xử lý' }); }
function signedIn() { setAdminToken('fixture-admin'); render(<StrictMode><LiveReturnsPage /></StrictMode>); }

describe('real return management page', () => {
  it('opens the real returns menu and preserves the sample workspace when switching modes', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async input => {
      const path = String(input);
      if (path.endsWith('/admin/access')) return json({ id: 'qa-owner', scope: 'OWNER' });
      if (path.includes('/admin/products') || path.includes('/categories')) return json([]);
      return json(pageData([]));
    });
    setAdminToken('fixture-admin');
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Đổi trả & Hoàn tiền' }));
    await screen.findByText('Chưa có yêu cầu đổi trả.');
    expect(screen.queryByLabelText('Email ADMIN')).toBeNull();
    const requestsBeforeSwitch = fetcher.mock.calls.filter(([path]) => String(path).includes('/admin/returns')).length;
    expect(requestsBeforeSwitch).toBeGreaterThan(0);
    await userEvent.selectOptions(screen.getByLabelText('Nguồn dữ liệu'), 'demo');
    expect(screen.queryByRole('button', { name: 'Đổi trả & Hoàn tiền' })).toBeNull();
    expect(screen.getByText('VelaCart Admin')).toBeTruthy();
    expect(fetcher.mock.calls.filter(([path]) => String(path).includes('/admin/returns')).length).toBe(requestsBeforeSwitch);
  });
  it('logs in with ADMIN role then uses the stored token for list requests', async () => {
    const fetcher = mockRoutes(caseData(), (path) => path === '/api/v1/auth/login' ? json({ accessToken: 'fixture-admin', refreshToken: 'fixture-refresh', expiresIn: 1800, refreshExpiresIn: 3600, user: { id: 'qa-owner', role: 'ADMIN', fullName: 'Admin test' } }) : path === '/api/v1/admin/access' ? json({ id: 'qa-owner', scope: 'OWNER' }) : undefined);
    render(<LiveReturnsPage />);
    await userEvent.type(screen.getByLabelText('Email ADMIN'), 'admin@example.test'); await userEvent.type(screen.getByLabelText('Mật khẩu'), 'Fixture1!');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' })); await screen.findByRole('button', { name: 'Xem yêu cầu' });
    expect(getAdminToken()).toBe('fixture-admin'); expect(screen.queryByLabelText('Mật khẩu')).toBeNull();
    const list = fetcher.mock.calls.find(([path]) => String(path).includes('/admin/returns?')); expect(list?.[1]?.headers).toMatchObject({ Authorization: 'Bearer fixture-admin' });
  });
  it('rejects CUSTOMER login without exposing the admin workspace', async () => {
    vi.mocked(fetch).mockResolvedValue(json({ accessToken: 'customer-fixture', user: { role: 'CUSTOMER' } })); render(<LiveReturnsPage />);
    await userEvent.type(screen.getByLabelText('Email ADMIN'), 'customer@example.test'); await userEvent.type(screen.getByLabelText('Mật khẩu'), 'Fixture1!');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' })); expect((await screen.findByRole('alert')).textContent).toContain('không có quyền ADMIN'); expect(getAdminToken()).toBe('');
  });
  it('shows empty results and does not load demo cases', async () => {
    vi.mocked(fetch).mockResolvedValue(json(pageData([]))); signedIn(); expect(await screen.findByText('Chưa có yêu cầu đổi trả.')).toBeTruthy();
  });
  it('retries a failed list and fetches next server page', async () => {
    let failing = true;
    const fetcher = mockRoutes(caseData(), path => {
      if (path.includes('/admin/returns?')) return failing ? json({ message: 'Dịch vụ tạm ngừng' }, 503) : json(pageData([caseData()], path.includes('page=1') ? 1 : 0, 2));
    }); signedIn(); await screen.findByText('Dịch vụ tạm ngừng'); failing = false;
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' })); await screen.findByRole('button', { name: 'Xem yêu cầu' });
    await userEvent.click(screen.getByRole('button', { name: 'Trang sau' })); await screen.findByText('Trang 2 / 2');
    expect(fetcher.mock.calls.some(([path]) => String(path).includes('page=1&size=20'))).toBe(true);
  });
  it('loads five private photos, zooms one and revokes all URLs on logout', async () => {
    const photos = Array.from({ length: 5 }, (_, i) => `${PHOTO.slice(0, -1)}${i}`);
    const fetcher = mockRoutes(caseData({ imageIds: photos })); signedIn(); await openCase();
    const thumbnails = await screen.findAllByAltText(/^Minh chứng \d$/); expect(thumbnails).toHaveLength(5);
    for (const [path, options] of fetcher.mock.calls.filter(([path]) => String(path).includes('/images/'))) { expect(path).not.toContain('token='); expect(options?.headers).toMatchObject({ Authorization: 'Bearer fixture-admin' }); }
    await userEvent.click(screen.getByRole('button', { name: 'Phóng to ảnh minh chứng 1' })); expect(await screen.findByRole('dialog', { name: 'Ảnh minh chứng 1' })).toBeTruthy();
    await userEvent.keyboard('{Escape}'); expect(screen.queryByRole('dialog', { name: 'Ảnh minh chứng 1' })).toBeNull(); expect(screen.getByRole('dialog', { name: 'Chi tiết đổi trả' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Đăng xuất quản trị' })); expect(screen.queryByRole('dialog')).toBeNull(); expect(URL.revokeObjectURL).toHaveBeenCalledTimes(5);
  });
  it('late image completion after logout cannot create a private blob URL', async () => {
    const image = deferred<Response>(); mockRoutes(caseData({ imageIds: [PHOTO] }), path => path.includes('/images/') ? image.promise : undefined);
    signedIn(); await openCase(); await screen.findByText('Đang tải ảnh 1…'); await userEvent.click(screen.getByRole('button', { name: 'Đăng xuất quản trị' }));
    await act(async () => image.resolve(new Response(new Uint8Array([1]), { headers: { 'Content-Type': 'image/jpeg' } })));
    expect(URL.createObjectURL).not.toHaveBeenCalled(); expect(screen.queryByAltText('Minh chứng 1')).toBeNull();
  });
  it('401 while loading private evidence clears detail and returns to sign in', async () => {
    mockRoutes(caseData({ imageIds: [PHOTO] }), path => path.includes('/images/') ? json({}, 401) : undefined); signedIn();
    await userEvent.click(await screen.findByRole('button', { name: 'Xem yêu cầu' })); await screen.findByLabelText('Email ADMIN'); expect(screen.queryByRole('dialog')).toBeNull(); expect(getAdminToken()).toBe('');
  });
  it('refund validates upper bound, confirms exact payload and blocks duplicate clicks', async () => {
    const response = deferred<Response>();
    const row = caseData({ status: 'RECEIVED' }); const fetcher = mockRoutes(row, (path) => path.endsWith('/status') ? response.promise : undefined);
    signedIn(); await openCase();
    await userEvent.type(screen.getByLabelText('Nội dung xử lý'), 'Đã kiểm tra và đối soát');
    await userEvent.type(screen.getByLabelText('Mã giao dịch hoàn tiền'), 'BANK-TEST');
    await userEvent.type(screen.getByLabelText('Số tiền đã hoàn (VND)'), '90001');
    await userEvent.click(screen.getByLabelText('Tôi đã thực hiện và đối soát giao dịch hoàn tiền này.'));
    await userEvent.click(screen.getByRole('button', { name: 'Xem lại cập nhật' })); expect((await screen.findByRole('alert')).textContent).toContain('không vượt giới hạn');
    await userEvent.clear(screen.getByLabelText('Số tiền đã hoàn (VND)')); await userEvent.type(screen.getByLabelText('Số tiền đã hoàn (VND)'), '80000');
    await userEvent.click(screen.getByRole('button', { name: 'Xem lại cập nhật' })); await screen.findByRole('dialog', { name: 'Xác nhận cập nhật đổi trả' });
    expect(fetcher.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(0);
    const confirm = screen.getByRole('button', { name: 'Ghi nhận đã hoàn tiền' }); fireEvent.click(confirm); fireEvent.click(confirm);
    await waitFor(() => expect(fetcher.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(1));
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Đang ghi nhận…' }).disabled).toBe(true);
    await act(async () => response.resolve(json(caseData({ status: 'REFUND_RECORDED', refundAmount: 80000, resolutionReference: 'BANK-TEST' }))));
    await screen.findByText('Đã cập nhật yêu cầu theo dữ liệu backend.');
    const patch = fetcher.mock.calls.find(([, init]) => init?.method === 'PATCH'); expect(JSON.parse(patch?.[1]?.body as string)).toEqual({ status: 'REFUND_RECORDED', note: 'Đã kiểm tra và đối soát', reference: 'BANK-TEST', amount: 80000 });
    expect(screen.queryByRole('button', { name: 'Xem lại cập nhật' })).toBeNull();
    expect(fetcher.mock.calls.every(([path]) => !String(path).includes('/cancel') && !String(path).includes('/wallet'))).toBe(true);
  });
  it('exchange sends tracking reference without any money fields', async () => {
    const row = caseData({ status: 'RECEIVED', solution: 'EXCHANGE', items: [{ ...caseData().items[0], targetSize: 'L' }] });
    const fetcher = mockRoutes(row, path => path.endsWith('/status') ? json({ ...row, status: 'EXCHANGE_SHIPPED', resolutionReference: 'SHIP-TEST' }) : undefined);
    signedIn(); await openCase(); expect(screen.queryByLabelText('Số tiền đã hoàn (VND)')).toBeNull();
    await userEvent.type(screen.getByLabelText('Nội dung xử lý'), 'Đã bàn giao hàng đổi'); await userEvent.type(screen.getByLabelText('Mã vận đơn hàng đổi'), 'SHIP-TEST');
    await userEvent.click(screen.getByRole('button', { name: 'Xem lại cập nhật' })); await userEvent.click(screen.getByRole('button', { name: 'Xác nhận cập nhật' })); await screen.findByText('Đã cập nhật yêu cầu theo dữ liệu backend.');
    const patch = fetcher.mock.calls.find(([, init]) => init?.method === 'PATCH'); expect(JSON.parse(patch?.[1]?.body as string)).toEqual({ status: 'EXCHANGE_SHIPPED', note: 'Đã bàn giao hàng đổi', reference: 'SHIP-TEST' });
  });
  it('409 prevents another stale update until fresh server state is loaded', async () => {
    let changed = false; mockRoutes(caseData(), path => {
      if (path.endsWith('/status')) { changed = true; return json({ message: 'Yêu cầu đã thay đổi' }, 409); }
      if (path === `/api/v1/admin/returns/${ID}` && changed) return json(caseData({ status: 'CANCELLED' }));
    }); signedIn(); await openCase();
    await userEvent.type(screen.getByLabelText('Nội dung xử lý'), 'Đã kiểm tra'); await userEvent.click(screen.getByRole('button', { name: 'Xem lại cập nhật' })); await userEvent.click(screen.getByRole('button', { name: 'Xác nhận cập nhật' }));
    await screen.findByText('Yêu cầu đã thay đổi'); expect(screen.queryByRole('button', { name: 'Xem lại cập nhật' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Tải lại trạng thái' })); await screen.findByText('Yêu cầu đã kết thúc. Lịch sử và ảnh minh chứng được giữ trong hồ sơ.');
  });
  it('retry after ambiguous service error sends the identical status payload', async () => {
    let attempt = 0;
    const fetcher = mockRoutes(caseData(), path => path.endsWith('/status') ? (++attempt === 1 ? json({ message: 'Tạm thời chưa nhận được kết quả' }, 503) : json(caseData({ status: 'APPROVED' }))) : undefined);
    signedIn(); await openCase();
    await userEvent.type(screen.getByLabelText('Nội dung xử lý'), 'Đã kiểm tra và duyệt');
    for (let i = 0; i < 2; i++) {
      await userEvent.click(screen.getByRole('button', { name: 'Xem lại cập nhật' }));
      await userEvent.click(screen.getByRole('button', { name: 'Xác nhận cập nhật' }));
      if (i === 0) await screen.findByText('Tạm thời chưa nhận được kết quả');
    }
    await screen.findByText('Đã cập nhật yêu cầu theo dữ liệu backend.');
    const bodies = fetcher.mock.calls.filter(([, init]) => init?.method === 'PATCH').map(([, init]) => init?.body);
    expect(bodies).toHaveLength(2); expect(bodies[0]).toBe(bodies[1]);
  });
  it('old detail response cannot replace a newly selected case', async () => {
    const old = deferred<Response>(); const second = caseData({ id: 'second', note: 'Yêu cầu thứ hai' });
    mockRoutes(caseData(), path => {
      if (path.includes('/admin/returns?')) return json(pageData([caseData(), second]));
      if (path === `/api/v1/admin/returns/${ID}`) return old.promise;
      if (path === '/api/v1/admin/returns/second') return json(second);
    }); signedIn(); const buttons = await screen.findAllByRole('button', { name: 'Xem yêu cầu' }); await userEvent.click(buttons[0]);
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đóng' })); await userEvent.click(screen.getAllByRole('button', { name: 'Xem yêu cầu' })[1]);
    await screen.findByText('Yêu cầu thứ hai'); await act(async () => old.resolve(json(caseData({ note: 'Phản hồi cũ' })))); expect(screen.queryByText('Phản hồi cũ')).toBeNull();
  });
  it('can read the original order privately without changing its status', async () => {
    const fetcher = mockRoutes(caseData(), path => path === '/api/v1/admin/orders/order-fixture' ? json({ userId: 'owner', order: { recipientName: 'Khách kiểm thử', phone: 'fixture-phone', addressLine: 'Địa chỉ kiểm thử', status: 'DELIVERED', total: 100000 } }) : undefined);
    signedIn(); await openCase(); await userEvent.click(screen.getByRole('button', { name: 'Xem thông tin đơn gốc' })); await screen.findByText('Khách kiểm thử');
    expect(fetcher.mock.calls.find(([path]) => String(path).includes('/admin/orders/'))?.[1]?.headers).toMatchObject({ Authorization: 'Bearer fixture-admin' });
  });
});
