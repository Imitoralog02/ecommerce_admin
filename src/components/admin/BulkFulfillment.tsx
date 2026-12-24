import { useState } from 'react';
import { advanceOrder } from '../../api/adminOrders';
import type { AdminOrder, FulfillmentUpdate } from '../../api/adminOrders';
import { useAdminMutation } from '../../hooks/useAdminMutation';
import { integer } from '../../utils/adminForms';
import { formatVND } from '../../utils/format';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { RecordId } from './WorkspaceUi';

const previous = { PROCESSING: 'CONFIRMED', SHIPPED: 'PROCESSING', DELIVERED: 'SHIPPED' } as const;
const labels = { PROCESSING: 'Xác nhận & đóng gói', SHIPPED: 'Bàn giao vận chuyển', DELIVERED: 'Giao thành công & ghi nhận COD' } as const;
type Input = { tracking: string; eta: string; amount: string; reference: string; collected: boolean };

export function BulkFulfillment({ token, rows, close, changed }: { token: string; rows: AdminOrder[]; close: () => void; changed: () => void }) {
  const [target, setTarget] = useState<FulfillmentUpdate['status']>('PROCESSING');
  const [inputs, setInputs] = useState<Record<string, Input>>({});
  const [review, setReview] = useState<{ id: string; input: FulfillmentUpdate }[] | null>(null);
  const [completed, setCompleted] = useState<string[]>([]), [failures, setFailures] = useState<Record<string, string>>({});
  const action = useAdminMutation();
  const eligible = rows.filter(({ order }) => order.status === previous[target] && order.inventoryState === 'RESERVED');
  const inputFor = (id: string): Input => inputs[id] ?? { tracking: '', eta: '', amount: '', reference: '', collected: false };
  const update = <K extends keyof Input>(id: string, key: K, value: Input[K]) => setInputs(values => ({ ...values, [id]: { ...inputFor(id), [key]: value } }));
  function prepare(event: React.FormEvent) {
    event.preventDefault();
    try {
      if (!eligible.length) throw new Error('Không có đơn phù hợp với bước xử lý đã chọn.');
      const prepared = eligible.map(({ order }) => {
        const draft = inputFor(order.id);
        const input: FulfillmentUpdate = { status: target, trackingNumber: null, estimatedDelivery: null };
        if (target === 'SHIPPED') {
          if (!draft.tracking.trim()) throw new Error(`Cần mã vận đơn cho ${order.recipientName}.`);
          input.trackingNumber = draft.tracking.trim(); input.estimatedDelivery = draft.eta || null;
        }
        if (target === 'DELIVERED') {
          const amount = integer(draft.amount, 'Số tiền COD');
          if (amount !== order.total || !draft.reference.trim() || !draft.collected) throw new Error('Mỗi đơn phải xác nhận đã thu đúng tổng tiền COD và có mã biên nhận.');
          input.codCollection = { amount, reference: draft.reference.trim() };
        }
        return { id: order.id, input };
      });
      action.setError(''); setReview(prepared);
    } catch (failure) { action.setError(failure instanceof Error ? failure.message : 'Kiểm tra thông tin từng đơn.'); }
  }
  function apply() {
    if (!review) return;
    void action.run(async signal => {
      const errors: Record<string, string> = {};
      for (const row of review) {
        if (completed.includes(row.id)) continue;
        signal.throwIfAborted();
        try { await advanceOrder(token, row.id, row.input, signal); if (!signal.aborted) setCompleted(values => [...values, row.id]); }
        catch (failure) { if (signal.aborted) throw failure; errors[row.id] = failure instanceof Error ? failure.message : 'Chưa xác định kết quả. Kiểm tra lại đơn.'; }
      }
      return errors;
    }, errors => { setFailures(errors); changed(); });
  }
  return <Modal open onClose={close} closeDisabled={action.busy} title="Xử lý các đơn đã chọn" large footer={review ? <><button className="btn btn-secondary" disabled={action.busy} onClick={close}>Đóng</button><button className="btn btn-primary" disabled={action.busy || review.every(row => completed.includes(row.id))} onClick={apply}>{action.busy ? 'Đang xử lý từng đơn…' : completed.length ? 'Thử lại các đơn chưa thành công' : 'Xác nhận xử lý'}</button></> : undefined}>
    {action.error && <p className="return-error" role="alert">{action.error}</p>}
    {review ? <div className="admin-list"><p>Thao tác: <strong>{labels[target]}</strong>. Mỗi đơn được kiểm tra và ghi nhận riêng; đơn thành công sẽ không gửi lại.</p>{review.map(row => <div className="return-callout" key={row.id}><RecordId value={row.id} /><Badge tone={completed.includes(row.id) ? 'success' : failures[row.id] ? 'danger' : 'neutral'}>{completed.includes(row.id) ? 'Đã hoàn tất' : failures[row.id] ? 'Cần kiểm tra' : 'Chờ xử lý'}</Badge>{row.input.codCollection && <p>COD đã xác nhận: {formatVND(row.input.codCollection.amount)} · {row.input.codCollection.reference}</p>}{row.input.trackingNumber && <p>Vận đơn: {row.input.trackingNumber}</p>}{failures[row.id] && <p role="alert">{failures[row.id]}</p>}</div>)}</div> : <form className="admin-form" onSubmit={prepare}>
      <label className="form-field">Bước xử lý<select className="select" value={target} onChange={event => { setTarget(event.target.value as FulfillmentUpdate['status']); action.setError(''); }}>{Object.entries(labels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
      <p>{eligible.length} / {rows.length} đơn phù hợp với bước này. Đơn ở trạng thái khác hoặc chưa giữ tồn kho sẽ không được gửi.</p>
      {eligible.map(({ order }) => <section className="return-callout admin-form" key={order.id}><strong>{order.recipientName} · {formatVND(order.total)}</strong><RecordId value={order.id} />{target === 'SHIPPED' && <div className="admin-grid"><label className="form-field">Mã vận đơn {order.id}<input className="input" maxLength={100} required value={inputFor(order.id).tracking} onChange={event => update(order.id, 'tracking', event.target.value)} /></label><label className="form-field">Ngày giao dự kiến {order.id}<input className="input" type="date" value={inputFor(order.id).eta} onChange={event => update(order.id, 'eta', event.target.value)} /></label></div>}{target === 'DELIVERED' && <><div className="admin-grid"><label className="form-field">Số tiền COD {order.id}<input className="input" inputMode="numeric" required value={inputFor(order.id).amount} onChange={event => update(order.id, 'amount', event.target.value)} /></label><label className="form-field">Biên nhận COD {order.id}<input className="input" required maxLength={100} value={inputFor(order.id).reference} onChange={event => update(order.id, 'reference', event.target.value)} /></label></div><label><input type="checkbox" required checked={inputFor(order.id).collected} onChange={event => update(order.id, 'collected', event.target.checked)} /> Đã thu và đối soát đủ {formatVND(order.total)}</label></>}</section>)}
      <button className="btn btn-primary" disabled={!eligible.length}>Xem lại {eligible.length} đơn</button>
    </form>}
  </Modal>;
}
