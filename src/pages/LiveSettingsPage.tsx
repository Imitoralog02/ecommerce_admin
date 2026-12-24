import { StaffManagement } from '../components/admin/StaffManagement';
import { useCallback } from 'react';
import { getAdminNotifications, getAdminProfile, readAdminNotification, saveAdminProfile } from '../api/adminManagement';
import type { AdminProfile } from '../api/adminManagement';
import { AdminPage, ResourceError } from '../components/admin/AdminPage';
import { useAdminResource } from '../hooks/useAdminResource';
import { useAdminMutation } from '../hooks/useAdminMutation';
import { formatDateTime } from '../utils/format';

function ProfileForm({ token, profile, saved }: { token: string; profile: AdminProfile; saved: (p: AdminProfile) => void }) {
  const action = useAdminMutation();
  function submit(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); const f = new FormData(e.currentTarget); const name = String(f.get('name') ?? '').trim(), phone = String(f.get('phone') ?? '').trim(); if (!name || name.length > 100 || phone.length > 20) { action.setError('Tên tối đa 100 ký tự, số điện thoại tối đa 20 ký tự.'); return; } void action.run(signal => saveAdminProfile(token, name, phone, signal), saved); }
  return <form className="card admin-card admin-form" onSubmit={submit}><h2>Hồ sơ tài khoản quản trị</h2><p>{profile.email} · {profile.role}</p>{action.error && <p className="return-error" role="alert">{action.error}</p>}<fieldset disabled={action.busy}><label className="form-field">Tên hiển thị ADMIN<input className="input" name="name" maxLength={100} required defaultValue={profile.fullName} /></label><label className="form-field">Điện thoại ADMIN<input className="input" name="phone" maxLength={20} defaultValue={profile.phone ?? ''} /></label><button className="btn btn-primary">{action.busy ? 'Đang lưu…' : 'Lưu hồ sơ ADMIN'}</button></fieldset><p className="return-muted">Không thay đổi email, vai trò hay mật khẩu từ biểu mẫu này.</p></form>;
}
function Profile({ token }: { token: string }) {
  const load = useCallback((signal: AbortSignal) => getAdminProfile(token, signal), [token]); const { result, reload, replace } = useAdminResource(load);
  return result.state === 'loading' ? <p role="status">Đang tải hồ sơ…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <ProfileForm key={result.data.fullName + result.data.phone} token={token} profile={result.data} saved={replace} />;
}
function Notifications({ token }: { token: string }) {
  const load = useCallback((signal: AbortSignal) => getAdminNotifications(token, signal), [token]); const { result, reload, replace } = useAdminResource(load); const action = useAdminMutation();
  return <section className="admin-list"><div className="admin-toolbar"><h2>Thông báo của tài khoản ADMIN</h2><button className="btn btn-secondary" onClick={reload}>Tải lại thông báo</button></div><p className="return-muted">Đây là hộp thư của tài khoản đang đăng nhập, không phải toàn bộ thông báo của khách hàng hoặc hệ thống gửi push.</p>{action.error && <p role="alert" className="return-error">{action.error}</p>}
    {result.state === 'loading' ? <p role="status">Đang tải thông báo…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <>{result.data.map(n => <article className="card admin-card" key={n.id}><h3>{n.title}</h3><p>{n.message}</p><p>{formatDateTime(n.createdAt)} · {n.read ? 'Đã đọc' : 'Chưa đọc'}</p>{!n.read && <button className="btn btn-secondary" disabled={action.busy} onClick={() => void action.run(signal => readAdminNotification(token, n.id, signal), updated => replace(result.data.map(row => row.id === updated.id ? updated : row)))}>Đánh dấu đã đọc</button>}</article>)}{result.data.length === 0 && <p>Chưa có thông báo cho tài khoản này.</p>}</>}
  </section>;
}
export function LiveSettingsPage() { return <AdminPage title="Tài khoản quản trị" description="Hồ sơ, hộp thư cá nhân, nhân viên và nhật ký quản trị từ backend.">{token => <><Profile token={token} /><Notifications token={token} /><StaffManagement token={token} /></>}</AdminPage>; }
