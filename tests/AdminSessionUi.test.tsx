import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AdminSessionBoundary, AdminLogoutNotice } from '../src/components/admin/AdminSessionBoundary';
import { AdminPage } from '../src/components/admin/AdminPage';
import { completeAdminLogin, getAdminSessionKey, getAdminToken, expireAdminSession, refreshAdminSession, logoutAdmin } from '../src/api/adminSession';
import type { AdminAuth } from '../src/api/adminSession';
import { adminJson, jsonBody } from '../src/api/adminHttp';
import { useAdminSession } from '../src/hooks/useAdminSession';
import { LiveProductsPage } from '../src/pages/LiveProductsPage';
import { product } from './managementFixtures';
import { deferred, json } from './fixtures';

const auth = (access = 'first', refresh = 'refresh-first', actor = 'actor-a', scope = 'OWNER', expiresIn = 1800): AdminAuth => ({ accessToken: access, refreshToken: refresh, expiresIn, refreshExpiresIn: 3600, user: { id: actor, role: 'ADMIN', fullName: 'QA' }, scope });
function Draft({ token }: { token: string }) {
  const [value, setValue] = useState(''), [message, setMessage] = useState('');
  return <><label>Tên sản phẩm đang nhập<input value={value} onChange={e => setValue(e.target.value)} /></label><button onClick={() => { void adminJson(token, '/admin/draft', jsonBody('POST', { title: value }, undefined, { 'Idempotency-Key': 'draft-key' })).then(() => setMessage('Đã lưu')).catch(() => setMessage('Chưa lưu')); }}>Lưu nháp</button><p>{message}</p></>;
}
function Harness() {
  const key = useAdminSession();
  return key ? <AdminSessionBoundary><AdminPage title="Sản phẩm" description="">{token => <Draft token={token} />}</AdminPage></AdminSessionBoundary> : <><AdminLogoutNotice /><p>Đã đóng workspace</p></>;
}
async function inputDraft() { await userEvent.type(screen.getByLabelText('Tên sản phẩm đang nhập'), 'Áo đang soạn'); }

describe('admin form continuity', () => {
  it('preserves the real product editor through expired-refresh reauthentication and requires explicit save', async () => {
    completeAdminLogin(auth());
    const fetcher = vi.mocked(fetch).mockImplementation(async (url, init) => {
      const path = String(url);
      if (path.endsWith('/auth/login')) return json(auth('resumed', 'refresh-resumed'));
      if (path.endsWith('/admin/access')) return json({ id: 'actor-a', scope: 'OWNER' });
      if (path.endsWith('/admin/products/p')) return json(product());
      if (path.endsWith('/admin/products')) return json([product()]);
      if (path.includes('/requests/')) return json({}, 404);
      throw new Error('Unexpected product request ' + path + ' ' + init?.method);
    });
    render(<AdminSessionBoundary><LiveProductsPage /></AdminSessionBoundary>);
    await userEvent.click(await screen.findByRole('button', { name: 'Sửa sản phẩm' }));
    await userEvent.clear(await screen.findByLabelText('Tên sản phẩm')); await userEvent.type(screen.getByLabelText('Tên sản phẩm'), 'Tên chưa lưu');
    act(() => expireAdminSession(getAdminSessionKey()));
    expect(screen.queryByRole('button', { name: 'Lưu sản phẩm' })).toBeNull();
    await userEvent.keyboard('{Escape}');
    await userEvent.type(screen.getByLabelText('Email ADMIN'), 'qa@example.test'); await userEvent.type(screen.getByLabelText('Mật khẩu', { exact: true }), 'Example123!'); await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Đăng nhập lại để tiếp tục' })).toBeNull());
    expect(screen.getByLabelText<HTMLInputElement>('Tên sản phẩm').value).toBe('Tên chưa lưu'); expect(fetcher.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(false);
  });
  it('keeps controlled fields and focus across automatic 401 refresh and saves only with the same receipt', async () => {
    completeAdminLogin(auth());
    const fetcher = vi.mocked(fetch).mockImplementation(async (url, init) => String(url).endsWith('/auth/refresh') ? json(auth('next', 'refresh-next')) : new Headers(init?.headers).get('Authorization') === 'Bearer first' ? json({}, 401) : json({ id: 'saved' }));
    render(<Harness />); await inputDraft(); const input = screen.getByLabelText('Tên sản phẩm đang nhập'); input.focus();
    await userEvent.click(screen.getByRole('button', { name: 'Lưu nháp' })); await screen.findByText('Đã lưu');
    expect(screen.getByLabelText<HTMLInputElement>('Tên sản phẩm đang nhập').value).toBe('Áo đang soạn');
    const writes = fetcher.mock.calls.filter(([url]) => String(url).endsWith('/admin/draft')); expect(writes).toHaveLength(2); expect(writes[1][1]?.body).toBe(writes[0][1]?.body); expect(writes[1][1]?.headers).toHaveProperty('Idempotency-Key', 'draft-key');
  });
  it('hides and locks draft during reauthentication, then resumes same actor/scope without auto-submit', async () => {
    completeAdminLogin(auth()); render(<Harness />); await inputDraft(); const key = getAdminSessionKey();
    act(() => expireAdminSession(key)); expect(screen.queryByRole('textbox', { name: 'Tên sản phẩm đang nhập' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Đăng nhập lại để tiếp tục' })).toBeTruthy();
    vi.mocked(fetch).mockImplementation(async url => String(url).endsWith('/auth/login') ? json(auth('next', 'refresh-next')) : json({ id: 'actor-a', scope: 'OWNER' }));
    await userEvent.type(screen.getByLabelText('Email ADMIN'), 'qa@example.test'); await userEvent.type(screen.getByLabelText('Mật khẩu', { exact: true }), 'Example123!');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByLabelText<HTMLInputElement>('Tên sản phẩm đang nhập').value).toBe('Áo đang soạn'); expect(getAdminSessionKey()).toBe(key);
    expect(vi.mocked(fetch).mock.calls.some(([url]) => String(url).endsWith('/admin/draft'))).toBe(false);
  });
  it('a different actor or changed scope discards old private fields', async () => {
    completeAdminLogin(auth()); render(<Harness />); await inputDraft(); act(() => expireAdminSession(getAdminSessionKey()));
    vi.mocked(fetch).mockImplementation(async url => String(url).endsWith('/auth/login') ? json(auth('other', 'other-refresh', 'actor-b', 'SUPPORT')) : json({ id: 'actor-b', scope: 'SUPPORT' }));
    await userEvent.type(screen.getByLabelText('Email ADMIN'), 'other@example.test'); await userEvent.type(screen.getByLabelText('Mật khẩu', { exact: true }), 'Example123!');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); expect(screen.getByLabelText<HTMLInputElement>('Tên sản phẩm đang nhập').value).toBe('');
  });
  it('a failed reauthentication keeps hidden draft and never replays a mutation', async () => {
    completeAdminLogin(auth()); render(<Harness />); await inputDraft(); const key = getAdminSessionKey(); act(() => expireAdminSession(key));
    vi.mocked(fetch).mockResolvedValue(json({}, 401));
    await userEvent.type(screen.getByLabelText('Email ADMIN'), 'qa@example.test'); await userEvent.type(screen.getByLabelText('Mật khẩu', { exact: true }), 'Wrong123!');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' })); await screen.findByText('Email hoặc mật khẩu không đúng.');
    expect(getAdminSessionKey()).toBe(key); act(() => { completeAdminLogin(auth('next', 'next-refresh')); });
    expect(screen.getByLabelText<HTMLInputElement>('Tên sản phẩm đang nhập').value).toBe('Áo đang soạn'); expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('logout removes the draft immediately while server revocation is pending', async () => {
    completeAdminLogin(auth()); const pending = deferred<Response>(); vi.mocked(fetch).mockReturnValue(pending.promise);
    render(<Harness />); await inputDraft(); fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất quản trị' }));
    await screen.findByText('Đã đóng workspace'); expect(getAdminToken()).toBe(''); expect(screen.queryByLabelText('Tên sản phẩm đang nhập')).toBeNull();
    await act(async () => pending.resolve(new Response(null, { status: 204 })));
  });
  it('temporary refresh error keeps fields and retry succeeds without remount', async () => {
    completeAdminLogin(auth()); render(<Harness />); await inputDraft(); vi.mocked(fetch).mockResolvedValueOnce(json({}, 503));
    await act(async () => { await refreshAdminSession(getAdminSessionKey()).catch(() => undefined); });
    expect(screen.getByRole('alert')).toBeTruthy(); expect(screen.getByLabelText<HTMLInputElement>('Tên sản phẩm đang nhập').value).toBe('Áo đang soạn');
    vi.mocked(fetch).mockResolvedValueOnce(json(auth('next', 'refresh-next'))); await userEvent.click(screen.getByRole('button', { name: 'Thử làm mới phiên' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull()); expect(screen.getByLabelText<HTMLInputElement>('Tên sản phẩm đang nhập').value).toBe('Áo đang soạn');
  });
  it('refreshes near expiry in the background while the user types', async () => {
    vi.useFakeTimers();
    try {
      completeAdminLogin(auth('first', 'refresh-first', 'actor-a', 'OWNER', 31));
      vi.mocked(fetch).mockResolvedValue(json(auth('next', 'refresh-next'))); render(<Harness />);
      fireEvent.change(screen.getByLabelText('Tên sản phẩm đang nhập'), { target: { value: 'Chưa gửi' } });
      await act(async () => { await vi.advanceTimersByTimeAsync(1200); });
      expect(getAdminToken()).toBe('next'); expect(screen.getByLabelText<HTMLInputElement>('Tên sản phẩm đang nhập').value).toBe('Chưa gửi'); expect(fetch).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); }
  });
  it('can retry server logout from the login screen after an offline failure', async () => {
    completeAdminLogin(auth()); render(<Harness />); vi.mocked(fetch).mockRejectedValueOnce(new Error('offline'));
    await act(async () => { await logoutAdmin(getAdminSessionKey()); });
    await screen.findByRole('alert'); vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await userEvent.click(screen.getByRole('button', { name: 'Thử thu hồi lại' })); await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });
});
