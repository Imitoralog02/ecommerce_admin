import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminProvider } from '../src/context/AdminContext';
import { useAdmin } from '../src/context/adminStore';
import { AdminAccessProvider } from '../src/auth/AdminAccessProvider';
import { useAdminAccess } from '../src/auth/AdminAccessContext';
import { completeAdminLogin, getAdminSessionKey, getAdminToken } from '../src/api/adminSession';
import { StatCard } from '../src/components/ui/StatCard';
import { RevenueOrdersChart } from '../src/components/ui/Charts';
import { json } from './fixtures';

function WorkspaceProbe() {
  const workspace = useAdmin();
  return <>
    <p>{workspace.activePage}</p>
    <p>{workspace.theme}</p>
    <button onClick={() => workspace.setActivePage('orders')}>Đơn hàng</button>
    <button onClick={() => workspace.setCommandOpen(true)}>Mở tìm kiếm</button>
    {workspace.commandOpen && <p>Tìm kiếm API</p>}
    <button onClick={workspace.toggleTheme}>Đổi giao diện</button>
  </>;
}

describe('API-only workspace', () => {
  it('removes retired sample data without reading it or changing the session and draft receipts', async () => {
    localStorage.setItem('admin_data_mode', 'demo');
    localStorage.setItem('velacart_admin_state_v1', '{invalid obsolete data');
    localStorage.setItem('velacart_admin_theme', 'dark');
    localStorage.setItem('unrelated-preference', 'keep');
    completeAdminLogin({
      accessToken: 'qa-access', refreshToken: 'qa-refresh', expiresIn: 1800, refreshExpiresIn: 3600,
      user: { id: 'qa-owner', role: 'ADMIN', fullName: 'QA' }, scope: 'OWNER',
    });
    sessionStorage.setItem('neora:create:qa-owner:product', 'existing-draft-receipt');
    const session = { ...sessionStorage };
    const sessionKey = getAdminSessionKey();
    const reads = vi.spyOn(Storage.prototype, 'getItem');

    render(<AdminProvider><WorkspaceProbe /></AdminProvider>);

    expect(screen.getByText('products')).toBeTruthy();
    expect(screen.getByText('dark')).toBeTruthy();
    expect(reads.mock.calls.some(([key]) => key === 'velacart_admin_state_v1' || key === 'admin_data_mode')).toBe(false);
    expect(localStorage.getItem('velacart_admin_state_v1')).toBeNull();
    expect(localStorage.getItem('admin_data_mode')).toBeNull();
    expect(localStorage.getItem('velacart_admin_theme')).toBeNull();
    expect(localStorage.getItem('neora_admin_theme')).toBe('dark');
    expect(localStorage.getItem('unrelated-preference')).toBe('keep');
    expect({ ...sessionStorage }).toEqual(session);
    expect(getAdminToken()).toBe('qa-access');
    expect(getAdminSessionKey()).toBe(sessionKey);

    await userEvent.click(screen.getByRole('button', { name: 'Đơn hàng' }));
    await userEvent.click(screen.getByRole('button', { name: 'Mở tìm kiếm' }));
    await userEvent.click(screen.getByRole('button', { name: 'Đổi giao diện' }));
    expect(screen.getByText('orders')).toBeTruthy();
    expect(screen.getByText('Tìm kiếm API')).toBeTruthy();
    expect(localStorage.getItem('neora_admin_theme')).toBe('light');
    expect(localStorage.getItem('velacart_admin_state_v1')).toBeNull();
    expect(localStorage.getItem('admin_data_mode')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('reads the real staff scope even when a retired demo preference was saved', async () => {
    localStorage.setItem('admin_data_mode', 'demo');
    completeAdminLogin({
      accessToken: 'qa-support', refreshToken: 'qa-refresh', expiresIn: 1800, refreshExpiresIn: 3600,
      user: { id: 'qa-staff', role: 'ADMIN', fullName: 'QA Support' }, scope: 'SUPPORT',
    });
    const fetcher = vi.mocked(fetch).mockResolvedValue(json({ id: 'qa-staff', scope: 'SUPPORT' }));
    function AccessProbe() {
      const access = useAdminAccess();
      return <><p>{access.scope ?? 'Chưa xác minh'}</p><p>{access.can('staff') ? 'Quản lý nhân viên' : 'Không có quyền nhân viên'}</p></>;
    }
    render(<AdminProvider><AdminAccessProvider><AccessProbe /></AdminAccessProvider></AdminProvider>);
    await screen.findByText('SUPPORT');
    expect(screen.getByText('Không có quyền nhân viên')).toBeTruthy();
    expect(fetcher.mock.calls.some(([url]) => String(url).endsWith('/admin/access'))).toBe(true);
  });

  it('handles unavailable browser storage without loading any replacement business data', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Storage disabled'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage disabled'); });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('Storage disabled'); });
    render(<AdminProvider><WorkspaceProbe /></AdminProvider>);
    expect(screen.getByText('products')).toBeTruthy();
    expect(screen.getByText('light')).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('keeps Ctrl+K navigation without loading sample records', async () => {
    render(<AdminProvider><WorkspaceProbe /></AdminProvider>);
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true })));
    await waitFor(() => expect(screen.getByText('Tìm kiếm API')).toBeTruthy());
    expect(fetch).not.toHaveBeenCalled();
  });

  it('does not draw a fabricated KPI sparkline when no series was supplied', () => {
    const { container, rerender } = render(<StatCard title="COD đã thu" value="0 ₫" icon={<span />} />);
    expect(container.querySelector('polyline')).toBeNull();
    rerender(<StatCard title="COD đã thu" value="100 ₫" icon={<span />} sparkline={[0, 100]} />);
    expect(container.querySelector('polyline')).toBeTruthy();
  });

  it('uses the actual previous order series and displays an empty chart honestly', () => {
    const { container, rerender } = render(<RevenueOrdersChart metric="orders" data={[
      { label: '12-01', orders: 100, revenue: 0, prevRevenue: 0, prevOrders: 0 },
      { label: '12-02', orders: 80, revenue: 0, prevRevenue: 0, prevOrders: 0 },
    ]} />);
    expect(container.querySelector('path[stroke-dasharray]')?.getAttribute('d')).toBe('M 56.0 216.0 L 662.0 216.0');
    rerender(<RevenueOrdersChart metric="orders" data={[]} />);
    expect(screen.getByText('Chưa có dữ liệu biểu đồ trong kỳ.')).toBeTruthy();
    expect(container.querySelector('svg')).toBeNull();
  });
});
