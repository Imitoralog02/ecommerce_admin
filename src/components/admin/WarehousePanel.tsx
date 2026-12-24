import { useCallback, useState } from 'react';
import { platformGet, platformSave } from '../../api/adminPlatform';
import { useAdminResource } from '../../hooks/useAdminResource';
import { useAdminMutation } from '../../hooks/useAdminMutation';
import { useCreationRequest } from '../../hooks/useCreationRequest';
import { CreationStatus } from '../../components/admin/CreationStatus';
import { ResourceError } from './AdminPage';
import { RecordForm } from './PlatformControls';
import { formNumber, formText } from '../../utils/platformForms';
import { integer } from '../../utils/adminForms';
import { formatDateTime } from '../../utils/format';

interface Warehouse { id: string; name: string; address: string; position: number; active: boolean }
interface Stock { variant_id: string; title: string; size: string; color: string; available: number; held: number; active: boolean }
interface Movement { id: string; warehouse_name: string; title: string; size: string; color: string; kind: string; delta_available: number; available_after: number; actor_id: string | null; order_id: string | null; operation_key: string; reason: string | null; occurred_at: string }

function WarehouseHistory({ token, id }: { token: string; id: string }) {
  const [page, setPage] = useState(0);
  const load = useCallback((signal: AbortSignal) => platformGet<Movement[]>(token, `/admin/warehouses/movements?warehouseId=${encodeURIComponent(id)}&page=${page}`, signal), [token, id, page]);
  const { result, reload } = useAdminResource(load);
  return <section><h3>Nhật ký theo kho</h3>{result.state === 'loading' ? <p>Đang tải nhật ký kho…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <><div className="table-wrap"><table className="data-table"><thead><tr><th>Thời gian</th><th>Hàng</th><th>Nghiệp vụ</th><th>Thay đổi / Còn</th><th>Tham chiếu</th></tr></thead><tbody>{result.data.map(row => <tr key={row.id}><td>{formatDateTime(row.occurred_at)}</td><td>{row.title} · {row.size}/{row.color}</td><td>{row.kind}</td><td>{row.delta_available} / {row.available_after}</td><td>{row.reason}<div>{row.operation_key}<div>{row.order_id ? `Đơn: ${row.order_id}` : `Người thao tác: ${row.actor_id ?? '—'}`}</div></div></td></tr>)}</tbody></table></div>{!result.data.length && <p>Chưa có biến động kho trong trang này.</p>}<div className="admin-inline"><button className="btn btn-secondary" disabled={!page} onClick={() => setPage(page - 1)}>Nhật ký kho trước</button><span>Trang {page + 1}</span><button className="btn btn-secondary" disabled={result.data.length < 100} onClick={() => setPage(page + 1)}>Nhật ký kho sau</button></div></>}</section>;
}

function MovementForm({ token, warehouse, warehouses, stock, transfer, done, close }: { token: string; warehouse: Warehouse; warehouses: Warehouse[]; stock: Stock; transfer: boolean; done: () => void; close: () => void }) {
  const action = useAdminMutation(), creation = useCreationRequest(token, transfer ? 'warehouse-transfer' : 'stock-adjustment', `${warehouse.id}:${stock.variant_id}`);
  const [review, setReview] = useState<{ quantity: number; reason: string; destinationId: string } | null>(null);
  function prepare(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    try {
      const quantity = integer(formText(data, 'quantity'), 'Số lượng', transfer ? 1 : -2147483647, transfer ? 1000000 : 2147483647);
      if (!quantity || stock.available + (transfer ? -quantity : quantity) < 0) throw new Error('Kho không đủ hàng khả dụng cho thay đổi này.');
      setReview({ quantity, reason: formText(data, 'reason'), destinationId: formText(data, 'destination') });
    } catch (error) { action.setError(error instanceof Error ? error.message : 'Kiểm tra số lượng.'); }
  }
  function submit() {
    if (!review) return;
    const input = transfer ? { variantId: stock.variant_id, sourceId: warehouse.id, destinationId: review.destinationId, quantity: review.quantity, reason: review.reason } : { variantId: stock.variant_id, delta: review.quantity, reason: review.reason };
    void action.run(signal => platformSave(token, transfer ? '/admin/warehouses/transfers' : `/admin/warehouses/${encodeURIComponent(warehouse.id)}/adjustments`, 'POST', input, signal, creation.key()), () => { creation.complete(); done(); });
  }
  return <section className="return-callout admin-form"><h3>{transfer ? 'Chuyển hàng giữa kho' : 'Điều chỉnh tồn tại kho'} · {stock.title} · {stock.size}/{stock.color}</h3><CreationStatus request={creation} done={done} />{action.error && <p role="alert" className="return-error">{action.error}</p>}<fieldset disabled={action.busy || creation.blocked}>{review ? <><p>{warehouse.name}: {transfer ? 'Chuyển đi' : 'Thay đổi'} {review.quantity}. {transfer && `Đến ${warehouses.find(row => row.id === review.destinationId)?.name}`}</p><p>Lý do: {review.reason}</p><button className="btn btn-primary" onClick={submit}>Xác nhận ghi nhận kho</button><button className="btn btn-secondary" onClick={() => setReview(null)}>Sửa điều chỉnh</button></> : <form className="admin-form" onSubmit={prepare}>{transfer && <label className="form-field">Kho nhận<select className="select" name="destination" required>{warehouses.filter(row => row.active && row.id !== warehouse.id).map(row => <option value={row.id} key={row.id}>{row.name}</option>)}</select></label>}<label className="form-field">{transfer ? 'Số lượng chuyển' : 'Số lượng thay đổi (+ nhập, − giảm)'}<input className="input" name="quantity" required inputMode="numeric" /></label><label className="form-field">Lý do nghiệp vụ<input className="input" name="reason" required maxLength={300} /></label><p>Khả dụng tại kho: {stock.available} · Đang giữ cho đơn: {stock.held}. Hàng đang giữ không được chuyển.</p><button className="btn btn-primary">Xem lại nghiệp vụ kho</button></form>}<button type="button" className="btn btn-secondary" onClick={close}>Đóng nghiệp vụ</button></fieldset></section>;
}

function WarehouseStock({ token, warehouse, warehouses }: { token: string; warehouse: Warehouse; warehouses: Warehouse[] }) {
  const [page, setPage] = useState(0), [revision, setRevision] = useState(0), [operation, setOperation] = useState<{ stock: Stock; transfer: boolean } | null>(null);
  const load = useCallback((signal: AbortSignal) => platformGet<Stock[]>(token, `/admin/warehouses/${encodeURIComponent(warehouse.id)}/stock?page=${page}`, signal), [token, warehouse.id, page]);
  const { result, reload } = useAdminResource(load);
  return <section className="admin-list"><h3>Tồn tại {warehouse.name}</h3><button className="btn btn-secondary" onClick={() => { reload(); setRevision(value => value + 1); }}>Tải lại kho</button>{result.state === 'loading' ? <p>Đang tải tồn theo kho…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <><div className="table-wrap"><table className="data-table"><thead><tr><th>Sản phẩm</th><th>Size / Màu</th><th>Khả dụng</th><th>Đang giữ</th><th>Nghiệp vụ</th></tr></thead><tbody>{result.data.map(row => <tr key={row.variant_id}><td>{row.title}</td><td>{row.size}/{row.color}</td><td>{row.available}</td><td>{row.held}</td><td><button className="btn btn-secondary" disabled={!warehouse.active} onClick={() => setOperation({ stock: row, transfer: false })}>Nhập / giảm tại kho</button><button className="btn btn-secondary" disabled={!warehouse.active || !row.available || !warehouses.some(w => w.active && w.id !== warehouse.id)} onClick={() => setOperation({ stock: row, transfer: true })}>Chuyển kho</button></td></tr>)}</tbody></table></div>{!result.data.length && <p>Chưa có biến thể trong trang này. Tạo biến thể ở phần sản phẩm bên dưới.</p>}<div className="admin-inline"><button className="btn btn-secondary" disabled={!page} onClick={() => { setPage(page - 1); setOperation(null); }}>Tồn kho trước</button><span>Trang {page + 1}</span><button className="btn btn-secondary" disabled={result.data.length < 100} onClick={() => { setPage(page + 1); setOperation(null); }}>Tồn kho sau</button></div></>}
    {operation && <MovementForm key={`${warehouse.id}:${operation.stock.variant_id}:${operation.transfer}`} token={token} warehouse={warehouse} warehouses={warehouses} stock={operation.stock} transfer={operation.transfer} close={() => setOperation(null)} done={() => { setOperation(null); reload(); setRevision(value => value + 1); }} />}
    <WarehouseHistory key={revision} token={token} id={warehouse.id} />
  </section>;
}

export function WarehousePanel({ token }: { token: string }) {
  const load = useCallback((signal: AbortSignal) => platformGet<Warehouse[]>(token, '/admin/warehouses', signal), [token]);
  const { result, reload } = useAdminResource(load);
  const [selected, setSelected] = useState('default'), [editor, setEditor] = useState<{ warehouse: Warehouse | null } | null>(null);
  if (result.state === 'loading') return <p>Đang tải danh sách kho…</p>;
  if (result.state === 'error') return <ResourceError error={result.error} reload={reload} />;
  const warehouse = result.data.find(row => row.id === selected) ?? result.data[0];
  return <section className="card admin-card admin-list"><h2>Kho hàng</h2><p>Tồn hiện có nằm ở Kho mặc định. Hàng giữ cho đơn được theo dõi riêng theo từng kho.</p><div className="admin-inline"><label className="form-field">Kho quản lý<select className="select" value={warehouse?.id ?? ''} onChange={e => { setSelected(e.target.value); setEditor(null); }}>{result.data.map(row => <option key={row.id} value={row.id}>{row.name}{!row.active && ' · Ngừng hoạt động'}</option>)}</select></label><button className="btn btn-primary" onClick={() => setEditor({ warehouse: null })}>Thêm kho</button>{warehouse && <button className="btn btn-secondary" onClick={() => setEditor({ warehouse })}>Sửa thông tin kho</button>}</div>
    {editor && <div className="return-callout"><RecordForm key={editor.warehouse?.id ?? 'new'} token={token} createScope={editor.warehouse ? null : 'warehouse'} fields={[{ name: 'name', label: 'Tên kho', value: editor.warehouse?.name, required: true, max: 100 }, { name: 'address', label: 'Địa chỉ kho', value: editor.warehouse?.address, max: 300 }, { name: 'position', label: 'Thứ tự phân bổ hàng', type: 'number', value: editor.warehouse?.position ?? 0, max: 10000 }, { name: 'active', label: 'Kho đang hoạt động', type: 'checkbox', value: editor.warehouse?.active ?? true }]} save={(data, signal, key) => platformSave(token, `/admin/warehouses${editor.warehouse ? `/${encodeURIComponent(editor.warehouse.id)}` : ''}`, editor.warehouse ? 'PUT' : 'POST', { name: formText(data, 'name'), address: formText(data, 'address'), position: formNumber(data, 'position'), active: data.has('active') }, signal, key)} saved={() => { setEditor(null); reload(); }} /><button className="btn btn-secondary" onClick={() => setEditor(null)}>Đóng thông tin kho</button></div>}
    {warehouse && <WarehouseStock key={`${warehouse.id}:${warehouse.active}`} token={token} warehouse={warehouse} warehouses={result.data} />}
  </section>;
}
