import { useEffect, useRef, useState } from 'react';
import { AdminApiError, updateAdminReturn } from '../../api/adminReturns';
import type { ReturnCase, ReturnStatus, ReturnStatusUpdate } from '../../api/adminReturns';
import { nextReturnStatuses, RETURN_LABELS, returnUpdate } from '../../utils/returnWorkflow';
import { formatVND } from '../../utils/format';
import { Modal } from '../ui/Modal';

interface Props {
  token: string;
  request: ReturnCase;
  onUpdated: (request: ReturnCase) => void;
  onLockChange: (locked: boolean) => void;
  onReload: () => void;
}

export function ReturnStatusForm({ token, request, onUpdated, onLockChange, onReload }: Props) {
  const options = nextReturnStatuses(request);
  const [status, setStatus] = useState<ReturnStatus>(options[0] ?? request.status);
  const [note, setNote] = useState('');
  const [reference, setReference] = useState('');
  const [amount, setAmount] = useState('');
  const [refundConfirmed, setRefundConfirmed] = useState(false);
  const [pending, setPending] = useState<ReturnStatusUpdate | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);
  const mutation = useRef<AbortController | null>(null);
  useEffect(() => () => mutation.current?.abort(), []);
  if (options.length === 0) return <p className="return-callout">Yêu cầu đã kết thúc. Lịch sử và ảnh minh chứng được giữ trong hồ sơ.</p>;

  function prepare(event: React.FormEvent) {
    event.preventDefault();
    if (mutation.current || stale || pending) return;
    try {
      const update = returnUpdate(request, { status, note, reference, amount, refundConfirmed });
      setError(''); setPending(update); onLockChange(true);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Vui lòng kiểm tra nội dung xử lý.'); }
  }
  function cancelConfirmation() {
    if (mutation.current) return;
    setPending(null); onLockChange(false);
  }
  async function confirm() {
    if (!pending || mutation.current) return;
    const controller = new AbortController(); mutation.current = controller; setBusy(true);
    try {
      const updated = await updateAdminReturn(token, request.id, pending, controller.signal);
      if (controller.signal.aborted) return;
      setPending(null); onLockChange(false); onUpdated(updated);
    } catch (failure) {
      if (controller.signal.aborted) return;
      setPending(null); onLockChange(false);
      setError(failure instanceof Error ? failure.message : 'Không cập nhật được yêu cầu.');
      if (failure instanceof AdminApiError && failure.status === 409) setStale(true);
    } finally { mutation.current = null; if (!controller.signal.aborted) setBusy(false); }
  }
  const monetary = status === 'REFUND_RECORDED';
  const needsReference = monetary || status === 'EXCHANGE_SHIPPED';
  return <section className="return-section">
    <h3>Cập nhật xử lý</h3>
    {error && <div role="alert" className="return-error">{error}</div>}
    {stale ? <div className="return-callout">Yêu cầu có thể đã được cập nhật. <button type="button" className="btn btn-secondary btn-sm" onClick={onReload}>Tải lại trạng thái</button></div> : <form onSubmit={prepare} className="return-action-form">
      <fieldset disabled={busy || pending !== null}>
        <label className="form-field">Bước xử lý tiếp theo
          <select className="select" value={status} onChange={event => { setStatus(event.target.value as ReturnStatus); setReference(''); setAmount(''); setRefundConfirmed(false); setError(''); }}>
            {options.map(next => <option key={next} value={next}>{RETURN_LABELS[next]}</option>)}
          </select>
        </label>
        <label className="form-field">Nội dung xử lý
          <textarea className="textarea" required minLength={3} maxLength={1000} rows={3} value={note} onChange={event => setNote(event.target.value)} placeholder="Ghi rõ kết quả kiểm tra hoặc bước đã thực hiện" />
        </label>
        {needsReference && <label className="form-field">{monetary ? 'Mã giao dịch hoàn tiền' : 'Mã vận đơn hàng đổi'}
          <input className="input" required maxLength={100} value={reference} onChange={event => setReference(event.target.value)} />
        </label>}
        {monetary && <>
          <p className="return-callout">Chỉ ghi nhận giao dịch đã thực hiện bên ngoài hệ thống. Thao tác này không chuyển tiền. Giới hạn tiền hàng sau ưu đãi: <strong>{formatVND(request.maxRefundAmount)}</strong>, chưa gồm phí giao hàng.</p>
          <label className="form-field">Số tiền đã hoàn (VND)
            <input className="input" required inputMode="numeric" pattern="[0-9]+" maxLength={19} value={amount} onChange={event => setAmount(event.target.value)} aria-describedby="refund-amount-help" />
          </label>
          <small id="refund-amount-help">Nhập số tiền thực tế, lớn hơn 0 và không vượt giới hạn của yêu cầu.</small>
          <label className="return-checkbox"><input type="checkbox" checked={refundConfirmed} onChange={event => setRefundConfirmed(event.target.checked)} />Tôi đã thực hiện và đối soát giao dịch hoàn tiền này.</label>
        </>}
        {status === 'EXCHANGE_SHIPPED' && <p className="return-callout">Xác nhận hàng đổi đã được bàn giao vận chuyển. Hệ thống lưu mã vận đơn, chưa tự tạo đơn giao hoặc điều chỉnh tồn kho.</p>}
        <button className="btn btn-primary" type="submit">Xem lại cập nhật</button>
      </fieldset>
    </form>}
    <Modal open={pending !== null} onClose={cancelConfirmation} closeDisabled={busy} title="Xác nhận cập nhật đổi trả" footer={<>
      <button type="button" className="btn btn-secondary" disabled={busy} onClick={cancelConfirmation}>Quay lại</button>
      <button type="button" className="btn btn-primary" disabled={busy} onClick={confirm}>{busy ? 'Đang ghi nhận…' : pending?.status === 'REFUND_RECORDED' ? 'Ghi nhận đã hoàn tiền' : 'Xác nhận cập nhật'}</button>
    </>}>
      {pending && <div className="return-confirm-summary"><p>Yêu cầu: <strong>{request.id}</strong></p><p>Trạng thái mới: <strong>{RETURN_LABELS[pending.status]}</strong></p>
        <p>Nội dung: {pending.note}</p>{pending.reference && <p>Mã tham chiếu: <strong>{pending.reference}</strong></p>}
        {pending.amount !== undefined && <p>Số tiền đã hoàn: <strong>{formatVND(pending.amount)}</strong></p>}
      </div>}
    </Modal>
  </section>;
}
