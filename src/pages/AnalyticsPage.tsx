import { Download, Filter, MapPin, TrendingUp } from 'lucide-react';
import { useAdmin } from '../context/adminStore';
import { DonutBreakdownChart } from '../components/ui/Charts';
import { exportToCSV, formatCompactVND, formatVND } from '../utils/format';

const FUNNEL_STEPS = [
  { label: 'Mở App VelaCart (Sessions)', count: 148200, pct: 100, color: '#4F46E5' },
  { label: 'Xem chi tiết sản phẩm', count: 89400, pct: 60.3, color: '#6366F1' },
  { label: 'Thêm vào giỏ hàng', count: 24150, pct: 16.3, color: '#3B82F6' },
  { label: 'Vào trang Thanh toán', count: 9840, pct: 6.6, color: '#10B981' },
  { label: 'Đặt hàng thành công', count: 6340, pct: 4.28, color: '#059669' },
];

const PROVINCES = [
  { name: 'TP. Hồ Chí Minh', orders: 2840, revenue: 5420000000, share: 44 },
  { name: 'Hà Nội', orders: 1920, revenue: 3680000000, share: 30 },
  { name: 'Đà Nẵng', orders: 640, revenue: 1120000000, share: 10 },
  { name: 'Bình Dương', orders: 490, revenue: 810000000, share: 7 },
  { name: 'Cần Thơ & Tỉnh khác', orders: 450, revenue: 740000000, share: 9 },
];

export function AnalyticsPage() {
  const { products, categories, orders, pushToast } = useAdmin();

  const categoryBreakdown = categories
    .map((c) => {
      const catProducts = products.filter((p) => p.categoryId === c.id);
      const rev = catProducts.reduce((acc, p) => acc + p.price * p.soldCount, 0);
      return { id: c.id, name: c.name, color: c.color, revenue: rev, count: catProducts.length };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const maxCatRev = Math.max(...categoryBreakdown.map((c) => c.revenue), 1);

  const paymentMix = [
    { label: 'VNPay QR', value: 36, color: '#2563EB', subLabel: 'Tỉ lệ thành công 98,5%' },
    { label: 'Ví MoMo', value: 28, color: '#DB2777', subLabel: 'Thanh toán 1 chạm trên App' },
    { label: 'COD (Thu hộ)', value: 21, color: '#D97706', subLabel: 'Tỉ lệ hoàn trả 3,1%' },
    { label: 'VietQR / ZaloPay', value: 15, color: '#059669', subLabel: 'Đối soát tức thì' },
  ];

  const handleExportFullAnalytics = () => {
    exportToCSV(
      'phan-tich-nganh-hang-velacart.csv',
      ['Danh mục', 'Số SKU', 'Doanh thu ước tính (VND)'],
      categoryBreakdown.map((c) => [c.name, c.count, c.revenue])
    );
    pushToast('Đã xuất báo cáo phân tích CSV', undefined, 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Báo cáo & Phân tích Chuyên sâu</h1>
          <p className="page-desc">
            Phễu chuyển đổi hành vi trên App, doanh thu theo ngành hàng, phương thức thanh toán và phân bổ địa lý.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleExportFullAnalytics}>
          <Download size={15} /> Xuất báo cáo Ngành hàng
        </button>
      </div>

      {/* Funnel + Payment Mix */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Phễu chuyển đổi trên Mobile App</h2>
              <div className="card-subtitle">Tỉ lệ chuyển đổi tổng (CVR): 4,28% (+0,6% tháng này)</div>
            </div>
            <Filter size={17} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {FUNNEL_STEPS.map((step) => (
              <div key={step.label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ fontWeight: 600 }}>{step.label}</span>
                  <span className="tabular" style={{ fontWeight: 700 }}>
                    {step.count.toLocaleString('vi-VN')}{' '}
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({step.pct}%)</span>
                  </span>
                </div>
                <div style={{ height: 10, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.max(4, step.pct)}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: step.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Cơ cấu Phương thức Thanh toán</h2>
              <div className="card-subtitle">Thanh toán không tiền mặt chiếm 79% tổng đơn</div>
            </div>
          </div>
          <div className="card-body" style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <DonutBreakdownChart
              segments={paymentMix}
              centerTitle="Online Pay"
              centerValue="79%"
            />
          </div>
        </div>
      </div>

      {/* Category Revenue + Top Provinces */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Doanh thu lũy kế theo Ngành hàng</h2>
              <div className="card-subtitle">Tổng hợp từ {products.length} SKU đang kinh doanh</div>
            </div>
            <TrendingUp size={17} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {categoryBreakdown.map((c) => {
              const barPct = Math.round((c.revenue / maxCatRev) * 100);
              return (
                <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ fontWeight: 600 }}>
                      {c.name}{' '}
                      <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({c.count} SKU)</span>
                    </span>
                    <span className="tabular" style={{ fontWeight: 700 }}>
                      {formatCompactVND(c.revenue)}
                    </span>
                  </div>
                  <div style={{ height: 8, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${barPct}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: c.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Khu vực đặt hàng hàng đầu</h2>
              <div className="card-subtitle">Phân bổ đơn hàng theo tỉnh / thành phố ({orders.length} đơn mẫu gần nhất)</div>
            </div>
            <MapPin size={17} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tỉnh / Thành phố</th>
                  <th>Số đơn</th>
                  <th>Doanh thu</th>
                  <th>Tỉ trọng</th>
                </tr>
              </thead>
              <tbody>
                {PROVINCES.map((p) => (
                  <tr key={p.name}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td className="tabular">{p.orders.toLocaleString('vi-VN')}</td>
                    <td className="tabular" style={{ fontWeight: 700 }}>
                      {formatVND(p.revenue)}
                    </td>
                    <td style={{ minWidth: 110 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1, height: 6, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                          <div style={{ width: `${p.share}%`, height: '100%', background: 'var(--brand)' }} />
                        </div>
                        <span className="tabular" style={{ fontSize: 12, fontWeight: 700 }}>{p.share}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
