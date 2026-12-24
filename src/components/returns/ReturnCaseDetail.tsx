import { useCallback, useState } from 'react';
import { getAdminReturn, getReturnOrder } from '../../api/adminReturns';
import type { ReturnCase, ReturnStatus } from '../../api/adminReturns';
import { useAdminResource } from '../../hooks/useAdminResource';
import { formatDateTime, formatVND } from '../../utils/format';
import { REASON_LABELS, RETURN_LABELS } from '../../utils/returnWorkflow';
import { Drawer } from '../ui/Drawer';
import { AdminEvidence } from './AdminEvidence';
import { ReturnStatusForm } from './ReturnStatusForm';

export function ReturnBadge({ status }: { status: ReturnStatus }) {
  const tone = status === 'REJECTED' ? 'danger' : status === 'CANCELLED' ? 'neutral'
    : status === 'COMPLETED' || status === 'REFUND_RECORDED' ? 'success' : status === 'SUBMITTED' ? 'warning' : 'info';
  return <span className={`badge badge-${tone}`}>{RETURN_LABELS[status] ?? status}</span>;
}
export function ReturnError({ error, retry }: { error: Error; retry: () => void }) {
  return <div className="return-error" role="alert"><p>{error.message}</p><button type="button" className="btn btn-secondary btn-sm" onClick={retry}>Thử lại</button></div>;
}
function ReturnOrderInfo({ token, id }: { token: string; id: string }) {
  const load = useCallback((signal: AbortSignal) => getReturnOrder(token, id, signal), [token, id]);
  const { result, reload } = useAdminResource(load);
  if (result.state === 'loading') return <p role="status">Đang tải đơn gốc…</p>;
  if (result.state === 'error') return <ReturnError error={result.error} retry={reload} />;
  const order = result.data.order;
  return <div className="return-callout"><p><strong>{order.recipientName}</strong> · {order.phone}</p><p>{order.addressLine}</p><p>Đơn gốc: {order.status} · {formatVND(order.total)}</p></div>;
}
export function ReturnCaseDetail({ token, id, onClose, onChanged }: { token: string; id: string; onClose: () => void; onChanged: () => void }) {
  const load = useCallback((signal: AbortSignal) => getAdminReturn(token, id, signal), [token, id]);
  const { result, reload, replace } = useAdminResource(load);
  const [locked, setLocked] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [showOrder, setShowOrder] = useState(false);
  const [notice, setNotice] = useState('');
  function updated(request: ReturnCase) { replace(request); setNotice('Đã cập nhật yêu cầu theo dữ liệu backend.'); onChanged(); }
  return <Drawer open title="Chi tiết đổi trả" subtitle={id} wide closeDisabled={locked || previewing} onClose={onClose}>
    {result.state === 'loading' && <p role="status">Đang tải chi tiết…</p>}
    {result.state === 'error' && <ReturnError error={result.error} retry={reload} />}
    {result.state === 'ready' && <>
      {notice && <p className="return-success" role="status">{notice}</p>}
      <div className="return-detail-header"><ReturnBadge status={result.data.status} /><button type="button" className="btn btn-secondary btn-sm" disabled={locked} onClick={reload}>Làm mới chi tiết</button></div>
      <dl className="return-metadata">
        <div><dt>Đơn hàng</dt><dd>{result.data.orderId}</dd></div>
        <div><dt>Ngày yêu cầu</dt><dd>{formatDateTime(result.data.createdAt)}</dd></div>
        <div><dt>Phương án</dt><dd>{result.data.solution === 'EXCHANGE' ? 'Đổi size' : 'Trả hàng và hoàn tiền'}</dd></div>
        <div><dt>Lý do</dt><dd>{REASON_LABELS[result.data.reason] ?? result.data.reason}</dd></div>
      </dl>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowOrder(value => !value)}>{showOrder ? 'Ẩn thông tin đơn gốc' : 'Xem thông tin đơn gốc'}</button>
      {showOrder && <ReturnOrderInfo token={token} id={result.data.orderId} />}
      <section className="return-section"><h3>Sản phẩm cần xử lý</h3>{result.data.items.map(item => <div className="return-item" key={JSON.stringify([item.productId, item.selectedSize, item.selectedColor])}>
        <strong>{item.title}</strong><p>Size {item.selectedSize} · {item.selectedColor} · Số lượng {item.quantity}</p>{item.targetSize && <p>Size muốn đổi: <strong>{item.targetSize}</strong></p>}
      </div>)}</section>
      {result.data.note && <section className="return-section"><h3>Ghi chú của khách</h3><p className="return-preserve-lines">{result.data.note}</p></section>}
      {result.data.solution === 'REFUND' && <section className="return-section"><h3>Thông tin hoàn tiền</h3><p>Giới hạn tiền hàng sau ưu đãi: <strong>{formatVND(result.data.maxRefundAmount)}</strong></p>
        <p>{result.data.refundAmount === null ? 'Chưa ghi nhận giao dịch hoàn tiền.' : `Đã ghi nhận: ${formatVND(result.data.refundAmount)}`}</p>
      </section>}
      {result.data.resolutionReference && <p className="return-callout">Mã giao dịch / vận đơn: <strong>{result.data.resolutionReference}</strong></p>}
      <section className="return-section"><h3>Ảnh minh chứng riêng tư</h3><p className="return-muted">Ảnh chỉ tải qua phiên ADMIN và không có đường dẫn công khai.</p>
        {result.data.imageIds.length === 0 ? <p>Không có ảnh minh chứng.</p> : <div className="return-evidence-grid">{result.data.imageIds.map((imageId, index) => <AdminEvidence key={`${token}:${id}:${imageId}`} token={token} requestId={id} imageId={imageId} index={index + 1} onPreviewChange={setPreviewing} />)}</div>}
      </section>
      <section className="return-section"><h3>Lịch sử xử lý</h3><ol className="return-timeline">{[...result.data.events].sort((a, b) => a.sequence - b.sequence).map(event => <li key={event.sequence}>
        <strong>{RETURN_LABELS[event.status] ?? event.status}</strong><time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time><p>{event.note}</p>
      </li>)}</ol></section>
      <ReturnStatusForm key={`${id}:${result.data.status}`} token={token} request={result.data} onUpdated={updated} onLockChange={setLocked} onReload={reload} />
    </>}
  </Drawer>;
}
