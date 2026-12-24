import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Package,
  Search,
  ShoppingBag,
  TicketPercent,
  Users,
} from 'lucide-react';
import { useAdmin } from '../../context/adminStore';
import type { NavPageId } from '../../types/ecommerce';
import { formatVND } from '../../utils/format';

const QUICK_PAGES: { id: NavPageId; label: string; hint: string }[] = [
  { id: 'overview', label: 'Bảng điều khiển tổng quan', hint: 'KPI, doanh thu, cảnh báo' },
  { id: 'orders', label: 'Đơn hàng & Vận chuyển', hint: 'Xử lý đơn, mã vận đơn' },
  { id: 'products', label: 'Sản phẩm & Biến thể', hint: 'Quản lý catalog, giá bán' },
  { id: 'inventory', label: 'Quản lý Kho hàng', hint: 'Nhập xuất kho TP.HCM, HN, ĐN' },
  { id: 'customers', label: 'Khách hàng & Thành viên', hint: 'Hạng VIP, điểm thưởng' },
  { id: 'promotions', label: 'Voucher & Flash Sale', hint: 'Mã giảm giá, khung giờ vàng' },
  { id: 'app_storefront', label: 'Giao diện App & Push', hint: 'Banner trang chủ App & thông báo đẩy' },
  { id: 'reviews_support', label: 'Đánh giá & CSKH', hint: 'Trả lời review, ticket khiếu nại' },
  { id: 'analytics', label: 'Báo cáo & Phân tích', hint: 'Funnel chuyển đổi App, xuất CSV' },
  { id: 'settings', label: 'Cài đặt & Phân quyền', hint: 'Cổng thanh toán, ĐVVC, nhân sự' },
];

export function CommandPalette() {
  const {
    commandOpen,
    setCommandOpen,
    setActivePage,
    orders,
    products,
    customers,
    vouchers,
    openOrderInOrdersPage,
  } = useAdmin();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) {
      return {
        pages: QUICK_PAGES.slice(0, 6),
        orders: orders.slice(0, 3),
        products: products.slice(0, 3),
        customers: [],
        vouchers: [],
      };
    }
    return {
      pages: QUICK_PAGES.filter(
        (p) => p.label.toLowerCase().includes(q) || p.hint.toLowerCase().includes(q)
      ).slice(0, 4),
      orders: orders
        .filter(
          (o) =>
            o.code.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.trackingCode.toLowerCase().includes(q)
        )
        .slice(0, 4),
      products: products
        .filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
        .slice(0, 4),
      customers: customers
        .filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q))
        .slice(0, 3),
      vouchers: vouchers
        .filter((v) => v.code.toLowerCase().includes(q) || v.title.toLowerCase().includes(q))
        .slice(0, 3),
    };
  }, [q, orders, products, customers, vouchers]);

  if (!commandOpen) return null;

  const close = () => {
    setCommandOpen(false);
    setQuery('');
  };

  return (
    <div
      className="modal-backdrop"
      style={{ alignItems: 'flex-start', paddingTop: '10vh' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 620 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 16px',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <Search size={18} style={{ color: 'var(--text-faint)' }} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') close();
            }}
            placeholder="Tìm mã đơn (#VC-...), sản phẩm, SKU, khách hàng, voucher hoặc trang..."
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 14.5,
              color: 'var(--text-primary)',
            }}
          />
          <button type="button" className="btn btn-ghost btn-xs" onClick={close}>
            ESC
          </button>
        </div>

        <div style={{ maxHeight: '60vh', overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {results.orders.length > 0 && (
            <div>
              <div className="nav-group-label">Đơn hàng</div>
              {results.orders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className="nav-item"
                  onClick={() => {
                    openOrderInOrdersPage(o.id);
                    close();
                  }}
                >
                  <ShoppingBag size={16} />
                  <span className="mono" style={{ fontWeight: 600 }}>{o.code}</span>
                  <span style={{ color: 'var(--text-muted)', flex: 1 }}>— {o.customerName}</span>
                  <span className="tabular" style={{ fontWeight: 600 }}>{formatVND(o.total)}</span>
                </button>
              ))}
            </div>
          )}

          {results.products.length > 0 && (
            <div>
              <div className="nav-group-label">Sản phẩm</div>
              {results.products.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="nav-item"
                  onClick={() => {
                    setActivePage('products');
                    close();
                  }}
                >
                  <Package size={16} />
                  <span style={{ flex: 1 }}>{p.name}</span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {p.sku}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.customers.length > 0 && (
            <div>
              <div className="nav-group-label">Khách hàng</div>
              {results.customers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="nav-item"
                  onClick={() => {
                    setActivePage('customers');
                    close();
                  }}
                >
                  <Users size={16} />
                  <span style={{ flex: 1 }}>{c.name}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.phone}</span>
                </button>
              ))}
            </div>
          )}

          {results.vouchers.length > 0 && (
            <div>
              <div className="nav-group-label">Voucher</div>
              {results.vouchers.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="nav-item"
                  onClick={() => {
                    setActivePage('promotions');
                    close();
                  }}
                >
                  <TicketPercent size={16} />
                  <span className="mono" style={{ fontWeight: 700 }}>{v.code}</span>
                  <span style={{ flex: 1, color: 'var(--text-muted)' }}>{v.title}</span>
                </button>
              ))}
            </div>
          )}

          {results.pages.length > 0 && (
            <div>
              <div className="nav-group-label">Đi tới trang</div>
              {results.pages.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="nav-item"
                  onClick={() => {
                    setActivePage(p.id);
                    close();
                  }}
                >
                  <ArrowRight size={15} />
                  <span style={{ fontWeight: 600 }}>{p.label}</span>
                  <span style={{ flex: 1, color: 'var(--text-muted)', fontSize: 12.5 }}>{p.hint}</span>
                </button>
              ))}
            </div>
          )}

          {results.pages.length === 0 &&
            results.orders.length === 0 &&
            results.products.length === 0 &&
            results.customers.length === 0 &&
            results.vouchers.length === 0 && (
              <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
                Không tìm thấy kết quả phù hợp cho "{query}"
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
