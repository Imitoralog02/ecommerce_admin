import { ReportScopeSelect } from './ReportScopeSelect';
import type { ReportDataScope } from './ReportScopeSelect';
import { useCallback, useContext, useState } from 'react';
import { ArrowRight, BarChart3, RefreshCw, ShoppingBag, Users, Wallet } from 'lucide-react';
import { AdminContext } from '../../context/adminStore';
import { getCatalogMetrics, getWorkspaceReport } from '../../api/adminWorkspace';
import { listManagedProducts } from '../../api/adminManagement';
import { listAdminReturns } from '../../api/adminReturns';
import { useAdminResource } from '../../hooks/useAdminResource';
import { useLiveNavigation } from '../../hooks/useLiveNavigation';
import { StatCard } from '../ui/StatCard';
import { Badge } from '../ui/Badge';
import { DonutBreakdownChart, RevenueOrdersChart } from '../ui/Charts';
import { ExportButton, SectionCard } from './LiveTools';
import { EmptyResults, RecordId } from './WorkspaceUi';
import { ResourceError } from './AdminPage';
import { FinancialReport } from './FinancialReport';
import { ProductImage } from './ProductImage';
import { formatCompactVND, formatDateTime, formatVND } from '../../utils/format';
import { percentChange, reportDates } from '../../utils/reportDates';
import type { DateRangePreset } from '../../types/ecommerce';

const statusLabels: Record<string, string> = { PENDING: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận', PROCESSING: 'Đang đóng gói', SHIPPED: 'Đang giao', DELIVERED: 'Đã giao', CANCELLED: 'Đã hủy' };
const colors = ['#4f46e5','#10b981','#f59e0b','#8b5cf6','#3b82f6','#ec4899'];

function Dashboard({ token, preset, section }: { token: string; preset: DateRangePreset; section: 'overview' | 'analytics' }) {
  const [range, setRange] = useState(() => reportDates(preset));
  const [dataScope,setDataScope]=useState<ReportDataScope>('BUSINESS');
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue');
  const navigation = useLiveNavigation();
  const load = useCallback(async (signal: AbortSignal) => {
    if (!range.from || !range.to || range.to < range.from) throw new Error('Chọn ngày bắt đầu và kết thúc hợp lệ.');
    const [report, catalog, products, returns] = await Promise.all([getWorkspaceReport(token, range.from, range.to, signal, dataScope), getCatalogMetrics(token, signal), listManagedProducts(token, signal), listAdminReturns(token, 0, signal, dataScope)]);
    return { report, catalog, products, returns, fetchedAt: new Date().toISOString() };
  }, [token, range, dataScope]);
  const { result, reload } = useAdminResource(load);
  return <>
    <ReportScopeSelect value={dataScope} onChange={setDataScope}/>
    <div className="admin-toolbar"><div className="admin-inline"><label className="form-field">Từ ngày (UTC)<input className="input" type="date" value={range.from} onChange={event => setRange(value => ({ ...value, from: event.target.value }))} /></label><label className="form-field">Đến ngày (UTC)<input className="input" type="date" min={range.from} value={range.to} onChange={event => setRange(value => ({ ...value, to: event.target.value }))} /></label></div><div className="admin-inline"><button className="btn btn-secondary" onClick={reload}><RefreshCw size={15} aria-hidden="true" />Làm mới báo cáo</button>{result.state === 'ready' && <ExportButton filename="bao-cao-neora.csv" headers={['Ngày (UTC)','Số đơn','Giá trị đơn','COD đã thu']} load={async () => result.data.report.daily.map(day => [day.day,day.orders,day.ordered_value,day.collected])} />}</div></div>
    {result.state === 'loading' ? <p role="status">Đang tổng hợp báo cáo…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : (() => {
      const { report, catalog, products, returns } = result.data;
      const current = report.current, previous = report.previous;
      const productMap = new Map(products.map(product => [product.id, product]));
      const stocks = new Map(catalog.products.map(product => [product.product_id, product]));
      const low = products.filter(product => product.active && (stocks.get(product.id)?.available ?? 0) <= catalog.lowStockThreshold);
      const series = report.daily.map((day, index) => ({ label: day.day.slice(5), revenue: day.collected, orders: day.orders, prevRevenue: report.previousDaily[index]?.collected ?? 0, prevOrders: report.previousDaily[index]?.orders ?? 0 }));
      const categories = new Map<string, { units: number; value: number }>();
      report.products.forEach(row => { const category = productMap.get(row.product_id)?.category ?? 'Sản phẩm không còn trong danh mục'; const previous = categories.get(category) ?? { units: 0, value: 0 }; categories.set(category, { units: previous.units + row.units, value: previous.value + row.item_value }); });
      const maxValue = Math.max(1, ...[...categories.values()].map(value => value.value));
      return <>
        <div className="kpi-grid">
          <StatCard title="COD đã thu" value={formatCompactVND(current.collected)} subValue={`${current.cod_receipts} biên nhận đã xác minh`} delta={percentChange(current.collected,previous.collected)} deltaPositive={current.collected >= previous.collected} icon={<Wallet size={18} />} sparkline={report.daily.map(day => day.collected)} />
          <StatCard title="Tổng đơn hàng" value={current.orders.toLocaleString('vi-VN')} subValue="Theo ngày tạo đơn trong kỳ" delta={percentChange(current.orders,previous.orders)} deltaPositive={current.orders >= previous.orders} icon={<ShoppingBag size={18} />} accentColor="#10b981" sparkline={report.daily.map(day => day.orders)} />
          <StatCard title="Giá trị đơn trung bình" value={formatCompactVND(current.orders ? current.ordered_value / current.orders : 0)} subValue="Giá trị đặt hàng, chưa trừ hoàn tiền" icon={<BarChart3 size={18} />} accentColor="#f59e0b" sparkline={report.daily.map(day => day.orders ? day.ordered_value/day.orders : 0)} />
          <StatCard title="Khách hàng có đơn" value={current.customers.toLocaleString('vi-VN')} subValue={`${current.delivered} đơn trong kỳ đã giao`} delta={percentChange(current.customers,previous.customers)} deltaPositive={current.customers >= previous.customers} icon={<Users size={18} />} accentColor="#8b5cf6" sparkline={[]} />
        </div>
        <div className="live-two-column"><SectionCard title="Biểu đồ COD đã thu & Đơn hàng" description="So sánh kỳ trước cùng số ngày; tiền thu theo ngày biên nhận, đơn theo ngày tạo (UTC)." actions={<div className="tabs-bar"><button className={`tab-pill ${metric === 'revenue' ? 'active' : ''}`} onClick={() => setMetric('revenue')}>COD đã thu</button><button className={`tab-pill ${metric === 'orders' ? 'active' : ''}`} onClick={() => setMetric('orders')}>Đơn hàng</button></div>}><div className="card-body"><RevenueOrdersChart data={series} metric={metric} revenueLabel="COD đã thu" /></div></SectionCard><SectionCard title="Tỉ trọng nguồn đặt hàng" description="Nguồn đơn được lưu khi tạo đơn."><div className="card-body"><DonutBreakdownChart segments={report.channels.map((row,index) => ({ label: row.channel === 'ADMIN' ? 'Quản trị tạo thủ công' : 'Khách tự đặt hàng', value: row.count, color: colors[index % colors.length] }))} centerTitle="Đơn hàng" centerValue={String(current.orders)} /></div></SectionCard></div>
        {section === 'overview' && <div className="live-two-column"><SectionCard title="Đơn hàng gần đây" actions={navigation && <button className="btn btn-ghost" onClick={() => navigation.setActivePage('orders')}>Xem tất cả<ArrowRight size={15} aria-hidden="true" /></button>}><div className="table-wrap"><table className="data-table"><thead><tr><th>Mã đơn / Người nhận</th><th className="numeric">Tổng tiền</th><th>Trạng thái</th><th /></tr></thead><tbody>{report.recentOrders.map(({ order }) => <tr key={order.id}><td><RecordId value={order.id} /><strong>{order.recipientName}</strong><div className="workspace-secondary">{formatDateTime(order.createdAt)}</div></td><td className="numeric">{formatVND(order.total)}</td><td><Badge tone={order.status === 'DELIVERED' ? 'success' : order.status === 'CANCELLED' ? 'neutral' : 'info'}>{statusLabels[order.status] ?? order.status}</Badge></td><td>{navigation && <button className="btn btn-ghost" onClick={() => { navigation.setSelectedOrderId(order.id); navigation.setActivePage('orders'); }}>Xem đơn</button>}</td></tr>)}</tbody></table>{!report.recentOrders.length && <EmptyResults title="Chưa có đơn trong khoảng ngày này" description="Chọn khoảng thời gian khác để xem lịch sử." />}</div></SectionCard><SectionCard title="Tác vụ chờ xử lý" description="Đổi trả và cảnh báo kho hiện tại, không giới hạn theo ngày báo cáo."><div className="card-body admin-list"><div className="return-callout"><strong>{report.statuses.filter(row => ['PENDING','CONFIRMED','PROCESSING'].includes(row.status)).reduce((sum,row) => sum+row.count,0)} đơn cần xử lý trong kỳ</strong>{navigation && <button className="btn btn-ghost" onClick={() => navigation.setActivePage('orders')}>Mở đơn hàng</button>}</div><div className="return-callout"><strong>{low.length} sản phẩm chạm ngưỡng tồn ≤ {catalog.lowStockThreshold}</strong><p className="workspace-secondary">{low.slice(0,3).map(product => product.title).join(' · ') || 'Chưa có sản phẩm cần bổ sung.'}</p></div><div className="return-callout"><strong>{returns.totalElements} yêu cầu đổi trả</strong>{navigation && <button className="btn btn-ghost" onClick={() => navigation.setActivePage('returns')}>Xem hồ sơ đổi trả</button>}</div></div></SectionCard></div>}
        <SectionCard title="Top sản phẩm bán chạy" description="Số lượng và tiền hàng từ các đơn tạo trong kỳ đã giao; không phải số tiền thu ròng."><div className="table-wrap"><table className="data-table"><thead><tr><th>Sản phẩm</th><th className="numeric">Đã giao</th><th className="numeric">Tiền hàng</th><th className="numeric">Khả dụng hiện tại</th></tr></thead><tbody>{report.products.slice(0,10).map(row => <tr key={row.product_id}><td><div className="workspace-identity"><ProductImage path={productMap.get(row.product_id)?.imagePath} title={row.title} /><div><strong>{row.title}</strong><div className="workspace-secondary">{productMap.get(row.product_id)?.pieceNumber ?? row.product_id}</div></div></div></td><td className="numeric">{row.units}</td><td className="numeric">{formatVND(row.item_value)}</td><td className="numeric">{stocks.get(row.product_id)?.available ?? '—'}</td></tr>)}</tbody></table>{!report.products.length && <EmptyResults title="Chưa có sản phẩm bán trong kỳ" description="Bảng sẽ cập nhật khi các đơn trong kỳ được giao." />}</div></SectionCard>
        {section === 'analytics' && <><div className="grid-2"><SectionCard title="Cơ cấu phương thức thanh toán" description="Theo các đơn tạo trong kỳ."><div className="card-body"><DonutBreakdownChart segments={report.payments.map((row,index) => ({ label: ['COD','CASH_ON_DELIVERY'].includes(row.payment_type) ? 'COD (Thu hộ)' : row.payment_type, value: row.count, color: colors[index % colors.length] }))} centerTitle="Phương thức" centerValue={String(report.payments.length)} /></div></SectionCard><SectionCard title="Tiền hàng theo ngành hàng" description="Chỉ các đơn tạo trong kỳ đã giao."><div className="card-body admin-list">{[...categories].sort((a,b) => b[1].value-a[1].value).map(([name,value],index) => <div key={name}><div className="live-kpi-meta"><strong>{name}</strong><span>{formatCompactVND(value.value)} · {value.units} sp</span></div><div className="live-progress-track"><span style={{ width: `${value.value/maxValue*100}%`, background: colors[index % colors.length] }} /></div></div>)}{!categories.size && <p>Chưa có số liệu ngành hàng trong kỳ.</p>}</div></SectionCard></div><SectionCard title="Khu vực nhận hàng" description="Nhóm theo phần cuối địa chỉ người nhận đã nhập; chưa phải mã tỉnh chuẩn hóa."><div className="table-wrap"><table className="data-table"><thead><tr><th>Khu vực</th><th className="numeric">Số đơn</th><th className="numeric">Giá trị đơn</th><th className="numeric">Tỉ trọng</th></tr></thead><tbody>{report.areas.map(row => <tr key={row.area}><td>{row.area}</td><td className="numeric">{row.orders}</td><td className="numeric">{formatVND(row.ordered_value)}</td><td className="numeric">{current.orders ? (row.orders/current.orders*100).toFixed(1) : '0'}%</td></tr>)}</tbody></table></div></SectionCard></>}
        <div className="workspace-secondary">Cập nhật {formatDateTime(result.data.fetchedAt)} · {products.filter(product => product.active).length} sản phẩm đang mở bán. Tiền hoàn và chứng từ đối soát ở phần dưới.</div>
        <FinancialReport token={token} dataScope={dataScope} />
      </>;
    })()}
  </>;
}

export function BusinessDashboard({ token, section }: { token: string; section: 'overview' | 'analytics' }) {
  const context = useContext(AdminContext);
  const preset = context?.dateRange ?? '30d';
  return <Dashboard key={preset} token={token} section={section} preset={preset} />;
}
