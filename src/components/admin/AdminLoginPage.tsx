import { ArrowUpRight, Box, Check, Layers3, Moon, ShieldCheck, ShoppingBag, Sun } from 'lucide-react';
import { useAdmin } from '../../context/adminStore';
import { AdminSignIn } from './AdminSignIn';
import './AdminLoginPage.css';

export function AdminLoginPage({ onAuthenticated }: { onAuthenticated: () => void }) {
  const { theme, toggleTheme } = useAdmin();
  return <main className="admin-login-page">
    <section className="admin-login-brand" aria-label="NÉORA Admin">
      <a className="admin-login-wordmark" href="#" aria-label="NÉORA Admin — Trang đăng nhập"><span className="admin-login-monogram" aria-hidden="true">N<span>✦</span></span><span>NÉORA<span className="admin-login-wordmark-caption">ADMIN SPACE</span></span></a>
      <div className="admin-login-story"><span className="admin-login-eyebrow">CHĂM CHÚT TỪNG TRẢI NGHIỆM</span>
        <h1>Một không gian.<br /> Mọi kết nối<span>.</span></h1>
        <p>Từ sản phẩm đến đơn hàng, cùng NÉORA<br className="admin-login-desktop-break" /> vận hành cửa hàng theo cách của bạn.</p>
      </div>
      <div className="admin-login-art" aria-hidden="true">
        <div className="admin-login-orbit admin-login-orbit-one" /><div className="admin-login-orbit admin-login-orbit-two" />
        <div className="admin-login-art-spark">✦</div>
        <div className="admin-login-art-card"><div className="admin-login-art-top"><span><span className="admin-login-art-dot" /> NÉORA / WORKSPACE</span><ArrowUpRight size={18} /></div>
          <div className="admin-login-art-heading"><span>Mọi thứ, thật ngăn nắp.</span><Layers3 size={22} /></div>
          <div className="admin-login-art-row"><span className="admin-login-art-icon"><ShoppingBag size={20} /></span><div><strong>Đơn hàng</strong><span>Theo dõi từng bước</span></div><span className="admin-login-art-check"><Check size={14} /></span></div>
          <div className="admin-login-art-row"><span className="admin-login-art-icon"><Box size={20} /></span><div><strong>Sản phẩm & kho</strong><span>Quản lý trong tầm tay</span></div><span className="admin-login-art-check"><Check size={14} /></span></div>
        </div>
        <div className="admin-login-art-tag"><span>✦</span> Kết nối để phát triển</div>
      </div>
      <div className="admin-login-brand-footer"><span>THỜI TRANG. TRẢI NGHIỆM. KẾT NỐI.</span><span>© {new Date().getFullYear()} NÉORA</span></div>
    </section>
    <section className="admin-login-content" aria-label="Đăng nhập quản trị">
      <div className="admin-login-top"><span><span className="admin-login-status-dot" /> Dành cho đội ngũ NÉORA</span><button type="button" className="admin-login-theme" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button></div>
      <div className="admin-login-form-wrap"><div className="admin-login-form-mark"><ShieldCheck size={24} aria-hidden="true" /></div><AdminSignIn onAuthenticated={onAuthenticated} /></div>
      <footer className="admin-login-footer"><ShieldCheck size={15} aria-hidden="true" /><span>Truy cập theo quyền được cấp cho tài khoản của bạn.</span></footer>
    </section>
  </main>;
}
