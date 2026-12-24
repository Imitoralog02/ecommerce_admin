import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminSignIn } from '../src/components/admin/AdminPage';
import { deferred, json } from './fixtures';

async function start() {
  render(<AdminSignIn />);
  await userEvent.type(screen.getByLabelText('Email ADMIN'), 'owner@example.test');
  await userEvent.click(screen.getByRole('button', { name: 'Quên mật khẩu?' }));
  expect(screen.getByLabelText<HTMLInputElement>('Email khôi phục').value).toBe('owner@example.test');
  await userEvent.click(screen.getByRole('button', { name: 'Gửi mã xác nhận' }));
}

describe('admin password recovery', () => {
  it('uses the public reset request and displays the generic delivery response', async () => {
    const fetcher = vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 204 }));
    await start();
    await screen.findByLabelText('Mã xác nhận 8 chữ số');
    expect(fetcher.mock.calls).toHaveLength(1);
    const [path, options] = fetcher.mock.calls[0];
    expect(path).toBe('/api/v1/auth/password-reset/request');
    expect(JSON.parse(options?.body as string)).toEqual({ email: 'owner@example.test' });
    expect(options?.headers).not.toHaveProperty('Authorization');
    expect(await screen.findByText(/Nếu email đã đăng ký/)).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Email khôi phục').readOnly).toBe(true);
  });

  it('validates confirmation and returns to sign-in after a successful reset without storing secrets', async () => {
    const fetcher = vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 204 }));
    await start();
    await userEvent.type(await screen.findByLabelText('Mã xác nhận 8 chữ số'), '12345678');
    await userEvent.type(screen.getByLabelText('Mật khẩu mới', { exact: true }), 'TestingNew123!');
    await userEvent.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'Different123!');
    await userEvent.click(screen.getByRole('button', { name: 'Đặt lại mật khẩu' }));
    await screen.findByText('Hai mật khẩu chưa khớp.');
    expect(fetcher.mock.calls).toHaveLength(1);
    await userEvent.clear(screen.getByLabelText('Nhập lại mật khẩu mới'));
    await userEvent.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'TestingNew123!');
    await userEvent.click(screen.getByRole('button', { name: 'Đặt lại mật khẩu' }));
    await screen.findByText('Đã đặt lại mật khẩu. Đăng nhập bằng mật khẩu mới của bạn.');
    const [path, options] = fetcher.mock.calls[1];
    expect(path).toBe('/api/v1/auth/password-reset/confirm');
    expect(JSON.parse(options?.body as string)).toEqual({ email: 'owner@example.test', code: '12345678', newPassword: 'TestingNew123!' });
    expect(screen.getByLabelText<HTMLInputElement>('Mật khẩu', { exact: true }).value).toBe('');
    expect(sessionStorage.length).toBe(0); expect(localStorage.length).toBe(0);
    expect(fetcher.mock.calls).toHaveLength(2);
  });

  it('keeps the form available when email delivery fails', async () => {
    vi.mocked(fetch).mockResolvedValue(json({ message: 'Chưa thể gửi email khôi phục' }, 503));
    await start();
    await screen.findByText('Chưa thể gửi email khôi phục');
    expect(screen.queryByLabelText('Mã xác nhận 8 chữ số')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Quay lại đăng nhập' }));
    expect(screen.getByLabelText<HTMLInputElement>('Email ADMIN').value).toBe('owner@example.test');
    expect(screen.queryByText('Đã đặt lại mật khẩu. Đăng nhập bằng mật khẩu mới của bạn.')).toBeNull();
  });

  it('shows an invalid or expired code error without claiming success', async () => {
    const fetcher = vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(json({ message: 'Mã khôi phục không hợp lệ hoặc đã hết hạn' }, 400));
    await start();
    await userEvent.type(await screen.findByLabelText('Mã xác nhận 8 chữ số'), '00000000');
    await userEvent.type(screen.getByLabelText('Mật khẩu mới', { exact: true }), 'TestingNew123!');
    await userEvent.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'TestingNew123!');
    await userEvent.click(screen.getByRole('button', { name: 'Đặt lại mật khẩu' }));
    await screen.findByText('Mã khôi phục không hợp lệ hoặc đã hết hạn');
    expect(screen.getByRole('button', { name: 'Đặt lại mật khẩu' })).toBeTruthy();
    expect(fetcher.mock.calls).toHaveLength(2);
    expect(sessionStorage.length).toBe(0);
  });

  it('aborts a pending request when the sign-in page unmounts', async () => {
    const pending = deferred<Response>();let signal: AbortSignal | undefined;
    vi.mocked(fetch).mockImplementation(async (_input, options) => { signal = options?.signal as AbortSignal; return pending.promise; });
    const view = render(<AdminSignIn />);
    await userEvent.click(screen.getByRole('button', { name: 'Quên mật khẩu?' }));
    await userEvent.type(screen.getByLabelText('Email khôi phục'), 'owner@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Gửi mã xác nhận' }));
    await waitFor(() => expect(signal).toBeDefined());
    view.unmount();expect(signal?.aborted).toBe(true);
    await act(async () => pending.resolve(new Response(null, { status: 204 })));
    expect(sessionStorage.length).toBe(0);
  });
});
