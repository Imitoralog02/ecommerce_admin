import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { getAdminSessionRevision, getAdminSessionState, getAdminLogoutError, subscribeAdminSession, refreshAdminSession, logoutAdmin, retryAdminLogout } from '../../api/adminSession';
import { AdminSignIn } from './AdminSignIn';
import './AdminSessionBoundary.css';

function useAdminSessionStatus() {
  useSyncExternalStore(subscribeAdminSession, getAdminSessionRevision, () => 0);
  return getAdminSessionState();
}

export function AdminLogoutNotice() {
  useAdminSessionStatus();
  const message = getAdminLogoutError();
  return message ? <div className="admin-session-notice" role="alert"><p>{message}</p><button type="button" className="btn btn-secondary" onClick={() => { void retryAdminLogout(); }}>Thử thu hồi lại</button></div> : null;
}

export function AdminSessionBoundary({ children }: { children: ReactNode }) {
  const session = useAdminSessionStatus();
  const blocked = session?.status === 'reauth';
  const dialog = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!blocked) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.current?.querySelector<HTMLInputElement>('input')?.focus();
    // Background editor modals have global Escape listeners. They must not
    // discard a hidden form while the session recovery dialog owns focus.
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.ctrlKey && event.key.toLowerCase() === 'k') { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    window.addEventListener('keydown', keydown, true);
    return () => { window.removeEventListener('keydown', keydown, true); if (previousFocus.current?.isConnected) previousFocus.current.focus(); };
  }, [blocked]);
  useEffect(() => {
    if (!session || session.status !== 'active' || !session.expiresAt) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const key = session.key;
    const run = async () => {
      try { await refreshAdminSession(key); } catch { /* Keep form and expose retry/reauth state. */ }
      if (!disposed && getAdminSessionState()?.key === key && getAdminSessionState()?.status === 'active') timer = setTimeout(() => { void run(); }, 30000);
    };
    timer = setTimeout(() => { void run(); }, Math.max(1000, session.expiresAt - Date.now() - 30000));
    const focus = () => { if (document.visibilityState === 'visible' && (getAdminSessionState()?.expiresAt ?? Infinity) - Date.now() < 30000) void run(); };
    window.addEventListener('focus', focus);
    return () => { disposed = true; clearTimeout(timer); window.removeEventListener('focus', focus); };
  }, [session?.key, session?.status, session?.expiresAt, session]);
  return <>
    <AdminLogoutNotice />
    {session?.refreshError && !blocked && <div className="admin-session-notice" role="alert"><p>{session.refreshError}</p><button type="button" className="btn btn-secondary" onClick={() => { void refreshAdminSession(session.key).catch(() => undefined); }}>Thử làm mới phiên</button></div>}
    <div hidden={blocked} inert={blocked} aria-hidden={blocked || undefined}>{children}</div>
    {blocked && <div className="admin-session-overlay"><section ref={dialog} className="admin-session-dialog" role="dialog" aria-modal="true" aria-label="Đăng nhập lại để tiếp tục">
      <h1>Phiên quản trị cần đăng nhập lại</h1>
      <p>Nội dung đang nhập được giữ tạm trong tab này. Đăng nhập cùng tài khoản và cùng quyền để tiếp tục. Dùng tài khoản khác sẽ đóng nội dung cũ.</p>
      <AdminSignIn reauthenticate />
      <button type="button" className="btn btn-secondary" onClick={() => { void logoutAdmin(session!.key); }}>Đóng phiên và bỏ nội dung đang nhập</button>
    </section></div>}
  </>;
}
