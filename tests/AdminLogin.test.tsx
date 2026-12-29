import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { AdminSignIn } from '../src/components/admin/AdminPage';
import { getAdminToken, setAdminToken } from '../src/api/adminSession';
import { deferred, json } from './fixtures';

vi.mock('../src/pages/LiveReportingPage', async () => {
  const { AdminPage } = await import('../src/components/admin/AdminPage');
  return { LiveReportingPage: () => <AdminPage title="Báo cáo đã xác thực" description="">{() => <span>Dữ liệu quản trị</span>}</AdminPage> };
});

describe('dedicated NÉORA admin login', () => {
  it('opens login without workspace or API requests even when demo was previously saved', () => {
    localStorage.setItem('admin_data_mode', 'demo');
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Chào mừng trở lại.' })).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Điều hướng quản trị' })).toBeNull();
    expect(screen.queryByText('VelaCart Admin')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('authenticates using the existing API, enters live mode and returns to login on logout', async () => {
    localStorage.setItem('admin_data_mode', 'demo');
    const fetcher = vi.mocked(fetch).mockImplementation(async input => {
      if (String(input).endsWith('/auth/login')) return json({ accessToken: 'qa-admin', refreshToken: 'qa-refresh', expiresIn: 1800, refreshExpiresIn: 3600, user: { id: 'qa', role: 'ADMIN', fullName: 'QA Admin' } });
      if (String(input).endsWith('/admin/access')) return json({ id: 'qa', scope: 'OWNER' });
      if (String(input).endsWith('/auth/logout')) return new Response(null, { status: 204 });
      throw new Error('Unexpected request');
    });
    render(<App />);
    await userEvent.type(screen.getByLabelText('Email ADMIN'), 'owner@example.test');
    await userEvent.type(screen.getByLabelText('Mật khẩu', { exact: true }), 'Testing123!');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await screen.findByText('Báo cáo đã xác thực');
    expect(screen.getByText('Quyền OWNER')).toBeTruthy();
    expect(localStorage.getItem('admin_data_mode')).toBeNull();
    expect(screen.queryByLabelText('Nguồn dữ liệu')).toBeNull();
    const [url, options] = fetcher.mock.calls[0];
    expect(url).toBe('/api/v1/auth/login');
    expect(JSON.parse(options?.body as string)).toEqual({ email: 'owner@example.test', password: 'Testing123!' });
    expect(options?.headers).not.toHaveProperty('Authorization');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng xuất quản trị' }));
    await screen.findByRole('heading', { name: 'Chào mừng trở lại.' });
    expect(screen.queryByText('Dữ liệu quản trị')).toBeNull();
    expect(getAdminToken()).toBe('');
    expect(screen.getByLabelText<HTMLInputElement>('Mật khẩu', { exact: true }).value).toBe('');
  });

  it('returns an expired restored session to the dedicated login page', async () => {
    setAdminToken('qa-expired');
    vi.mocked(fetch).mockResolvedValue(json({ message: 'Expired' }, 401));
    render(<App />);
    await screen.findByRole('heading', { name: 'Chào mừng trở lại.' });
    expect(getAdminToken()).toBe('');
    expect(screen.queryByRole('navigation', { name: 'Điều hướng quản trị' })).toBeNull();
  });

  it('supports showing the password without submitting or storing credentials', async () => {
    render(<AdminSignIn />);
    const password = screen.getByLabelText<HTMLInputElement>('Mật khẩu', { exact: true });
    await userEvent.type(password, 'Testing123!');
    await userEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
    expect(password.type).toBe('text'); expect(password.value).toBe('Testing123!');
    await userEvent.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }));
    expect(password.type).toBe('password');
    expect(fetch).not.toHaveBeenCalled(); expect(sessionStorage.length).toBe(0); expect(localStorage.length).toBe(0);
  });

  it('rejects a customer login without entering the admin workspace', async () => {
    vi.mocked(fetch).mockResolvedValue(json({ accessToken: 'qa-customer', user: { role: 'CUSTOMER', fullName: 'QA' } }));
    const entered = vi.fn(); render(<AdminSignIn onAuthenticated={entered} />);
    await userEvent.type(screen.getByLabelText('Email ADMIN'), 'customer@example.test');
    await userEvent.type(screen.getByLabelText('Mật khẩu', { exact: true }), 'Testing123!');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await screen.findByRole('alert');
    expect(screen.getByText('Tài khoản này không có quyền ADMIN.')).toBeTruthy();
    expect(getAdminToken()).toBe(''); expect(entered).not.toHaveBeenCalled();
  });

  it('deduplicates pending login and ignores a response after unmount', async () => {
    const pending = deferred<Response>(); let signal: AbortSignal | undefined;
    vi.mocked(fetch).mockImplementation(async (_input, options) => { signal = options?.signal as AbortSignal; return pending.promise; });
    const entered = vi.fn(); const view = render(<AdminSignIn onAuthenticated={entered} />);
    await userEvent.type(screen.getByLabelText('Email ADMIN'), 'owner@example.test');
    await userEvent.type(screen.getByLabelText('Mật khẩu', { exact: true }), 'Testing123!');
    const form = screen.getByRole('form');
    fireEvent.submit(form); fireEvent.submit(form);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    view.unmount(); expect(signal?.aborted).toBe(true);
    await act(async () => pending.resolve(json({ accessToken: 'qa-late', user: { role: 'ADMIN', fullName: 'QA' } })));
    expect(getAdminToken()).toBe(''); expect(entered).not.toHaveBeenCalled();
  });
});
