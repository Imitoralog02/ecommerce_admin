import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CircleDollarSign,
  Download,
  PackageCheck,
  ShoppingBag,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import { useAdmin } from '../context/adminStore';
import { REVENUE_SERIES_BY_RANGE } from '../data/mockData';
import { DonutBreakdownChart, RevenueOrdersChart } from '../components/ui/Charts';
import { OrderStatusBadge } from '../components/ui/Badge';
import { StatCard } from '../components/ui/StatCard';
import { exportToCSV, formatCompactVND, formatDateTime, formatVND } from '../utils/format';
import { ProductThumb } from '../utils/productArt';

export function OverviewPage() {
  const {
    dateRange,
    orders,
    products,
    customers,
    tickets,
    settings,
    setActivePage,
    openOrderInOrdersPage,
    pushToast,
  } = useAdmin();

  const [chartMetric, setChartMetric] = useState<'revenue' | 'orders'>('revenue');

  const series = REVENUE_SERIES_BY_RANGE[dateRange];
  const liveOrderRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((acc, o) => acc + o.total, 0);

  // Combine baseline series with live state adjustments
  const periodRevenue = series.reduce((acc, p) => acc + p.revenue, 0);
  const periodOrders = series.reduce((acc, p) => acc + p.orders, 0);
  const avgOrderValue = Math.round(periodRevenue / Math.max(1, periodOrders));

  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const refundOrders = orders.filter((o) => o.status === 'refund_requested');
  const lowStockProducts = products.filter((p) => p.stock <= settings.lowStockThreshold);
  const openTickets = tickets.filter((t) => t.status !== 'resolved');

  const topProducts = [...products].sort((a, b) => b.soldCount - a.soldCount).slice(0, 5);
  const recentOrders = [...orders].slice(0, 6);

  const channelSegments = [
    {
      label: 'App iOS',
      value: 58,
      color: '#4F46E5',
      subLabel: `${customers.filter((c) => c.device === 'iOS').length * 3200} thiết bị`,
    },
    {
      label: 'App Android',
      value: 31,
      color: '#10B981',
      subLabel: `${customers.filter((c) => c.device === 'Android').length * 2900} thiết bị`,
    },
    {
      label: 'Web Mobile',
      value: 11,
      color: '#F59E0B',
      subLabel: 'Trình duyệt di động',
    },
  ];

  const handleExportOverview = () => {
    exportToCSV(
      `velacart-bao-cao-${dateRange}.csv`,
      ['Mốc thời gian', 'Doanh thu (VND)', 'Kỳ trước (VND)', 'Số đơn hàng'],
      series.map((s) => [s.label, s.revenue, s.prevRevenue, s.orders])
    );
    pushToast('Đã xuất báo cáo tổng quan CSV', undefined, 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Tổng quan kinh doanh App</h1>
          <p className="page-desc">
            Theo dõi hiệu suất bán hàng real-time trên VelaCart iOS, Android & Web Mobile.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExportOverview}>
            <Download size={15} /> Xuất báo cáo CSV
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setActivePage('orders')}
          >
            <ShoppingBag size={15} /> Xử lý đơn chờ ({pendingOrders.length})
          </button>
        </div>
      </div>

      {/* Urgent Action Alert Bar */}
      {(pendingOrders.length > 0 || lowStockProducts.length > 0 || refundOrders.length > 0) && (
        <div
          className="card"
          style={{
            padding: '12px 16px',
            background: 'var(--warning-soft)',
            borderColor: 'var(--warning-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} style={{ color: 'var(--warning)', flexShrink: 0 }} />
            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
              Cần xử lý ngay: {pendingOrders.length} đơn hàng mới chờ xác nhận •{' '}
              {refundOrders.length} yêu cầu đổi trả • {lowStockProducts.length} SKU sắp hết / hết kho.
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => setActivePage('orders')}
            >
              Duyệt đơn ngay
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => setActivePage('inventory')}
            >
              Kiểm tra kho
            </button>
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div className="kpi-grid">
        <StatCard
          title="Doanh thu thuần"
          value={formatCompactVND(periodRevenue)}
          subValue={`Đơn hiện hành: ${formatVND(liveOrderRevenue)}`}
          delta="+18,4%"
          deltaPositive
          accentColor="#4F46E5"
          icon={<CircleDollarSign size={18} />}
          sparkline={series.map((s) => s.revenue)}
        />
        <StatCard
          title="Tổng đơn hàng"
          value={periodOrders.toLocaleString('vi-VN')}
          subValue={`${orders.length} đơn gần nhất trên hệ thống`}
          delta="+12,6%"
          deltaPositive
          accentColor="#059669"
          icon={<PackageCheck size={18} />}
          sparkline={series.map((s) => s.orders)}
        />
        <StatCard
          title="Giá trị đơn trung bình (AOV)"
          value={formatVND(avgOrderValue)}
          subValue="Tỉ lệ chuyển đổi App: 4,28%"
          delta="+5,1%"
          deltaPositive
          accentColor="#2563EB"
          icon={<TrendingUp size={18} />}
          sparkline={[118, 121, 124, 122, 129, 134, 138]}
        />
        <StatCard
          title="Người dùng App hoạt động"
          value="42.850"
          subValue={`${customers.length} hồ sơ VIP & thành viên`}
          delta="+9,3%"
          deltaPositive
          accentColor="#7C3AED"
          icon={<Smartphone size={18} />}
          sparkline={[32, 34, 35, 37, 39, 41, 43]}
        />
      </div>

      {/* Main Chart + Channel Donut */}
      <div className="grid-main-aside">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Biểu đồ Doanh thu & Đơn hàng</h2>
              <div className="card-subtitle">
                So sánh hiệu suất kỳ hiện tại (nét liền) và kỳ trước (nét đứt)
              </div>
            </div>
            <div
              style={{
                display: 'inline-flex',
                background: 'var(--bg-subtle)',
                padding: 3,
                borderRadius: 9,
                gap: 2,
              }}
            >
              <button
                type="button"
                className={`btn btn-xs ${chartMetric === 'revenue' ? 'btn-secondary' : 'btn-ghost'}`}
                onClick={() => setChartMetric('revenue')}
              >
                Doanh thu
              </button>
              <button
                type="button"
                className={`btn btn-xs ${chartMetric === 'orders' ? 'btn-secondary' : 'btn-ghost'}`}
                onClick={() => setChartMetric('orders')}
              >
                Số đơn hàng
              </button>
            </div>
          </div>
          <div className="card-body">
            <RevenueOrdersChart data={series} metric={chartMetric} />
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Tỉ trọng Kênh đặt hàng</h2>
              <div className="card-subtitle">89% doanh thu đến từ App Mobile</div>
            </div>
          </div>
          <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 18 }}>
            <DonutBreakdownChart
              segments={channelSegments}
              centerTitle="Kênh chính"
              centerValue="89% App"
            />
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--bg-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 12.5,
              }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>Đánh giá App Store / CH Play</span>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>★ 4.88 / 5.0</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Split: Recent Orders & Top Products + Ops Checklist */}
      <div className="grid-main-aside">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Đơn hàng gần đây</h2>
              <div className="card-subtitle">Nhấp vào một đơn để xem chi tiết & duyệt vận chuyển</div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setActivePage('orders')}
            >
              Xem tất cả <ArrowRight size={14} />
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>Kênh</th>
                  <th>Tổng tiền</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr
                    key={o.id}
                    className="clickable"
                    onClick={() => openOrderInOrdersPage(o.id)}
                  >
                    <td>
                      <div className="mono" style={{ fontWeight: 700, color: 'var(--brand-text)' }}>
                        {o.code}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {formatDateTime(o.createdAt)}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{o.customerName}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{o.province}</div>
                    </td>
                    <td>
                      <span className="badge badge-neutral" style={{ fontSize: 11.5 }}>
                        {o.channel}
                      </span>
                    </td>
                    <td className="tabular" style={{ fontWeight: 700 }}>
                      {formatVND(o.total)}
                    </td>
                    <td>
                      <OrderStatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Top sản phẩm bán chạy</h2>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => setActivePage('products')}
              >
                Kho SP
              </button>
            </div>
            <div style={{ padding: '8px 16px' }}>
              {topProducts.map((p, idx) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 0',
                    borderBottom:
                      idx === topProducts.length - 1 ? 'none' : '1px solid var(--border-color)',
                  }}
                >
                  <ProductThumb artKey={p.artKey} imageUrl={p.imageUrl} size={40} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 13,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {p.name}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      Đã bán <strong className="tabular">{p.soldCount}</strong> • Tồn{' '}
                      <strong
                        className="tabular"
                        style={{ color: p.stock <= 10 ? 'var(--danger)' : undefined }}
                      >
                        {p.stock}
                      </strong>
                    </div>
                  </div>
                  <div className="tabular" style={{ fontWeight: 700, fontSize: 13 }}>
                    {formatCompactVND(p.price * p.soldCount)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Tác vụ CSKH & Kho chờ xử lý</h2>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--bg-subtle)',
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600 }}>
                  Ticket hỗ trợ đang mở ({openTickets.length})
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() => setActivePage('reviews_support')}
                >
                  Phản hồi
                </button>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--bg-subtle)',
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600 }}>
                  SKU tồn kho thấp ({lowStockProducts.length})
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() => setActivePage('inventory')}
                >
                  Nhập kho
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
