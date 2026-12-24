import { useState } from 'react';
import { requestAdminPasswordReset, confirmAdminPasswordReset } from '../../api/adminRecovery';
import { useAdminMutation } from '../../hooks/useAdminMutation';

export function AdminPasswordReset({ initialEmail, back }: { initialEmail: string; back: (email: string, changed: boolean) => void }) {
  const [email, setEmail] = useState(initialEmail), [sent, setSent] = useState(false);
  const [code, setCode] = useState(''), [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState('');
  const action = useAdminMutation();
  function request() { void action.run(signal => requestAdminPasswordReset(email.trim(), signal), () => setSent(true)); }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!sent) { request(); return; }
    if (!/^[0-9]{8}$/.test(code)) { action.setError('Nhập đủ 8 chữ số của mã xác nhận.'); return; }
    if (password.length < 8 || password.length > 72 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) { action.setError('Mật khẩu cần 8–72 ký tự, có chữ hoa, chữ thường và số.'); return; }
    if (password !== confirmation) { action.setError('Hai mật khẩu chưa khớp.'); return; }
    void action.run(signal => confirmAdminPasswordReset(email.trim(), code, password, signal), () => { setCode(''); setPassword(''); setConfirmation(''); back(email.trim(), true); });
  }
  return <form className="card return-login admin-form" onSubmit={submit}><h2>Khôi phục mật khẩu quản trị</h2><p>Dùng email tài khoản đã đăng ký. Đặt lại mật khẩu không thay đổi quyền OWNER hoặc dữ liệu mua hàng.</p>
    {action.error && <p role="alert" className="return-error">{action.error}</p>}
    <fieldset disabled={action.busy}><label className="form-field">Email khôi phục<input className="input" type="email" autoComplete="username" required readOnly={sent} value={email} onChange={event => setEmail(event.target.value)} /></label>
      {sent ? <><p role="status">Nếu email đã đăng ký, hệ thống đã gửi mã xác nhận. Kiểm tra hộp thư, thư rác hoặc chờ ít nhất một phút trước khi gửi lại.</p><label className="form-field">Mã xác nhận 8 chữ số<input className="input" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{8}" maxLength={8} value={code} onChange={event => setCode(event.target.value)} /></label>
        <label className="form-field">Mật khẩu mới<input className="input" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} /></label><p>8–72 ký tự, gồm chữ hoa, chữ thường và số. Phiên đăng nhập cũ sẽ bị thu hồi.</p>
        <label className="form-field">Nhập lại mật khẩu mới<input className="input" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={confirmation} onChange={event => setConfirmation(event.target.value)} /></label>
        <button className="btn btn-primary">{action.busy ? 'Đang xác nhận…' : 'Đặt lại mật khẩu'}</button><button type="button" className="btn btn-secondary" onClick={request}>Gửi lại mã xác nhận</button>
      </> : <button className="btn btn-primary">{action.busy ? 'Đang gửi…' : 'Gửi mã xác nhận'}</button>}
      <button type="button" className="btn btn-secondary" onClick={() => back(email.trim(), false)}>Quay lại đăng nhập</button>
    </fieldset>
  </form>;
}
