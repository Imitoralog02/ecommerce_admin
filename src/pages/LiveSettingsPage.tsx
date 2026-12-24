import { StaffManagement } from '../components/admin/StaffManagement';
import { useCallback,useState } from 'react';
import { useAdminAccess } from '../auth/AdminAccessContext';
import { LiveTabs } from '../components/admin/LiveTools';
import { StorefrontSettings } from './LiveStorefrontPage';
import { Badge } from '../components/ui/Badge';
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
export function LiveSettingsPage() {
  const [tab,setTab]=useState('profile'),access=useAdminAccess();
  const options=[{value:'profile',label:'Hồ sơ quản trị'},{value:'store',label:'Cửa hàng & App'},{value:'operations',label:'Thanh toán & Vận chuyển'},{value:'staff',label:'Nhân viên & Phân quyền'},{value:'inbox',label:'Hộp thư'}].filter(row=>row.value==='store'?access.can('storefront'):row.value==='staff'?access.can('staff'):true);
  return <AdminPage title="Cài đặt hệ thống & Phân quyền" description="Quản lý hồ sơ, cấu hình cửa hàng, nhân viên và nhật ký quản trị.">{token=><><LiveTabs label="Nhóm cài đặt" value={tab} options={options} onChange={setTab}/>{tab==='profile'?<Profile token={token}/>:tab==='store'?<StorefrontSettings token={token}/>:tab==='staff'?<StaffManagement token={token}/>:tab==='inbox'?<Notifications token={token}/>:<div className="grid-2"><section className="card admin-card"><h2>Thanh toán</h2><Badge tone="success" dot>COD đang sử dụng</Badge><p>Thu hộ khi giao hàng. Mỗi lần ghi nhận đã giao yêu cầu số tiền thu đúng tổng đơn và mã đối soát. Biên nhận được lưu trong chi tiết đơn.</p></section><section className="card admin-card"><h2>Vận chuyển</h2><Badge tone="info" dot>Quản lý thủ công</Badge><p>Nhập mã vận đơn và ngày giao dự kiến khi chuyển đơn sang đang giao. Cập nhật giao hàng và đối soát từ màn hình Đơn hàng.</p></section></div>}</>}</AdminPage>;
}
