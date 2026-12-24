import { useCreationRequest } from '../../hooks/useCreationRequest';
import { CreationStatus } from '../../components/admin/CreationStatus';
import type { CreationScope } from '../../hooks/useCreationRequest';
import { useEffect, useState } from 'react';
import { useAdminMutation } from '../../hooks/useAdminMutation';
import { privateAdminImage } from '../../api/adminPlatform';
export interface Field { name: string; label: string; type?: 'text' | 'email' | 'number' | 'textarea' | 'checkbox' | 'select' | 'datetime-local'; value?: string | number | boolean | null; required?: boolean; max?: number; options?: { value: string; label: string }[] }
export function RecordForm({ fields, submitLabel = 'Lưu', save, saved, creating = false, token = '', createScope = null }: { token?: string; createScope?: CreationScope | null; fields: Field[]; submitLabel?: string; save: (data: FormData, signal: AbortSignal, key?: string) => Promise<unknown>; saved: () => void; creating?: boolean }) {
  const action = useAdminMutation();
  const creation = useCreationRequest(token, createScope);
  return <form className="admin-form" onSubmit={event => { event.preventDefault(); const data = new FormData(event.currentTarget); void action.run(signal => save(data, signal, creation.key()), () => { creation.complete(); saved(); }, creating && !createScope); }}>
    <CreationStatus request={creation} done={saved} />{action.error && <p role="alert" className="return-error">{action.error}</p>}{action.uncertain && <p role="alert">Chưa rõ kết quả tạo. Tải lại danh sách để kiểm tra trước khi tạo tiếp.</p>}
    <fieldset disabled={action.busy || action.uncertain || creation.blocked}>{fields.map(field => <label className="form-field" key={field.name}>{field.label}{field.type === 'checkbox' ? <input type="checkbox" name={field.name} defaultChecked={Boolean(field.value)} /> : field.type === 'select' ? <select className="select" name={field.name} defaultValue={String(field.value ?? '')} required={field.required}>{field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : field.type === 'textarea' ? <textarea className="textarea" rows={4} name={field.name} defaultValue={String(field.value ?? '')} required={field.required} maxLength={field.max ?? 3000} /> : <input className="input" name={field.name} type={field.type ?? 'text'} defaultValue={String(field.value ?? '')} required={field.required} min={field.type === 'number' ? 0 : undefined} max={field.type === 'number' ? field.max : undefined} maxLength={field.type !== 'number' ? field.max ?? 200 : undefined} />}</label>)}<button className="btn btn-primary">{action.busy ? 'Đang lưu…' : submitLabel}</button></fieldset>
  </form>;
}
export function ConfirmAction({ label, explanation, action, done, danger = false }: { label: string; explanation: string; action: (signal: AbortSignal) => Promise<unknown>; done: () => void; danger?: boolean }) {
  const [confirm, setConfirm] = useState(false); const mutation = useAdminMutation();
  return <div className="admin-form">{confirm ? <><p>{explanation}</p><div className="admin-inline"><button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={mutation.busy} onClick={() => void mutation.run(action, () => { setConfirm(false); done(); })}>Xác nhận {label.toLocaleLowerCase('vi')}</button><button className="btn btn-secondary" disabled={mutation.busy} onClick={() => setConfirm(false)}>Hủy</button></div></> : <button className="btn btn-secondary" onClick={() => setConfirm(true)}>{label}</button>}{mutation.error && <p role="alert" className="return-error">{mutation.error}</p>}</div>;
}
type PrivatePhotoProps = { token: string; path: string };
export function PrivatePhoto(props: PrivatePhotoProps) {
  return <PrivatePhotoContent key={JSON.stringify([props.token, props.path])} {...props} />;
}
function PrivatePhotoContent({ token, path }: PrivatePhotoProps) {
  const [url, setUrl] = useState(''), [error, setError] = useState(''), [retry, setRetry] = useState(0);
  useEffect(() => { const controller = new AbortController(); let objectUrl = ''; privateAdminImage(token, path, controller.signal).then(blob => { if (!controller.signal.aborted) { objectUrl = URL.createObjectURL(blob); setUrl(objectUrl); } }).catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Không tải được ảnh'); }); return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); }; }, [token, path, retry]);
  return error ? <button className="btn btn-secondary" onClick={() => { setError(''); setRetry(value => value + 1); }}>{error} · Thử lại</button> : url ? <a href={url} target="_blank" rel="noreferrer"><img src={url} alt="Ảnh đính kèm riêng tư" style={{ width: 120, height: 120, objectFit: 'cover' }} /></a> : <span role="status">Đang tải ảnh…</span>;
}
