import { ReportScopeSelect } from '../components/admin/ReportScopeSelect';
import { ManualOrderForm } from '../components/admin/ManualOrderForm';
import { useAdminAccess } from '../auth/AdminAccessContext';
import { OrderNote } from '../components/admin/OrderNote';
import { useCallback, useState } from 'react';
import { advanceOrder, getAdminOrder, getCodReceipt, getOrderEvents, searchAdminOrders } from '../api/adminOrders';
import type { AdminOrder, BackendOrder, FulfillmentUpdate, OrderSearch } from '../api/adminOrders';
import { AdminPage, ResourceError } from '../components/admin/AdminPage';
import { Modal } from '../components/ui/Modal';
import { Drawer } from '../components/ui/Drawer';
import { useAdminMutation } from '../hooks/useAdminMutation';
import { useAdminResource } from '../hooks/useAdminResource';
import { integer } from '../utils/adminForms';
import { formatDateTime, formatVND } from '../utils/format';
import { Badge } from '../components/ui/Badge';
import type { BadgeTone } from '../components/ui/Badge';
import { EmptyResults, Pagination, RecordId, SearchField, WorkspaceMetrics } from '../components/admin/WorkspaceUi';
import { FileText, Package, Plus, RefreshCw } from 'lucide-react';
import { BulkFulfillment } from '../components/admin/BulkFulfillment';
import { OrderPrint } from '../components/admin/OrderPrint';
import { ExportButton, LiveTabs, SelectionBar } from '../components/admin/LiveTools';
import { collectExport } from '../utils/pagedExport';
import { catalogImageUrl } from '../api/adminPlatform';
import { useLiveNavigation } from '../hooks/useLiveNavigation';

const NEXT: Partial<Record<BackendOrder['status'], FulfillmentUpdate['status']>> = { CONFIRMED: 'PROCESSING', PROCESSING: 'SHIPPED', SHIPPED: 'DELIVERED' };
const LABELS: Record<BackendOrder['status'], string> = { PENDING: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận', PROCESSING: 'Chờ lấy hàng', SHIPPED: 'Đang giao', DELIVERED: 'Đã giao', CANCELLED: 'Đã hủy', ABANDONED: 'Đã bỏ' };
const TONES: Record<BackendOrder['status'], BadgeTone> = { PENDING: 'warning', CONFIRMED: 'info', PROCESSING: 'info', SHIPPED: 'purple', DELIVERED: 'success', CANCELLED: 'neutral', ABANDONED: 'neutral' };
function OrderActivity({ token, id }: { token: string; id: string }) {
  const eventsLoad = useCallback((signal: AbortSignal) => getOrderEvents(token, id, signal), [token, id]);
  const receiptLoad = useCallback((signal: AbortSignal) => getCodReceipt(token, id, signal), [token, id]);
  const events = useAdminResource(eventsLoad), receipt = useAdminResource(receiptLoad);
  return <><section><h3>Nhật ký trạng thái</h3>{events.result.state === 'loading' ? <p role="status">Đang tải nhật ký…</p> : events.result.state === 'error' ? <ResourceError error={events.result.error} reload={events.reload} /> : <ol className="return-timeline">{[...events.result.data].sort((a, b) => a.sequence - b.sequence).map(e => <li key={e.eventId}><strong>{e.fromStatus ?? 'Bắt đầu'} → {e.toStatus ?? e.eventType}</strong><time>{formatDateTime(e.occurredAt)}</time><p>{e.actorType} · {e.reasonCode}</p></li>)}</ol>}</section>
    <section><h3>Biên nhận COD</h3>{receipt.result.state === 'loading' ? <p role="status">Đang tải biên nhận…</p> : receipt.result.state === 'error' ? <ResourceError error={receipt.result.error} reload={receipt.reload} /> : <div className="return-callout"><p>Trạng thái: <strong>{receipt.result.data.status}</strong>{receipt.result.data.legacyUnverified ? ' · Dữ liệu cũ chưa xác minh' : ''}</p><p>Phải thu: {formatVND(receipt.result.data.amountDue)} · Đã thu: {formatVND(receipt.result.data.amountCollected)}</p><p>Tham chiếu: {receipt.result.data.collectionReference ?? 'Chưa có'}</p><p>Người xác nhận: {receipt.result.data.collectedBy ?? 'Chưa có'} · {receipt.result.data.collectedAt ? formatDateTime(receipt.result.data.collectedAt) : 'Chưa thu'}</p></div>}</section>
  </>;
}
function FulfillmentForm({ token, order, done, lock }: { token: string; order: BackendOrder; done: () => void; lock: (busy: boolean) => void }) {
  const next = order.inventoryState === 'RESERVED' ? NEXT[order.status] : undefined; const [review, setReview] = useState<FulfillmentUpdate | null>(null); const action = useAdminMutation();
  if (!next) return null;
  function prepare(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const f = new FormData(event.currentTarget); const text = (key: string) => String(f.get(key) ?? '').trim();
    try {
      const input: FulfillmentUpdate = { status: next!, trackingNumber: text('tracking') || null, estimatedDelivery: text('eta') || null };
      if (next === 'SHIPPED' && !input.trackingNumber) throw new Error('Cần mã vận đơn trước khi giao hàng.');
      if (next === 'DELIVERED') { const amount = integer(text('amount'), 'Tiền COD'); if (amount !== order.total || !text('reference') || !f.has('collected')) throw new Error('Phải xác nhận đã thu đúng tổng tiền COD và có mã biên nhận.'); input.codCollection = { amount, reference: text('reference') }; }
      action.setError(''); setReview(input); lock(true);
    } catch (failure) { action.setError(failure instanceof Error ? failure.message : 'Thông tin chưa hợp lệ.'); }
  }
  return <section><h3>Cập nhật giao hàng</h3>{action.error && <p role="alert" className="return-error">{action.error}</p>}<form className="admin-form" onSubmit={prepare}><fieldset disabled={action.busy || review !== null}><p>Bước tiếp: <strong>{next && LABELS[next]}</strong></p>
    {next === 'SHIPPED' && <><label className="form-field">Mã vận đơn<input className="input" name="tracking" maxLength={100} required defaultValue={order.trackingNumber ?? ''} /></label><label className="form-field">Ngày dự kiến giao<input className="input" name="eta" type="date" /></label></>}
    {next === 'DELIVERED' && <><p>Ghi nhận giao hàng thành công và khoản COD đã thu. Không thực hiện thu tiền qua cổng thanh toán.</p><label className="form-field">Số tiền COD đã thu<input className="input" name="amount" inputMode="numeric" required /></label><p>Tổng phải thu: {formatVND(order.total)}</p><label className="form-field">Mã biên nhận COD<input className="input" name="reference" maxLength={100} required /></label><label><input type="checkbox" name="collected" required /> Đã thu và đối soát đủ tiền COD</label></>}
    <button className="btn btn-primary">Xem lại giao hàng</button></fieldset></form>
    <Modal open={review !== null} onClose={() => { setReview(null); lock(false); }} closeDisabled={action.busy} title="Xác nhận giao hàng" footer={<button className="btn btn-primary" disabled={action.busy} onClick={() => { if (review) void action.run(signal => advanceOrder(token, order.id, review, signal), () => { setReview(null); lock(false); done(); }); }}>{action.busy ? 'Đang lưu…' : 'Xác nhận trạng thái giao hàng'}</button>}><p>Đơn {order.id} → {review && LABELS[review.status]}</p>{review?.codCollection && <p>Đã thu {formatVND(review.codCollection.amount)} · {review.codCollection.reference}</p>}{review?.trackingNumber && <p>Vận đơn: {review.trackingNumber}</p>}{action.error && <p role="alert" className="return-error">{action.error}</p>}</Modal>
  </section>;
}
function OrderDetail({ token, id, close, changed }: { token: string; id: string; close: () => void; changed: () => void }) {
  const access = useAdminAccess();
  const load = useCallback((signal: AbortSignal) => getAdminOrder(token, id, signal), [token, id]); const { result, reload } = useAdminResource(load); const [revision, setRevision] = useState(0), [locked, setLocked] = useState(false);
  return <Drawer open onClose={close} closeDisabled={locked} title="Chi tiết đơn hàng" subtitle={id} wide><button className="btn btn-secondary" disabled={locked} onClick={reload}>Làm mới đơn</button>{result.state === 'loading' ? <p role="status">Đang tải đơn…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <><div className="workspace-detail-summary"><Badge tone={TONES[result.data.order.status]} dot>{LABELS[result.data.order.status]}</Badge><strong>{formatVND(result.data.order.total)}</strong><span>{formatDateTime(result.data.order.createdAt)}</span></div><section className="workspace-detail-section"><h3>Thông tin giao hàng</h3><dl className="return-metadata"><div><dt>Người nhận</dt><dd>{result.data.order.recipientName}</dd></div><div><dt>Số điện thoại</dt><dd>{result.data.order.phone}</dd></div><div><dt>Địa chỉ nhận hàng</dt><dd>{result.data.order.addressLine}</dd></div><div><dt>Vận đơn</dt><dd>{result.data.order.trackingNumber ?? 'Chưa có vận đơn'}</dd></div></dl></section><section className="workspace-detail-section"><h3>Sản phẩm trong đơn</h3><div className="table-wrap"><table className="data-table"><thead><tr><th>Sản phẩm / Biến thể</th><th className="numeric">SL</th><th className="numeric">Đơn giá</th><th className="numeric">Thành tiền</th></tr></thead><tbody>{result.data.order.items.map((item, index) => <tr key={index}><td><strong>{item.title}</strong><div className="workspace-secondary">{item.selectedSize} / {item.selectedColor}</div></td><td className="numeric">{item.quantity}</td><td className="numeric">{formatVND(item.unitPrice)}</td><td className="numeric">{formatVND(item.unitPrice * item.quantity)}</td></tr>)}</tbody></table></div><div className="workspace-total"><span>Tổng thanh toán</span><strong>{formatVND(result.data.order.total)}</strong></div></section>{access.can('ordersWrite') && <OrderNote token={token} id={id} />}<OrderActivity key={revision} token={token} id={id} />{access.can('ordersWrite') && <FulfillmentForm key={result.data.order.status} token={token} order={result.data.order} lock={setLocked} done={() => { reload(); setRevision(v => v + 1); changed(); }} />}</>}</Drawer>;
}
function OrderList({ token, revision, select }: { token: string; revision: number; select: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<OrderSearch>({ page: 0, keyword: '', status: '', dataScope:'BUSINESS' });
  const access = useAdminAccess();
  const [selectedIds, setSelectedIds] = useState<string[]>([]), [batch, setBatch] = useState<AdminOrder[]>([]), [printOrder, setPrintOrder] = useState<BackendOrder | null>(null);
  const load = useCallback((signal: AbortSignal) => {
    void revision;
    return searchAdminOrders(token, search, signal);
  }, [token, search, revision]);
  const { result, reload } = useAdminResource(load);
  const reset = () => { setQuery(''); setSelectedIds([]); setSearch({ page: 0, keyword: '', status: '' }); };
  const rows = result.state === 'ready' ? result.data.content : [];
  const allSelected = rows.length > 0 && rows.every(row => selectedIds.includes(row.order.id));
  return <>
    <ReportScopeSelect value={search.dataScope??'BUSINESS'} onChange={dataScope=>{setSelectedIds([]);setSearch(previous=>({...previous,dataScope,page:0}));}}/>
    <div className="admin-toolbar"><ExportButton filename="don-hang-neora.csv" headers={['Mã đơn', 'Ngày tạo', 'Người nhận', 'SĐT', 'Địa chỉ', 'Thanh toán', 'Tổng tiền', 'Trạng thái', 'Vận đơn']} load={async signal => (await collectExport((page, request) => searchAdminOrders(token, { ...search, page, size: 100 }, request), row => row.order.id, signal)).map(({ order }) => [order.id, formatDateTime(order.createdAt), order.recipientName, order.phone, order.addressLine, order.paymentType, order.total, LABELS[order.status], order.trackingNumber ?? ''])} /><span className="workspace-secondary">Xuất toàn bộ kết quả theo bộ lọc hiện tại</span></div>
    {result.state === 'ready' && <WorkspaceMetrics items={[
      { label: 'Kết quả đơn hàng', value: result.data.totalElements, hint: 'Toàn bộ dữ liệu khớp bộ lọc' },
      { label: 'Cần xử lý', value: result.data.summary.needsAction, hint: 'Trong toàn bộ kết quả', tone: 'warning' },
      { label: 'Đang giao hàng', value: result.data.summary.shipped, hint: 'Trong toàn bộ kết quả', tone: 'purple' },
      { label: 'Đã giao hàng', value: result.data.summary.delivered, hint: 'Trong toàn bộ kết quả', tone: 'success' },
    ]} />}
    <LiveTabs label="Trạng thái xử lý đơn hàng" value={search.status} onChange={status => { setSelectedIds([]); setSearch(previous => ({ ...previous, status, page: 0 })); }} options={[{ value: '', label: 'Tất cả', count: result.state === 'ready' && result.data.summary.statusCounts ? Object.values(result.data.summary.statusCounts).reduce((sum, count) => sum + (count ?? 0), 0) : undefined }, ...Object.entries(LABELS).filter(([value]) => value !== 'ABANDONED').map(([value, label]) => ({ value: value as OrderSearch['status'], label, count: result.state === 'ready' ? result.data.summary.statusCounts?.[value as BackendOrder['status']] : undefined }))]} />
    <section className="card workspace-section">
      <div className="workspace-section-heading"><div><h2>Danh sách đơn hàng</h2><p>Tra cứu trên toàn bộ đơn hàng theo người nhận, SĐT, mã đơn hoặc vận đơn.</p></div>{result.state === 'ready' && <Badge>{result.data.totalElements} đơn hàng</Badge>}</div>
      <form className="workspace-filters" onSubmit={event => { event.preventDefault(); setSelectedIds([]); setSearch(previous => ({ ...previous, page: 0, keyword: query.trim() })); }}>
        <SearchField label="Tìm đơn hàng" placeholder="Mã đơn, người nhận, SĐT, vận đơn…" value={query} onChange={setQuery} />
        <select className="select" aria-label="Lọc trạng thái đơn" value={search.status} onChange={event => { setSelectedIds([]); setSearch(previous => ({ ...previous, page: 0, keyword: query.trim(), status: event.target.value as OrderSearch['status'] })); }}><option value="">Tất cả trạng thái</option>{Object.entries(LABELS).filter(([value]) => value !== 'ABANDONED').map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        <label className="form-field">Từ ngày (UTC)<input className="input" type="date" aria-label="Đơn từ ngày" value={search.from ?? ''} onChange={event => { setSelectedIds([]); setSearch(previous => ({ ...previous, page: 0, from: event.target.value })); }} /></label><label className="form-field">Đến ngày (UTC)<input className="input" type="date" aria-label="Đơn đến ngày" min={search.from} value={search.to ?? ''} onChange={event => { setSelectedIds([]); setSearch(previous => ({ ...previous, page: 0, to: event.target.value })); }} /></label>
        <button className="btn btn-primary">Tìm đơn hàng</button>
        {(query || search.keyword || search.status || search.from || search.to) && <button type="button" className="btn btn-ghost" onClick={reset}>Xóa bộ lọc</button>}
      </form>
      <div className="workspace-scope">Tìm kiếm và bộ lọc áp dụng trên toàn bộ dữ liệu.{search.keyword && <> Từ khóa: <strong>{search.keyword}</strong>.</>} Có mã đơn đầy đủ? <button type="button" className="workspace-text-button" disabled={!query.trim()} onClick={() => select(query.trim())}>Mở trực tiếp mã đã nhập</button></div>
      {result.state === 'loading' ? <p className="admin-card" role="status">Đang tìm đơn hàng…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <>
        <SelectionBar count={selectedIds.length} clear={() => setSelectedIds([])}>{access.can('ordersWrite') && <button className="btn btn-secondary btn-sm" onClick={() => setBatch(rows.filter(row => selectedIds.includes(row.order.id)))}>Xử lý các đơn đã chọn</button>}</SelectionBar>
        <div className="table-wrap workspace-table-scroll" tabIndex={0} aria-label="Bảng đơn hàng"><table className="data-table workspace-orders-table"><thead><tr><th><input type="checkbox" aria-label="Chọn các đơn trong trang" checked={allSelected} onChange={() => setSelectedIds(allSelected ? [] : rows.map(row => row.order.id))} /></th><th>Mã đơn / Ngày tạo</th><th>Khách hàng</th><th>Sản phẩm</th><th>Thanh toán</th><th>Vận chuyển</th><th className="numeric">Tổng tiền</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{rows.map(({ order }) => <tr key={order.id} className={selectedIds.includes(order.id) ? 'live-selected-row' : undefined}>
          <td><input type="checkbox" aria-label={'Chọn đơn ' + order.id} checked={selectedIds.includes(order.id)} onChange={() => setSelectedIds(values => values.includes(order.id) ? values.filter(id => id !== order.id) : [...values, order.id])} /></td>
          <td><button className="workspace-text-button" onClick={() => select(order.id)}>{order.id.length > 22 ? order.id.slice(0,12) + '…' + order.id.slice(-6) : order.id}</button><div className="workspace-secondary">{formatDateTime(order.createdAt)}</div></td>
          <td><strong>{order.recipientName}</strong><div className="workspace-secondary">{order.phone}</div></td>
          <td>{order.items[0] ? <div className="workspace-identity">{order.items[0].imagePath?.startsWith('http') || order.items[0].imagePath?.startsWith('/api/') ? <img className="live-mini-cover" src={catalogImageUrl(order.items[0].imagePath)} alt="" /> : <span className="workspace-avatar"><Package size={19} aria-hidden="true" /></span>}<div><strong>{order.items[0].title}</strong><div className="workspace-secondary">{order.items[0].selectedSize} / {order.items[0].selectedColor} ×{order.items[0].quantity}</div>{order.items.length > 1 && <div className="workspace-secondary">+{order.items.length - 1} sản phẩm khác</div>}</div></div> : '—'}</td>
          <td><Badge tone="neutral">{['CASH_ON_DELIVERY','COD'].includes(order.paymentType) ? 'Thu hộ COD' : order.paymentType}</Badge><div className="workspace-secondary">Biên nhận trong chi tiết đơn</div></td>
          <td>{order.trackingNumber ? <RecordId value={order.trackingNumber} /> : <span className="workspace-secondary">Chưa có vận đơn</span>}{order.estimatedDelivery && <div className="workspace-secondary">Dự kiến {order.estimatedDelivery}</div>}</td>
          <td className="numeric"><strong>{formatVND(order.total)}</strong></td><td><Badge tone={TONES[order.status]} dot>{LABELS[order.status]}</Badge></td>
          <td><div className="workspace-row-actions"><button className="btn btn-secondary" onClick={() => select(order.id)}>Chi tiết đơn</button><button className="btn btn-ghost" aria-label={'Phiếu đơn ' + order.id} onClick={() => setPrintOrder(order)}><FileText size={16} aria-hidden="true" />Phiếu đơn</button></div></td>
        </tr>)}</tbody></table></div>
        {!result.data.content.length && <EmptyResults description="Không có đơn phù hợp. Thử từ khóa hoặc trạng thái khác." reset={search.keyword || search.status ? reset : undefined} />}
        <Pagination page={search.page} totalPages={result.data.totalPages} onChange={page => { setSelectedIds([]); setSearch(previous => ({ ...previous, page })); }} summary={'Hiển thị ' + result.data.content.length + ' / ' + result.data.totalElements + ' đơn khớp bộ lọc'} />
      </>}
    </section>
    {batch.length > 0 && <BulkFulfillment token={token} rows={batch} close={() => { setBatch([]); setSelectedIds([]); }} changed={reload} />}
    {printOrder && <OrderPrint order={printOrder} close={() => setPrintOrder(null)} />}
  </>;
}
function Orders({ token }: { token: string }) { const navigation = useLiveNavigation(); const access = useAdminAccess(); const [localCreating,setLocalCreating]=useState(false),[locked,setLocked]=useState(false);const creating=localCreating||navigation?.liveTarget?.page==='orders';const setCreating=(value:boolean)=>{setLocalCreating(value);if(!value)navigation?.setLiveTarget(null);}; const [revision, setRevision] = useState(0), [id, setId] = useState<string | null>(null); const selected = navigation?.selectedOrderId ?? id; const select = (value: string | null) => { if (navigation) navigation.setSelectedOrderId(value); else setId(value); }; return <><div className="admin-toolbar"><button className="btn btn-secondary" onClick={() => setRevision(v => v + 1)}><RefreshCw size={16} aria-hidden="true" />Tải lại đơn hàng</button>{access.can('ordersWrite') && <button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={16} aria-hidden="true" />Tạo đơn COD</button>}</div><Modal open={creating} title="Tạo đơn cho khách hàng" large closeDisabled={locked} onClose={() => setCreating(false)}>{creating && <ManualOrderForm token={token} lock={setLocked} done={created => { setCreating(false); setRevision(v => v + 1); if (created) select(created); }} />}</Modal><OrderList token={token} revision={revision} select={select} />{selected && <OrderDetail key={selected} token={token} id={selected} close={() => select(null)} changed={() => setRevision(v => v + 1)} />}</>; }
export function LiveOrdersPage() { return <AdminPage title="Đơn hàng NÉORA" description="Theo dõi đơn hàng, kiểm tra giao nhận và đối chiếu biên nhận COD tại một nơi.">{token => <Orders token={token} />}</AdminPage>; }
