import type { ReactNode } from 'react';
import { useAdminAccess } from '../../auth/AdminAccessContext';
import { useAdminSession } from '../../hooks/useAdminSession';
import { canOpenPage } from '../../auth/adminPermissions';
import {
  BarChart3,
  Boxes,
  ChevronLeft,
  ChevronRight,
  FolderTree,
  LayoutDashboard,
  MessageSquareHeart,
  Package,
  Settings,
  ShoppingBag,
  RotateCcw,
  Smartphone,
  TicketPercent,
  Users,
  X,
} from 'lucide-react';
import { useAdmin } from '../../context/adminStore';
import type { NavPageId } from '../../types/ecommerce';

interface NavEntry {
  id: NavPageId;
  label: string;
  icon: ReactNode;
  badge?: number;
  badgeSoft?: boolean;
}

export function Sidebar() {
  const access = useAdminAccess();
  const token = useAdminSession();
  const sessionLabel = !token ? 'Chưa đăng nhập' : access.loading ? 'Đang xác minh quyền…' : access.error ? 'Không đọc được quyền' : access.scope ? 'Quyền ' + access.scope : 'Đang xác minh quyền…';
  const {
    activePage,
    setActivePage,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    orders,
    products,
    tickets,
    reviews,
    settings,
    dataMode,
  } = useAdmin();

  const pendingOrdersCount = orders.filter(
    (o) => o.status === 'pending' || o.status === 'refund_requested'
  ).length;
  const lowStockCount = products.filter((p) => p.stock <= settings.lowStockThreshold).length;
  const openSupportCount =
    tickets.filter((t) => t.status !== 'resolved').length +
    reviews.filter((r) => r.status === 'pending').length;

  const groups: { title: string; items: NavEntry[] }[] = [
    {
      title: 'Tổng quan',
      items: [
        { id: 'overview', label: 'Bảng điều khiển', icon: <LayoutDashboard size={18} /> },
        { id: 'analytics', label: 'Báo cáo & Phân tích', icon: <BarChart3 size={18} /> },
      ],
    },
    {
      title: 'Vận hành & Bán hàng',
      items: [
        {
          id: 'orders',
          label: 'Đơn hàng & Vận chuyển',
          icon: <ShoppingBag size={18} />,
          badge: dataMode === 'demo' ? pendingOrdersCount || undefined : undefined,
        },
        {
          id: 'products',
          label: 'Sản phẩm & Biến thể',
          icon: <Package size={18} />,
          badge: dataMode === 'demo' ? products.length : undefined,
          badgeSoft: true,
        },
        ...(dataMode === 'live' ? [{ id: 'returns' as const, label: 'Đổi trả & Hoàn tiền', icon: <RotateCcw size={18} /> }] : []),
        { id: 'categories', label: 'Danh mục ngành hàng', icon: <FolderTree size={18} /> },
        {
          id: 'inventory',
          label: 'Quản lý Kho hàng',
          icon: <Boxes size={18} />,
          badge: dataMode === 'demo' ? lowStockCount || undefined : undefined,
        },
      ],
    },
    {
      title: 'Khách hàng & Tăng trưởng',
      items: [
        { id: 'customers', label: 'Khách hàng & CRM', icon: <Users size={18} /> },
        { id: 'promotions', label: 'Voucher & Flash Sale', icon: <TicketPercent size={18} /> },
        { id: 'app_storefront', label: dataMode === 'live' ? 'Nội dung & Thông báo' : 'App Mobile & Push', icon: <Smartphone size={18} /> },
        {
          id: 'reviews_support',
          label: 'Đánh giá & CSKH',
          icon: <MessageSquareHeart size={18} />,
          badge: dataMode === 'demo' ? openSupportCount || undefined : undefined,
        },
      ],
    },
    {
      title: 'Cấu hình',
      items: [{ id: 'settings', label: 'Cài đặt & Phân quyền', icon: <Settings size={18} /> }],
    },
  ];

  const handleSelect = (id: NavPageId) => {
    setActivePage(id);
    setMobileMenuOpen(false);
  };

  return (
    <>
      {mobileMenuOpen && (
        <div
          className="overlay-backdrop mobile-only"
          style={{ zIndex: 35 }}
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`admin-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${
          mobileMenuOpen ? 'mobile-open' : ''
        }`}
      >
        <div className="sidebar-brand">
          <div className="brand-logo">
            <div className="brand-mark">{dataMode === 'live' ? 'N' : 'V'}</div>
            {!sidebarCollapsed && (
              <div className="brand-text-wrap">
                <span className="brand-title">{dataMode === 'live' ? 'NÉORA Admin' : 'VelaCart Admin'}</span>
                <span className="brand-sub">{dataMode === 'live' ? 'Không gian vận hành' : 'App Commerce Suite v4.8'}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="icon-btn desktop-only"
            style={{ width: 28, height: 28, borderRadius: 7 }}
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            title={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
          >
            {sidebarCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>

          <button
            type="button"
            className="icon-btn mobile-only"
            style={{ width: 30, height: 30 }}
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Đóng menu"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Điều hướng quản trị">
          {groups.map(group => ({ ...group, items: group.items.filter(item => dataMode !== 'live' || canOpenPage(access.scope, item.id)) })).filter(group => group.items.length > 0).map((grp) => (
            <div key={grp.title}>
              {!sidebarCollapsed && <div className="nav-group-label">{grp.title}</div>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {grp.items.map((item) => {
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`nav-item ${isActive ? 'active' : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => handleSelect(item.id)}
                      title={sidebarCollapsed ? item.label : undefined}
                      style={sidebarCollapsed ? { justifyContent: 'center', padding: '10px 8px' } : undefined}
                    >
                      <span style={{ display: 'inline-flex', flexShrink: 0 }}>{item.icon}</span>
                      {!sidebarCollapsed && (
                        <>
                          <span className="nav-item-label">{item.label}</span>
                          {item.badge !== undefined && (
                            <span className={`nav-badge ${item.badgeSoft ? 'soft' : ''}`}>
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: 'var(--brand-soft)',
              color: 'var(--brand-text)',
              fontWeight: 700,
              fontSize: 12.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {dataMode === 'live' ? 'N' : 'TH'}
          </div>
          {!sidebarCollapsed && (
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: 13,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {dataMode === 'live' ? 'Quản trị NÉORA' : 'Trần Quang Huy'}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{dataMode === 'live' ? sessionLabel : 'Super Admin'}</div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
