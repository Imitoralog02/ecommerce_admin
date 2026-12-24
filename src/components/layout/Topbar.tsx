import { lazy,Suspense,useEffect, useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCheck,
  Menu,
  Moon,
  Plus,
  Search,
  Smartphone,
  Sun,
} from 'lucide-react';
import { useAdmin } from '../../context/adminStore';
import type { DateRangePreset, NavPageId } from '../../types/ecommerce';
const LiveToolbar=lazy(()=>import('./LiveToolbar').then(module=>({default:module.LiveToolbar})));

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
  const {
    activePage,
    setActivePage,
    dateRange,
    setDateRange,
    theme,
    toggleTheme,
    setMobileMenuOpen,
    setCommandOpen,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    settings,
    dataMode,
    setDataMode,
    setSelectedOrderId,
    setLiveTarget,
  } = useAdmin();

  const [notiOpen, setNotiOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const notiRef = useRef<HTMLDivElement>(null);
  const quickRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const pageInfo = PAGE_TITLES[activePage];

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notiRef.current && !notiRef.current.contains(e.target as Node)) {
        setNotiOpen(false);
      }
      if (quickRef.current && !quickRef.current.contains(e.target as Node)) {
        setQuickAddOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="admin-topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-only"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Mở menu"
        >
          <Menu size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span className="desktop-only" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {pageInfo.section}
          </span>
          <span className="desktop-only" style={{ color: 'var(--text-faint)' }}>
            /
          </span>
          <span
            style={{
              fontWeight: 700,
              fontSize: 14.5,
              color: 'var(--text-primary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {pageInfo.title}
          </span>
        </div>

        {dataMode === 'demo' && <span
          className="desktop-only badge badge-success"
          style={{ marginLeft: 8, fontSize: 11.5, padding: '2px 8px' }}
        >
          <Smartphone size={12} />
          App v{settings.appVersionIOS} Live
        </span>}
      </div>

      <div className="topbar-right">
        <select aria-label="Nguồn dữ liệu" value={dataMode} onChange={event => { const mode = event.target.value as 'live' | 'demo'; setSelectedOrderId(null);setLiveTarget(null);setCommandOpen(false);setDataMode(mode); setActivePage(mode === 'live' ? 'products' : 'overview'); }} style={{ maxWidth: 150 }}>
          <option value="live">API thật</option>
          <option value="demo">Dữ liệu mẫu</option>
        </select>
        {/* Global Command Search Trigger */}
        {<button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setCommandOpen(true)}
          style={{
            minWidth: 210,
            justifyContent: 'space-between',
            color: 'var(--text-muted)',
            fontWeight: 500,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Search size={14} />
            <span className="desktop-only">Tìm đơn, sản phẩm, khách...</span>
            <span className="mobile-only">Tìm kiếm</span>
          </span>
          <kbd
            className="desktop-only mono"
            style={{
              fontSize: 11,
              padding: '1px 5px',
              borderRadius: 5,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
            }}
          >
            Ctrl+K
          </kbd>
        </button>}

        {/* Date Range */}
        {(dataMode === 'demo'||activePage==='overview'||activePage==='analytics') && <div className="desktop-only" style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
          <Calendar
            size={14}
            style={{
              position: 'absolute',
              left: 10,
              color: 'var(--text-muted)',
              pointerEvents: 'none',
            }}
          />
          <select
            className="select"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as DateRangePreset)}
            style={{ paddingLeft: 30, paddingTop: 6, paddingBottom: 6, fontSize: 12.5, width: 'auto' }}
            aria-label="Chọn khoảng thời gian"
          >
            {(Object.keys(DATE_RANGE_LABELS) as DateRangePreset[]).map((key) => (
              <option key={key} value={key}>
                {DATE_RANGE_LABELS[key]}
              </option>
            ))}
          </select>
        </div>}

        {/* Quick Actions Dropdown */}
        {dataMode === 'demo' && <div ref={quickRef} style={{ position: 'relative' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setQuickAddOpen((v) => !v)}
          >
            <Plus size={15} />
            <span className="desktop-only">Tạo nhanh</span>
          </button>

          {quickAddOpen && (
            <div
              className="card"
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 8px)',
                width: 220,
                padding: 6,
                boxShadow: 'var(--shadow-lg)',
                zIndex: 50,
              }}
            >
              {[
                { label: '+ Thêm sản phẩm mới', page: 'products' as NavPageId },
                { label: '+ Tạo đơn hàng thủ công', page: 'orders' as NavPageId },
                { label: '+ Phát hành mã Voucher', page: 'promotions' as NavPageId },
                { label: '+ Gửi Push Notification', page: 'app_storefront' as NavPageId },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="nav-item"
                  style={{ padding: '8px 10px', fontSize: 13 }}
                  onClick={() => {
                    setActivePage(item.page);
                    setQuickAddOpen(false);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>}

        {/* Theme Toggle */}
        {dataMode==='live'&&<Suspense fallback={null}><LiveToolbar/></Suspense>}
        <button
          type="button"
          className="icon-btn"
          onClick={toggleTheme}
          title={theme === 'light' ? 'Chuyển sang Giao diện Tối' : 'Chuyển sang Giao diện Sáng'}
          aria-label="Đổi giao diện Sáng/Tối"
        >
          {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
        </button>

        {/* Notifications */}
        {dataMode === 'demo' && <div ref={notiRef} style={{ position: 'relative' }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setNotiOpen((v) => !v)}
            aria-label="Thông báo hệ thống"
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -3,
                  right: -3,
                  minWidth: 17,
                  height: 17,
                  borderRadius: 999,
                  background: 'var(--danger)',
                  color: '#fff',
                  fontSize: 10.5,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 4px',
                  border: '2px solid var(--bg-surface)',
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {notiOpen && (
            <div
              className="card"
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 8px)',
                width: 340,
                maxWidth: '90vw',
                boxShadow: 'var(--shadow-lg)',
                zIndex: 50,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '12px 14px',
                  borderBottom: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>Thông báo vận hành</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={markAllNotificationsRead}
                >
                  <CheckCheck size={14} /> Đánh dấu đã đọc
                </button>
              </div>
              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      setActivePage(n.targetPage);
                      setNotiOpen(false);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '12px 14px',
                      border: 'none',
                      borderBottom: '1px solid var(--border-color)',
                      background: n.read ? 'transparent' : 'var(--brand-soft)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)' }}>
                        {n.title}
                      </span>
                      {!n.read && (
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            background: 'var(--brand)',
                            flexShrink: 0,
                            marginTop: 5,
                          }}
                        />
                      )}
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{n.description}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>{n.time}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>}
      </div>
    </header>
  );
}
