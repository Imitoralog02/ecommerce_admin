import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { clearAdminToken, setAdminToken } from '../src/api/adminSession';
import { catalogImageUrl, uploadCatalogImage } from '../src/api/adminPlatform';
import { CatalogImages } from '../src/components/admin/CatalogImages';
import { FinancialReport } from '../src/components/admin/FinancialReport';
import { LiveCustomersPage } from '../src/pages/LiveCustomersPage';
import { LiveCategoriesPage } from '../src/pages/LiveCategoriesPage';
import { LiveModerationPage } from '../src/pages/LiveModerationPage';
import { LiveStorefrontPage } from '../src/pages/LiveStorefrontPage';
import { json } from './fixtures';
const page = (content: unknown[]) => ({ content, page: 0, size: 20, totalElements: content.length, totalPages: 1 });
describe('admin platform workflows', () => {
  it('publishes multipart images explicitly and keeps retry identity', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async () => json({ id: 'image' })); const file = new File(['image'], 'shirt.png', { type: 'image/png' });
    await uploadCatalogImage('admin', file, 'same-key'); await uploadCatalogImage('admin', file, 'same-key');
    const init = fetcher.mock.calls[0][1]!; expect((init.body as FormData).get('publish')).toBe('true'); expect((init.body as FormData).get('file')).toBeInstanceOf(File); expect(init.headers).toMatchObject({ Authorization: 'Bearer admin', 'Idempotency-Key': 'same-key' }); expect(init.headers).not.toHaveProperty('Content-Type');
    await expect(uploadCatalogImage('admin', new File(['bad'], 'a.svg', { type: 'image/svg+xml' }), 'key')).rejects.toThrow('JPEG/PNG'); expect(fetcher).toHaveBeenCalledTimes(2); expect(catalogImageUrl('/api/v1/catalog-images/one')).toBe('/api/v1/catalog-images/one');
  });
  it('requires publication consent before selecting a real upload', async () => {
    vi.mocked(fetch).mockResolvedValue(json([])); render(<CatalogImages token="admin" />); const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Upload ảnh công khai' }); expect(button.disabled).toBe(true); fireEvent.change(screen.getByLabelText('Ảnh JPEG/PNG, tối đa 8 MB'), { target: { files: [new File(['a'], 'a.png', { type: 'image/png' })] } }); expect(button.disabled).toBe(true); await userEvent.click(screen.getByRole('checkbox')); expect(button.disabled).toBe(false);
  });
  it('edits category visibility and parent through the real contract', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async (_input, init) => init?.method === 'PUT' ? json({}) : json([{ id: 'cat', name: 'Áo', parent_id: null, description: '', position: 1, visible: true, product_count: 2 }])); setAdminToken('admin'); render(<LiveCategoriesPage />); await userEvent.click(await screen.findByRole('button', { name: 'Sửa Áo' })); await userEvent.click(screen.getByLabelText('Hiện trong danh sách danh mục của app')); await userEvent.click(screen.getByRole('button', { name: 'Lưu' })); await waitFor(() => expect(fetcher.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(true)); const body = JSON.parse(fetcher.mock.calls.find(([, init]) => init?.method === 'PUT')![1]!.body as string); expect(body).toMatchObject({ name: 'Áo', parentId: null, position: 1, visible: false });
  });
  it('shows registered customers without deriving them from orders and clears on logout', async () => {
    const fetcher=vi.mocked(fetch).mockImplementation(async input=>{const path=String(input);if(path.endsWith('/admin/access'))return json({id:'staff',scope:'SUPPORT'});if(path.includes('/customer-summary'))return json([{user_id:'customer-zero-orders',order_count:0,collected:0,delivered_value:0,last_order_at:null}]);if(path.includes('/membership'))return json({membership:{tier:'NEW',points:0},history:page([])});if(path.includes('/admin/orders?'))return json({...page([]),searchScope:'ALL',summary:{total:0,needsAction:0,shipped:0,delivered:0}});return json({customers:page([{id:'customer-zero-orders',email:'new@example.test',full_name:'Khách chưa mua',phone:null,enabled:true,note:'Cần hỗ trợ'}]),summary:{total:1,active:1,blocked:0,vip:0,fresh:1},searchScope:'ALL'});}); setAdminToken('admin'); render(<LiveCustomersPage />); expect(await screen.findByText('Khách chưa mua')).toBeTruthy(); await userEvent.click(screen.getByRole('button', { name: 'Xem Khách chưa mua' })); expect(screen.queryByRole('button', { name: 'Khóa tài khoản' })).toBeNull(); expect(fetcher.mock.calls.some(([input]) => String(input).includes('/customer-summary'))).toBe(true);expect(screen.getByText('0 đơn')).toBeTruthy(); act(() => clearAdminToken('admin')); expect(screen.queryByText('new@example.test')).toBeNull();
  });
  it('keeps ticket pictures authenticated and submits replies with a retry key', async () => {
    const ticket = { id: 't', user_id: 'customer', order_id: null, subject: 'Cần đổi size', topic: 'PRODUCT', status: 'OPEN', priority: 'MEDIUM', messages: [{ id: 'm', actor_type: 'CUSTOMER', body: 'Size chưa vừa', created_at: '2026-12-22T10:00:00Z' }], imageIds: ['photo'] };
    const fetcher = vi.mocked(fetch).mockImplementation(async (input, init) => { const path = String(input); if (path.includes('/images/')) return new Response(new Blob(['private'], { type: 'image/jpeg' })); if (path.endsWith('/messages')) return json(ticket); if (path.endsWith('/admin/tickets/t')) return json(ticket); if (path.includes('/admin/tickets/workspace?')) return json({page:page([ticket]),summary:{total:1,open:1,in_progress:0,resolved:0},searchScope:'ALL'}); if (path.includes('/admin/reviews/workspace?')) return json({page:page([]),summary:{total:0,pending:0,published:0,hidden:0,average:0},searchScope:'ALL'}); throw new Error('Unexpected path ' + path + init?.method); });
    setAdminToken('admin'); render(<LiveModerationPage />); await userEvent.click(screen.getByRole('button', { name: 'Ticket hỗ trợ' })); await userEvent.click(await screen.findByRole('button', { name: /Cần đổi size/ })); await userEvent.type(await screen.findByLabelText('Nội dung trả lời khách hàng'), 'NÉORA sẽ kiểm tra'); await userEvent.click(screen.getByRole('button', { name: 'Gửi trả lời trong app' })); await waitFor(() => expect(fetcher.mock.calls.some(([input]) => String(input).endsWith('/messages'))).toBe(true)); expect(fetcher.mock.calls.find(([input]) => String(input).includes('/images/'))![1]?.headers).toMatchObject({ Authorization: 'Bearer admin' }); expect(fetcher.mock.calls.find(([input]) => String(input).endsWith('/messages'))![1]?.headers).toHaveProperty('Idempotency-Key');
  });
  it('asks for final confirmation before creating customer inbox entries', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async input => { if (String(input).endsWith('/send')) return json({}); if (String(input).includes('/admin/campaigns')) return json([{ id: 'c', title: 'Bộ sưu tập mới', message: 'Xem NÉORA', status: 'DRAFT', recipients: 2, read_count: 0 }]); return json([]); }); setAdminToken('admin'); render(<LiveStorefrontPage />); await userEvent.click(screen.getByRole('button', { name: 'Thông báo trong app' })); await userEvent.click(await screen.findByRole('button', { name: 'Gửi thông báo tới 2 khách' })); expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false); await userEvent.click(screen.getByRole('button', { name: 'Xác nhận gửi thông báo tới 2 khách' })); await waitFor(() => expect(fetcher.mock.calls.some(([input]) => String(input).endsWith('/send'))).toBe(true));
  });
  it('reads financial receipts and refunds from separate report APIs', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async input => String(input).includes('/reports/refunds') ? json({ refunds: [{ day: '2026-12-22', refunds: 1, refunded: 20000 }] }) : json({ timezone: 'UTC', orders: [{ day: '2026-12-22', orders: 1, ordered_value: 100000 }], cod: [{ day: '2026-12-22', receipts: 1, collected: 100000 }] })); render(<FinancialReport token="admin" />); expect(await screen.findByText('COD trừ hoàn tiền trong kỳ')).toBeTruthy(); expect(fetcher.mock.calls).toHaveLength(2); expect(fetcher.mock.calls.every(([input]) => String(input).includes('/admin/reports/'))).toBe(true); expect(screen.queryByText('Lợi nhuận')).toBeNull();
  });
});

