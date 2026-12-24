import { ManualOrderForm } from '../components/admin/ManualOrderForm';
import { useAdminAccess } from '../auth/AdminAccessContext';
import { OrderNote } from '../components/admin/OrderNote';
import { useCallback, useState } from 'react';
import { advanceOrder, getAdminOrder, getCodReceipt, getOrderEvents, listAdminOrders } from '../api/adminOrders';
import type { BackendOrder, FulfillmentUpdate } from '../api/adminOrders';
import { AdminPage, ResourceError } from '../components/admin/AdminPage';
import { Modal } from '../components/ui/Modal';
import { Drawer } from '../components/ui/Drawer';
import { useAdminMutation } from '../hooks/useAdminMutation';
import { useAdminResource } from '../hooks/useAdminResource';
import { integer } from '../utils/adminForms';
import { formatDateTime, formatVND } from '../utils/format';

const NEXT: Partial<Record<BackendOrder['status'], FulfillmentUpdate['status']>> = { CONFIRMED: 'PROCESSING', PROCESSING: 'SHIPPED', SHIPPED: 'DELIVERED' };
const LABELS: Record<BackendOrder['status'], string> = { PENDING: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận', PROCESSING: 'Chờ lấy hàng', SHIPPED: 'Đang giao', DELIVERED: 'Đã giao', CANCELLED: 'Đã hủy', ABANDONED: 'Đã bỏ' };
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
  return <Drawer open onClose={close} closeDisabled={locked} title="Chi tiết đơn hàng" subtitle={id} wide><button className="btn btn-secondary" disabled={locked} onClick={reload}>Làm mới đơn</button>{result.state === 'loading' ? <p role="status">Đang tải đơn…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <><h3>{LABELS[result.data.order.status]}</h3><p>{result.data.order.recipientName} · {result.data.order.phone}</p><p>{result.data.order.addressLine}</p><ul>{result.data.order.items.map((i, index) => <li key={index}>{i.title} · {i.selectedSize}/{i.selectedColor} ×{i.quantity} · {formatVND(i.unitPrice)}</li>)}</ul><p>Tổng: {formatVND(result.data.order.total)}</p>{access.can('ordersWrite') && <OrderNote token={token} id={id} />}<OrderActivity key={revision} token={token} id={id} />{access.can('ordersWrite') && <FulfillmentForm key={result.data.order.status} token={token} order={result.data.order} lock={setLocked} done={() => { reload(); setRevision(v => v + 1); changed(); }} />}</>}</Drawer>;
}
function OrderList({ token, page, select, setPage }: { token: string; page: number; select: (id: string) => void; setPage: (page: number) => void }) {
  const load = useCallback((signal: AbortSignal) => listAdminOrders(token, page, signal), [token, page]); const { result, reload } = useAdminResource(load);
  if (result.state === 'loading') return <p role="status">Đang tải đơn…</p>; if (result.state === 'error') return <ResourceError error={result.error} reload={reload} />;
  return <><div className="card table-wrap"><table className="data-table"><thead><tr><th>Mã đơn</th><th>Người nhận</th><th>Tổng tiền</th><th>Trạng thái</th><th>Vận đơn</th><th>Chi tiết</th></tr></thead><tbody>{result.data.content.map(({ order }) => <tr key={order.id}><td>{order.id}</td><td>{order.recipientName}<div>{order.phone}</div></td><td>{formatVND(order.total)}</td><td>{LABELS[order.status]}</td><td>{order.trackingNumber ?? '—'}</td><td><button className="btn btn-secondary" onClick={() => select(order.id)}>Chi tiết đơn</button></td></tr>)}</tbody></table>{result.data.content.length === 0 && <p className="admin-card">Chưa có đơn hàng.</p>}</div><div className="admin-toolbar"><span>{result.data.totalElements} đơn</span><div className="admin-inline"><button className="btn btn-secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Trang trước</button><span>Trang {page + 1} / {Math.max(1, result.data.totalPages)}</span><button className="btn btn-secondary" disabled={page + 1 >= result.data.totalPages} onClick={() => setPage(page + 1)}>Trang sau</button></div></div></>;
}
function Orders({ token }: { token: string }) { const access = useAdminAccess(); const [creating, setCreating] = useState(false), [locked, setLocked] = useState(false); const [page, setPage] = useState(0), [revision, setRevision] = useState(0), [id, setId] = useState<string | null>(null); return <><div className="admin-toolbar"><button className="btn btn-secondary" onClick={() => setRevision(v => v + 1)}>Tải lại đơn hàng</button>{access.can('ordersWrite') && <button className="btn btn-primary" onClick={() => setCreating(true)}>Tạo đơn COD</button>}</div><Modal open={creating} title="Tạo đơn cho khách hàng" large closeDisabled={locked} onClose={() => setCreating(false)}>{creating && <ManualOrderForm token={token} lock={setLocked} done={created => { setCreating(false); setRevision(v => v + 1); if (created) setId(created); }} />}</Modal><OrderList key={`${page}:${revision}`} token={token} page={page} select={setId} setPage={setPage} />{id && <OrderDetail key={id} token={token} id={id} close={() => setId(null)} changed={() => setRevision(v => v + 1)} />}</>; }
export function LiveOrdersPage() { return <AdminPage title="Đơn hàng NÉORA" description="Đơn thật, nhật ký trạng thái và biên nhận COD; không suy ra đã thu tiền chỉ từ trạng thái giao hàng.">{token => <Orders token={token} />}</AdminPage>; }
