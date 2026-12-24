import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { useAdminMutation } from '../../hooks/useAdminMutation';

export function BatchMutationDialog({ title, explanation, rows, mutate, changed, close }: { title: string; explanation: string; rows: { id: string; label: string }[]; mutate: (id: string, signal: AbortSignal) => Promise<unknown>; changed: () => void; close: () => void }) {
  const action = useAdminMutation();
  const [completed, setCompleted] = useState<string[]>([]), [errors, setErrors] = useState<Record<string, string>>({});
  function run() {
    void action.run(async signal => {
      const failures: Record<string, string> = {};
      for (const row of rows) {
        if (completed.includes(row.id)) continue;
        signal.throwIfAborted();
        try { await mutate(row.id, signal); if (!signal.aborted) setCompleted(values => [...values, row.id]); }
        catch (error) { if (signal.aborted) throw error; failures[row.id] = error instanceof Error ? error.message : 'Không xác định được kết quả. Tải lại để kiểm tra.'; }
      }
      return failures;
    }, failures => { setErrors(failures); changed(); });
  }
  return <Modal open title={title} onClose={close} closeDisabled={action.busy} footer={<><button className="btn btn-secondary" disabled={action.busy} onClick={close}>Đóng</button><button className="btn btn-primary" disabled={action.busy || completed.length === rows.length} onClick={run}>{action.busy ? 'Đang thực hiện…' : completed.length ? 'Thử lại các dòng chưa thành công' : 'Xác nhận thực hiện'}</button></>}>
    <p>{explanation}</p>{action.error && <p role="alert" className="return-error">{action.error}</p>}{rows.map(row => <div className="return-callout" key={row.id}><strong>{row.label}</strong> <Badge tone={completed.includes(row.id) ? 'success' : errors[row.id] ? 'danger' : 'neutral'}>{completed.includes(row.id) ? 'Hoàn tất' : errors[row.id] ? 'Cần kiểm tra' : 'Chờ xác nhận'}</Badge>{errors[row.id] && <p role="alert">{errors[row.id]}</p>}</div>)}
  </Modal>;
}
