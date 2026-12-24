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
import { Badge } from '../ui/Badge';
import { EmptyResults, Pagination, RecordId, SearchField, WorkspaceMetrics } from './WorkspaceUi';
import { searchWarehouseStock } from '../../api/adminWarehouse';
import type { StockSearch, WarehouseStock as Stock } from '../../api/adminWarehouse';

interface Warehouse { id: string; name: string; address: string; position: number; active: boolean }
interface Movement { id: string; warehouse_name: string; title: string; size: string; color: string; kind: string; delta_available: number; available_after: number; actor_id: string | null; order_id: string | null; operation_key: string; reason: string | null; occurred_at: string }

function WarehouseHistory({ token, id }: { token: string; id: string }) {
  const [page, setPage] = useState(0);
  const load = useCallback((signal: AbortSignal) => platformGet<Movement[]>(token, `/admin/warehouses/movements?warehouseId=${encodeURIComponent(id)}&page=${page}`, signal), [token, id, page]);
  const { result, reload } = useAdminResource(load);
  return <section><h3>Nhật ký theo kho</h3>{result.state === 'loading' ? <p>Đang tải nhật ký kho…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <><div className="table-wrap workspace-table-scroll" tabIndex={0} aria-label="Bảng nhật ký kho"><table className="data-table workspace-stock-table"><thead><tr><th>Thời gian</th><th>Hàng</th><th>Nghiệp vụ</th><th>Thay đổi / Còn</th><th>Tham chiếu</th></tr></thead><tbody>{result.data.map(row => <tr key={row.id}><td>{formatDateTime(row.occurred_at)}</td><td>{row.title} · {row.size}/{row.color}</td><td>{row.kind}</td><td className="numeric"><strong className={row.delta_available < 0 ? 'workspace-negative' : 'workspace-positive'}>{row.delta_available > 0 ? '+' : ''}{row.delta_available}</strong><div className="workspace-secondary">Còn {row.available_after}</div></td><td>{row.reason}<RecordId value={row.operation_key} /><div className="workspace-secondary">{row.order_id ? <RecordId value={row.order_id} /> : `Người thao tác: ${row.actor_id ?? '—'}`}</div></td></tr>)}</tbody></table></div>{!result.data.length && <p>Chưa có biến động kho trong trang này.</p>}<div className="admin-inline"><button className="btn btn-secondary" disabled={!page} onClick={() => setPage(page - 1)}>Nhật ký kho trước</button><span>Trang {page + 1}</span><button className="btn btn-secondary" disabled={result.data.length < 100} onClick={() => setPage(page + 1)}>Nhật ký kho sau</button></div></>}</section>;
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
  const [revision, setRevision] = useState(0), [operation, setOperation] = useState<{ stock: Stock; transfer: boolean } | null>(null);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<StockSearch>({ page: 0, keyword: '', stockFilter: 'ALL' });
  const load = useCallback((signal: AbortSignal) => searchWarehouseStock(token, warehouse.id, search, signal), [token, warehouse.id, search]);
  const { result, reload } = useAdminResource(load);
  const reset = () => { setQuery(''); setSearch({ page: 0, keyword: '', stockFilter: 'ALL' }); setOperation(null); };
  return <section className="admin-list">
    <div className="admin-toolbar"><h3>Tồn tại {warehouse.name}</h3><button className="btn btn-secondary" onClick={() => { reload(); setOperation(null); setRevision(value => value + 1); }}>Tải lại kho</button></div>
    <form className="workspace-filters" onSubmit={event => { event.preventDefault(); setSearch(previous => ({ ...previous, page: 0, keyword: query.trim() })); setOperation(null); }}>
      <SearchField label="Tìm tồn kho" placeholder="Tên, mã sản phẩm, size hoặc màu…" value={query} onChange={setQuery} />
      <select className="select" aria-label="Lọc tồn kho" value={search.stockFilter} onChange={event => { setSearch({ page: 0, keyword: query.trim(), stockFilter: event.target.value as StockSearch['stockFilter'] }); setOperation(null); }}><option value="ALL">Tất cả tồn kho</option><option value="HELD">Có hàng đang giữ</option><option value="EMPTY">Hết khả dụng</option></select>
      <button className="btn btn-primary">Tìm tồn kho</button>{(query || search.keyword || search.stockFilter !== 'ALL') && <button className="btn btn-ghost" type="button" onClick={reset}>Xóa bộ lọc</button>}
    </form>
    <p className="workspace-secondary">Tìm kiếm và bộ lọc áp dụng trên toàn bộ dữ liệu trong kho đang chọn.{search.keyword && <> Từ khóa: <strong>{search.keyword}</strong>.</>}</p>
    {result.state === 'loading' ? <p role="status">Đang tìm tồn kho…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <>
      <WorkspaceMetrics items={[
        { label: 'Biến thể', value: result.data.summary.variants, hint: 'Toàn bộ kết quả khớp bộ lọc' },
        { label: 'Hàng khả dụng', value: result.data.summary.available, hint: 'Tổng số lượng trong kết quả', tone: 'success' },
        { label: 'Đang giữ cho đơn', value: result.data.summary.held, hint: 'Tổng số lượng trong kết quả', tone: 'warning' },
        { label: 'Hết khả dụng', value: result.data.summary.empty, hint: 'Số biến thể trong kết quả' },
      ]} />
      <div className="table-wrap workspace-table-scroll" tabIndex={0} aria-label="Bảng tồn kho"><table className="data-table workspace-stock-table"><thead><tr><th>Sản phẩm</th><th>Size / Màu</th><th className="numeric">Khả dụng</th><th className="numeric">Đang giữ</th><th>Nghiệp vụ</th></tr></thead><tbody>{result.data.content.map(row => <tr key={row.variant_id}><td><strong>{row.title}</strong><div className="workspace-secondary">{row.piece_number}</div></td><td><Badge>{row.size}</Badge><div className="workspace-secondary">{row.color}</div></td><td className="numeric"><Badge tone={row.available === 0 ? 'danger' : 'success'}>{row.available}</Badge></td><td className="numeric"><Badge tone={row.held > 0 ? 'warning' : 'neutral'}>{row.held}</Badge></td><td><div className="workspace-row-actions"><button className="btn btn-secondary" disabled={!warehouse.active} onClick={() => setOperation({ stock: row, transfer: false })}>Nhập / giảm tại kho</button><button className="btn btn-ghost" disabled={!warehouse.active || !row.available || !warehouses.some(w => w.active && w.id !== warehouse.id)} onClick={() => setOperation({ stock: row, transfer: true })}>Chuyển kho</button></div></td></tr>)}</tbody></table></div>
      {!result.data.content.length && <EmptyResults description="Không có biến thể phù hợp trong kho. Thử tên, mã hàng hoặc trạng thái khác." reset={search.keyword || search.stockFilter !== 'ALL' ? reset : undefined} />}
      <Pagination page={search.page} totalPages={result.data.totalPages} onChange={page => { setSearch(previous => ({ ...previous, page })); setOperation(null); }} summary={'Hiển thị ' + result.data.content.length + ' / ' + result.data.totalElements + ' biến thể khớp bộ lọc'} />
    </>}
    {operation && <MovementForm key={warehouse.id + ':' + operation.stock.variant_id + ':' + operation.transfer} token={token} warehouse={warehouse} warehouses={warehouses} stock={operation.stock} transfer={operation.transfer} close={() => setOperation(null)} done={() => { setOperation(null); reload(); setRevision(value => value + 1); }} />}
    <details className="workspace-history"><summary>Nhật ký nhập xuất & đối soát</summary><div><WarehouseHistory key={revision} token={token} id={warehouse.id} /></div></details>
  </section>;
}

export function WarehousePanel({ token }: { token: string }) {
  const load = useCallback((signal: AbortSignal) => platformGet<Warehouse[]>(token, '/admin/warehouses', signal), [token]);
  const { result, reload } = useAdminResource(load);
  const [selected, setSelected] = useState('default'), [editor, setEditor] = useState<{ warehouse: Warehouse | null } | null>(null);
  if (result.state === 'loading') return <p>Đang tải danh sách kho…</p>;
  if (result.state === 'error') return <ResourceError error={result.error} reload={reload} />;
  const warehouse = result.data.find(row => row.id === selected) ?? result.data[0];
  return <section className="card admin-card admin-list"><h2>Kho hàng</h2><p>Chọn kho để đối chiếu tồn và hàng đang giữ. Mở nhật ký bên dưới khi cần truy vết biến động.</p><div className="admin-inline"><label className="form-field">Kho quản lý<select className="select" value={warehouse?.id ?? ''} onChange={e => { setSelected(e.target.value); setEditor(null); }}>{result.data.map(row => <option key={row.id} value={row.id}>{row.name}{!row.active && ' · Ngừng hoạt động'}</option>)}</select></label><button className="btn btn-primary" onClick={() => setEditor({ warehouse: null })}>Thêm kho</button>{warehouse && <button className="btn btn-secondary" onClick={() => setEditor({ warehouse })}>Sửa thông tin kho</button>}</div>
    {editor && <div className="return-callout"><RecordForm key={editor.warehouse?.id ?? 'new'} token={token} createScope={editor.warehouse ? null : 'warehouse'} fields={[{ name: 'name', label: 'Tên kho', value: editor.warehouse?.name, required: true, max: 100 }, { name: 'address', label: 'Địa chỉ kho', value: editor.warehouse?.address, max: 300 }, { name: 'position', label: 'Thứ tự phân bổ hàng', type: 'number', value: editor.warehouse?.position ?? 0, max: 10000 }, { name: 'active', label: 'Kho đang hoạt động', type: 'checkbox', value: editor.warehouse?.active ?? true }]} save={(data, signal, key) => platformSave(token, `/admin/warehouses${editor.warehouse ? `/${encodeURIComponent(editor.warehouse.id)}` : ''}`, editor.warehouse ? 'PUT' : 'POST', { name: formText(data, 'name'), address: formText(data, 'address'), position: formNumber(data, 'position'), active: data.has('active') }, signal, key)} saved={() => { setEditor(null); reload(); }} /><button className="btn btn-secondary" onClick={() => setEditor(null)}>Đóng thông tin kho</button></div>}
    {warehouse && <WarehouseStock key={`${warehouse.id}:${warehouse.active}`} token={token} warehouse={warehouse} warehouses={result.data} />}
  </section>;
}
