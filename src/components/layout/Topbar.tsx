import { lazy, Suspense } from 'react';
import { Calendar, Menu, Moon, Search, Sun } from 'lucide-react';
import { useAdmin } from '../../context/adminStore';
import type { DateRangePreset, NavPageId } from '../../types/ecommerce';

const LiveToolbar = lazy(() => import('./LiveToolbar').then(module => ({ default: module.LiveToolbar })));

const PAGE_TITLES: Record<NavPageId, { title: string; section: string }> = {
  overview: { title: 'Bảng điều khiển', section: 'Tổng quan' },
  analytics: { title: 'Báo cáo & Phân tích', section: 'Tổng quan' },
  orders: { title: 'Đơn hàng & Vận chuyển', section: 'Bán hàng' },
  returns: { title: 'Đổi trả & Hoàn tiền', section: 'Bán hàng' },
  products: { title: 'Sản phẩm & Biến thể', section: 'Danh mục' },
  categories: { title: 'Danh mục ngành hàng', section: 'Danh mục' },
  inventory: { title: 'Quản lý Kho hàng', section: 'Kho vận' },
  customers: { title: 'Khách hàng & Thành viên', section: 'CRM' },
  promotions: { title: 'Khuyến mãi & Flash Sale', section: 'Tăng trưởng' },
  app_storefront: { title: 'Nội dung & Thông báo', section: 'Mobile App' },
  reviews_support: { title: 'Đánh giá & CSKH', section: 'Hỗ trợ' },
  settings: { title: 'Cài đặt & Phân quyền', section: 'Hệ thống' },
};

const DATE_RANGE_LABELS: Record<DateRangePreset, string> = {
  today: 'Hôm nay',
  '7d': '7 ngày qua',
  '30d': '30 ngày qua',
  quarter: 'Quý này',
};

export function Topbar() {
  const { activePage, dateRange, setDateRange, theme, toggleTheme, setMobileMenuOpen, setCommandOpen } = useAdmin();
  const pageInfo = PAGE_TITLES[activePage];

  return <header className="admin-topbar">
    <div className="topbar-left">
      <button type="button" className="icon-btn mobile-only" onClick={() => setMobileMenuOpen(true)} aria-label="Mở menu">
        <Menu size={18} />
      </button>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <span className="desktop-only" style={{ fontSize: 13, color: 'var(--text-muted)' }}>{pageInfo.section}</span>
        <span className="desktop-only" style={{ color: 'var(--text-faint)' }}>/</span>
        <span style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{pageInfo.title}</span>
      </div>
    </div>
    <div className="topbar-right">
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCommandOpen(true)} style={{ justifyContent: 'space-between', color: 'var(--text-muted)', fontWeight: 500 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <Search size={14} />
          <span className="desktop-only">Tìm đơn, sản phẩm, khách...</span>
          <span className="mobile-only">Tìm kiếm</span>
        </span>
        <kbd className="desktop-only mono" style={{ fontSize: 11, padding: '1px 5px', borderRadius: 5, background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}>Ctrl+K</kbd>
      </button>
      {(activePage === 'overview' || activePage === 'analytics') && <div className="desktop-only" style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
        <Calendar size={14} style={{ position: 'absolute', left: 10, color: 'var(--text-muted)', pointerEvents: 'none' }} />
        <select className="select" value={dateRange} onChange={event => setDateRange(event.target.value as DateRangePreset)} style={{ paddingLeft: 30, paddingTop: 6, paddingBottom: 6, fontSize: 12.5, width: 'auto' }} aria-label="Chọn khoảng thời gian">
          {(Object.keys(DATE_RANGE_LABELS) as DateRangePreset[]).map(value => <option key={value} value={value}>{DATE_RANGE_LABELS[value]}</option>)}
        </select>
      </div>}
      <Suspense fallback={null}><LiveToolbar /></Suspense>
      <button type="button" className="icon-btn" onClick={toggleTheme} title={theme === 'light' ? 'Chuyển sang Giao diện Tối' : 'Chuyển sang Giao diện Sáng'} aria-label="Đổi giao diện Sáng/Tối">
        {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
      </button>
    </div>
  </header>;
}
