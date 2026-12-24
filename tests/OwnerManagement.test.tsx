import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { StaffManagement } from '../src/components/admin/StaffManagement';
import { json } from './fixtures';

function staffRoutes() {
  return vi.mocked(fetch).mockImplementation(async (input, init) => {
    const path = String(input);
    if (init?.method === 'POST' || init?.method === 'PUT') return new Response(null, { status: 200 });
    if (path.endsWith('/admin/access')) return json({ id: 'owner', scope: 'OWNER' });
    if (path.includes('/admin/audit/')) return json([]);
    if (path.endsWith('/admin/staff')) return json([
      { id: 'owner', full_name: 'Chủ quản trị', email: 'owner@example.test', admin_scope: 'OWNER', enabled: true },
      { id: 'staff', full_name: 'Nhân viên thử', email: 'staff@example.test', admin_scope: 'SUPPORT', enabled: true },
    ]);
    throw new Error('Unexpected OWNER request ' + path);
  });
}

describe('OWNER staff controls', () => {
  it('shows owner identity and audit, prevents self-management, and grants a registered account', async () => {
    const fetcher = staffRoutes();
    render(<StaffManagement token="owner-session" />);
    await screen.findByText('Tài khoản của bạn; không tự đổi quyền.');
    expect(screen.queryByRole('button', { name: 'Quản lý Chủ quản trị' })).toBeNull();
    await screen.findByRole('heading', { name: 'Nhật ký quản trị' });
    await userEvent.click(screen.getByRole('button', { name: 'Cấp quyền tài khoản đã đăng ký' }));
    await userEvent.type(screen.getByLabelText('Email tài khoản có sẵn'), 'fixture@example.test');
    await userEvent.selectOptions(screen.getByLabelText('Phạm vi quyền'), 'CATALOG');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(fetcher.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true));
    const write = fetcher.mock.calls.find(([, init]) => init?.method === 'POST')!;
    expect(write[0]).toBe('/api/v1/admin/staff');
    expect(JSON.parse(write[1]?.body as string)).toEqual({ email: 'fixture@example.test', scope: 'CATALOG' });
    expect(write[1]?.headers).toMatchObject({ Authorization: 'Bearer owner-session' });
  });

  it('edits a selected staff scope and enabled state without touching the owner', async () => {
    const fetcher = staffRoutes();
    render(<StaffManagement token="owner-session" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Quản lý Nhân viên thử' }));
    await userEvent.selectOptions(screen.getByLabelText('Phạm vi quyền'), 'OPERATIONS');
    await userEvent.click(screen.getByLabelText('Cho phép đăng nhập'));
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(fetcher.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(true));
    const write = fetcher.mock.calls.find(([, init]) => init?.method === 'PUT')!;
    expect(write[0]).toBe('/api/v1/admin/staff/staff');
    expect(JSON.parse(write[1]?.body as string)).toEqual({ scope: 'OPERATIONS', enabled: false });
    expect(fetcher.mock.calls.some(([input, init]) => String(input).endsWith('/staff/owner') && init?.method)).toBe(false);
  });

  it('does not request staff or audit data for a support actor', async () => {
    const fetcher = vi.mocked(fetch).mockResolvedValue(json({ id: 'support', scope: 'SUPPORT' }));
    render(<StaffManagement token="support-session" />);
    await screen.findByText(/Phạm vi của bạn: SUPPORT/);
    expect(screen.queryByRole('button', { name: 'Cấp quyền tài khoản đã đăng ký' })).toBeNull();
    expect(fetcher.mock.calls).toHaveLength(1);
    expect(fetcher.mock.calls[0][0]).toBe('/api/v1/admin/access');
  });
});
