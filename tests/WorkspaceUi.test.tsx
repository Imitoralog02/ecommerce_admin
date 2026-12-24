import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { setAdminToken } from '../src/api/adminSession';
import { LiveOrdersPage } from '../src/pages/LiveOrdersPage';
import { LiveProductsPage } from '../src/pages/LiveProductsPage';
import { LiveCustomersPage } from '../src/pages/LiveCustomersPage';
import { LiveInventoryPage } from '../src/pages/LiveInventoryPage';
import { deferred, json } from './fixtures';
import { orderRow, product } from './managementFixtures';

describe('operational workspace', () => {
  it('searches all orders on the server and retains filters when paging or refreshing', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async input => {
      const url = new URL(String(input), 'http://localhost');
      const filtered = url.searchParams.get('keyword') === 'dang anh';
      const secondPage = url.searchParams.get('page') === '1';
      return json({ content: [orderRow(filtered ? secondPage ? 'remote-page-2' : 'remote-match' : 'first-page', 'PENDING')], totalElements: filtered ? 21 : 52, totalPages: 3, searchScope: 'ALL', summary: { total: filtered ? 21 : 52, needsAction: filtered ? 21 : 45, shipped: filtered ? 0 : 7, delivered: 0 } });
    });
    setAdminToken('admin'); render(<LiveOrdersPage />);
    await screen.findByRole('button', { name: 'Trang sau' });
    expect(within(screen.getByText('Cần xử lý').parentElement!).getByText('45')).toBeTruthy();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Tìm đơn hàng' }), 'dang anh');
    await userEvent.selectOptions(screen.getByLabelText('Lọc trạng thái đơn'), 'PENDING');
    await screen.findByText('remote-match', { selector: 'button' });
    expect(fetcher.mock.calls.some(([url]) => String(url).includes('keyword=dang+anh&status=PENDING'))).toBe(true);
    expect(within(screen.getByText('Cần xử lý').parentElement!).getByText('21')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    await screen.findByText('remote-page-2', { selector: 'button' });
    expect(fetcher.mock.calls.some(([url]) => String(url).includes('page=1&size=20&keyword=dang+anh&status=PENDING'))).toBe(true);
    expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('dang anh');
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Lọc trạng thái đơn' }).value).toBe('PENDING');
    await userEvent.click(screen.getByRole('button', { name: 'Tải lại đơn hàng' }));
    await screen.findByText('remote-page-2', { selector: 'button' });
    expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('dang anh');
    await userEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
    await screen.findByText('first-page', { selector: 'button' });
    expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('');
    expect(fetcher.mock.calls.every(([, init]) => !init?.method || init.method === 'GET')).toBe(true);
  });

  it('opens a full order ID directly even when the order is outside the loaded page', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async input => {
      const path = String(input);
      if (path.includes('/admin/orders?')) return json({ content: [], totalElements: 0, totalPages: 0, searchScope: 'ALL', summary: { total: 0, needsAction: 0, shipped: 0, delivered: 0 } });
      if (path.endsWith('/admin/orders/outside-page')) return json(orderRow('outside-page', 'CANCELLED'));
      if (path.endsWith('/events')) return json([]);
      if (path.endsWith('/payment')) return json({ amountDue: 100000, amountCollected: 0, status: 'NOT_COLLECTED' });
      throw new Error(`Unexpected ${path}`);
    });
    setAdminToken('admin'); render(<LiveOrdersPage />);
    await userEvent.type(await screen.findByRole('searchbox'), 'outside-page');
    await userEvent.click(screen.getByRole('button', { name: 'Mở trực tiếp mã đã nhập' }));
    const dialog = await screen.findByRole('dialog', { name: 'Chi tiết đơn hàng' });
    await within(dialog).findByText('Thông tin giao hàng');
    expect(within(dialog).getByText('Sản phẩm trong đơn')).toBeTruthy();
    expect(fetcher.mock.calls.every(([, init]) => !init?.method || init.method === 'GET')).toBe(true);
  });

  it('combines product search, category and publication filters and recovers from empty results', async () => {
    vi.mocked(fetch).mockResolvedValue(json([product(), product({ id: 'hidden', title: 'Áo sơ mi', pieceNumber: 'SHIRT-02', category: 'Áo', active: false })]));
    setAdminToken('admin'); render(<LiveProductsPage />);
    await screen.findByText('Áo sơ mi');
    await userEvent.type(screen.getByRole('searchbox'), 'ao so mi');
    await userEvent.selectOptions(screen.getByLabelText('Lọc trạng thái sản phẩm'), 'hidden');
    expect(screen.getByText('Áo sơ mi')).toBeTruthy();
    expect(screen.queryByText('Đầm kiểm thử')).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText('Lọc danh mục sản phẩm'), 'Đầm');
    expect(screen.getByText('Không tìm thấy kết quả')).toBeTruthy();
    await userEvent.click(screen.getAllByRole('button', { name: 'Xóa bộ lọc' })[0]);
    expect(screen.getAllByRole('button', { name: 'Sửa sản phẩm' })).toHaveLength(2);
  });

  it('searches the customer directory on the server and resets pagination', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async input => {const path=String(input);if(path.endsWith('/admin/access'))return json({scope:'SUPPORT'});if(path.includes('/customer-summary'))return json([]);if(path.includes('/membership'))return json({membership:{tier:'NEW',points:0},history:{content:[],totalElements:0,totalPages:0}});if(path.includes('/admin/orders?'))return json({content:[],totalElements:0,totalPages:0,searchScope:'ALL',summary:{total:0,needsAction:0,shipped:0,delivered:0}});return json({customers:{content:[{id:'customer',full_name:'Khách mới',email:'test@example.test',phone:null,enabled:true}],totalElements:21,totalPages:2},summary:{total:21,active:21,blocked:0,vip:0,fresh:0},searchScope:'ALL'});});
    setAdminToken('admin'); render(<LiveCustomersPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Trang sau' }));
    await waitFor(() => expect(fetcher.mock.calls.some(([url]) => String(url).includes('page=1'))).toBe(true));
    await userEvent.type(screen.getByRole('searchbox'), 'Khách mới');
    fireEvent.submit(screen.getByRole('searchbox').closest('form')!);
    await waitFor(() => expect(fetcher.mock.calls.some(([url]) => String(url).includes('page=0&size=20&keyword=Kh%C3%A1ch+m%E1%BB%9Bi'))).toBe(true));
    await userEvent.click(await screen.findByRole('button', { name: 'Xem Khách mới' }));
    expect(screen.getByRole('dialog', { name: 'Hồ sơ khách hàng' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Khóa tài khoản' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('searches warehouse stock before pagination and uses global available/held totals', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async input => {
      const path = String(input);
      if (path.endsWith('/admin/warehouses')) return json([{ id: 'default', name: 'Kho mặc định', active: true }]);
      if (path.includes('/stock/search?')) {
        const url = new URL(path, 'http://localhost');
        const filtered = url.searchParams.get('stockFilter') === 'HELD';
        const secondPage = url.searchParams.get('page') === '1';
        return json({ content: [{ variant_id: 'a', title: filtered ? 'Hàng giữ ngoài trang đầu' : secondPage ? 'Hàng trang hai' : 'Áo sơ mi', size: 'M', color: 'Đen', available: 3, held: 7 }], totalElements: filtered ? 1 : 105, totalPages: filtered ? 1 : 3, searchScope: 'ALL', summary: { variants: filtered ? 1 : 105, available: filtered ? 3 : 1040, held: 7, empty: 1 } });
      }
      if (path.includes('/movements?')) return json([]);
      throw new Error(`Unexpected ${path}`);
    });
    setAdminToken('admin'); render(<LiveInventoryPage />);
    await userEvent.click(screen.getByRole('button',{name:'Đối soát theo kho'}));
    await screen.findByText('Áo sơ mi');
    expect(screen.queryByLabelText('Sản phẩm quản lý kho')).toBeNull();
    const available = screen.getByText('Hàng khả dụng').parentElement!;
    expect(within(available).getByText('1040')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    await screen.findByText('Hàng trang hai');
    await userEvent.type(screen.getByRole('searchbox'), 'den');
    await userEvent.selectOptions(screen.getByLabelText('Lọc tồn kho'), 'HELD');
    await screen.findByText('Hàng giữ ngoài trang đầu');
    expect(screen.queryByText('Hàng trang hai')).toBeNull();
    expect(fetcher.mock.calls.some(([url]) => String(url).includes('page=0&size=50&stockFilter=HELD&keyword=den'))).toBe(true);
    expect(within(screen.getByText('Hàng khả dụng').parentElement!).getByText('3')).toBeTruthy();
    expect(fetcher.mock.calls.every(([, init]) => !init?.method || init.method === 'GET')).toBe(true);
  });

  it('rejects the old order backend instead of labeling a partial page as global results', async () => {
    vi.mocked(fetch).mockImplementation(async () => json({ content: [orderRow('partial')], totalElements: 1, totalPages: 1 }));
    setAdminToken('admin'); render(<LiveOrdersPage />);
    await screen.findByText(/Dịch vụ đơn hàng chưa hỗ trợ/);
    expect(screen.queryByRole('button', { name: 'Chi tiết đơn' })).toBeNull();
  });

  it('ignores late order responses when filters change', async () => {
    const pending = deferred<Response>();
    const fetcher = vi.mocked(fetch).mockImplementation(async input => String(input).includes('status=PENDING') ? pending.promise : json({ content: [orderRow('latest', 'SHIPPED')], totalElements: 1, totalPages: 1, searchScope: 'ALL', summary: { total: 1, needsAction: 0, shipped: 1, delivered: 0 } }));
    setAdminToken('admin'); render(<LiveOrdersPage />);
    await screen.findByText('latest', { selector: 'button' });
    await userEvent.selectOptions(screen.getByLabelText('Lọc trạng thái đơn'), 'PENDING');
    await userEvent.selectOptions(screen.getByLabelText('Lọc trạng thái đơn'), 'SHIPPED');
    await screen.findByText('latest', { selector: 'button' });
    await act(async () => pending.resolve(json({ content: [orderRow('stale')], totalElements: 1, totalPages: 1, searchScope: 'ALL', summary: { total: 1, needsAction: 1, shipped: 0, delivered: 0 } })));
    expect(screen.queryByText('stale', { selector: 'button' })).toBeNull();
    expect(fetcher.mock.calls.every(([, init]) => !init?.method || init.method === 'GET')).toBe(true);
  });
});
