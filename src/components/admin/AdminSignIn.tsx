import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react';
import { loginAdmin } from '../../api/adminOrders';
import { beginAdminLogin, completeAdminLogin, revokeTokens } from '../../api/adminSession';
import { AdminPasswordReset } from './AdminPasswordReset';

export function AdminSignIn({ onAuthenticated, reauthenticate = false }: { onAuthenticated?: () => void; reauthenticate?: boolean }) {
  const id = useId();
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [recovering, setRecovering] = useState(false), [notice, setNotice] = useState('');
  const [visible, setVisible] = useState(false), [capsLock, setCapsLock] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller; setBusy(true); setError('');
    const ticket = beginAdminLogin();
    try {
      const auth = await loginAdmin(email.trim(), password, controller.signal);
      if (!controller.signal.aborted) {
        const resumed = completeAdminLogin(auth, ticket);
        setPassword(''); if (!reauthenticate || !resumed) onAuthenticated?.();
      } else { await revokeTokens([auth.refreshToken]); }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Đăng nhập thất bại.');
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  if (recovering) return <AdminPasswordReset initialEmail={email} back={(nextEmail, changed) => {
    setEmail(nextEmail); setPassword(''); setError(''); setVisible(false);
    setNotice(changed ? 'Đã đặt lại mật khẩu. Đăng nhập bằng mật khẩu mới của bạn.' : '');
    setRecovering(false);
  }} />;

  return <form className="admin-signin" onSubmit={submit} aria-labelledby={id + '-title'} aria-busy={busy}>
    <div className="admin-signin-heading"><span className="admin-login-eyebrow">KHÔNG GIAN QUẢN TRỊ</span>
      <h2 id={id + '-title'}>Chào mừng trở lại<span>.</span></h2>
      <p>Đăng nhập để tiếp tục quản lý cửa hàng NÉORA.</p>
    </div>
    {notice && <p role="status" className="admin-login-notice">{notice}</p>}
    {error && <p role="alert" id={id + '-error'} className="admin-login-error">{error}</p>}
    <div className="admin-signin-fields">
      <div className="form-field"><label htmlFor={id + '-email'}>Email ADMIN</label>
        <div className="admin-login-input"><Mail size={18} aria-hidden="true" />
          <input id={id + '-email'} className="input" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="ban@neora.vn" required disabled={busy} value={email} onChange={event => setEmail(event.target.value)} />
        </div>
      </div>
      <div className="form-field"><div className="admin-login-label"><label htmlFor={id + '-password'}>Mật khẩu</label>
        <button type="button" className="admin-login-link" disabled={busy} onClick={() => { setPassword(''); setError(''); setVisible(false); setCapsLock(false); setRecovering(true); }}>Quên mật khẩu?</button>
      </div>
        <div className="admin-login-input"><LockKeyhole size={18} aria-hidden="true" />
          <input id={id + '-password'} className="input" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" placeholder="Nhập mật khẩu của bạn" required disabled={busy} value={password} aria-describedby={error ? id + '-error' : undefined} onChange={event => setPassword(event.target.value)} onKeyUp={event => setCapsLock(event.getModifierState('CapsLock'))} onKeyDown={event => setCapsLock(event.getModifierState('CapsLock'))} onBlur={() => setCapsLock(false)} />
          <button type="button" className="admin-login-password" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={visible} disabled={busy} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button>
        </div>
        {capsLock && <span className="admin-login-caps" role="status">Caps Lock đang bật.</span>}
      </div>
      <button type="submit" className="btn btn-primary admin-login-submit" disabled={busy}>
        {busy ? <><LoaderCircle size={18} className="admin-login-spinner" aria-hidden="true" />Đang đăng nhập…</> : <>Đăng nhập<ArrowRight size={18} aria-hidden="true" /></>}
      </button>
    </div>
    <p className="admin-login-help">Chưa có quyền truy cập? <span>Liên hệ chủ cửa hàng để được cấp tài khoản quản trị.</span></p>
  </form>;
}
