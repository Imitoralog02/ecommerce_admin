import { useCreationRequest } from '../hooks/useCreationRequest';
import { CreationStatus } from '../components/admin/CreationStatus';
import { WarehousePanel } from '../components/admin/WarehousePanel';
import { LowStockNotice } from '../components/admin/LowStockNotice';
import { useCallback, useState } from 'react';
import { adjustStock, createVariant, listManagedProducts, listStockMovements, listVariants, setVariantActive } from '../api/adminManagement';
import type { ManagedProduct, Variant } from '../api/adminManagement';
import { AdminPage, ResourceError } from '../components/admin/AdminPage';
import { Modal } from '../components/ui/Modal';
import { useAdminResource } from '../hooks/useAdminResource';
import { useAdminMutation } from '../hooks/useAdminMutation';
import { integer } from '../utils/adminForms';
import { formatDateTime } from '../utils/format';

function StockHistory({ token, id, revision }: { token: string; id: string; revision: number }) {
  const [page, setPage] = useState(0);
  return <HistoryPage key={`${page}:${revision}`} token={token} id={id} page={page} setPage={setPage} />;
}
function HistoryPage({ token, id, page, setPage }: { token: string; id: string; page: number; setPage: (page: number) => void }) {
  const load = useCallback((signal: AbortSignal) => listStockMovements(token, id, page, signal), [token, id, page]); const { result, reload } = useAdminResource(load);
  return <section><h3>Nhật ký biến động kho</h3>{result.state === 'loading' ? <p role="status">Đang tải nhật ký…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <><div className="card table-wrap"><table className="data-table"><thead><tr><th>Thời gian</th><th>Biến thể</th><th>Nghiệp vụ</th><th>Thay đổi khả dụng</th><th>Sau thao tác</th><th>Lý do</th></tr></thead><tbody>{result.data.map(m => <tr key={m.id}><td>{formatDateTime(m.occurredAt)}</td><td>{m.variantId}</td><td>{m.kind}</td><td>{m.deltaAvailable > 0 ? '+' : ''}{m.deltaAvailable}</td><td>{m.availableAfter}</td><td>{m.reason ?? '—'}<div className="return-muted">{m.operationKey}</div></td></tr>)}</tbody></table>{result.data.length === 0 && <p className="admin-card">Chưa có biến động trong trang này.</p>}</div><div className="admin-inline"><button className="btn btn-secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Trang trước nhật ký</button><span>Trang {page + 1}</span><button className="btn btn-secondary" disabled={result.data.length < 100} onClick={() => setPage(page + 1)}>Trang sau nhật ký</button></div></> }</section>;
}
function ProductInventory({ token, product }: { token: string; product: ManagedProduct }) {
  const load = useCallback((signal: AbortSignal) => listVariants(token, product.id, signal), [token, product.id]); const { result, reload } = useAdminResource(load);
  const [size, setSize] = useState(product.availableSizes[0] ?? ''), [color, setColor] = useState(product.colorNames[0] ?? '');
  const [selected, setSelected] = useState<Variant | null>(null), [delta, setDelta] = useState(''), [reason, setReason] = useState(''), [notice, setNotice] = useState(''), [revision, setRevision] = useState(0);
  const [review, setReview] = useState<{ size: string; color: string; delta: number; reason: string } | null>(null);
  const creation = useCreationRequest(token, 'stock-adjustment', product.id);
  const action = useAdminMutation();
  function updated() { reload(); setRevision(v => v + 1); }
  function prepare(event: React.FormEvent) {
    event.preventDefault(); if (!selected) return;
    try { const quantity = integer(delta, 'Điều chỉnh', -2147483648, 2147483647); if (!quantity || selected.available + quantity < 0 || selected.available + quantity > 2147483647) throw new Error('Số lượng sau điều chỉnh không hợp lệ.'); if (!reason.trim() || reason.trim().length > 300) throw new Error('Cần lý do từ 1 đến 300 ký tự.'); setReview({ size: selected.size, color: selected.color, delta: quantity, reason: reason.trim() }); action.setError(''); }
    catch (failure) { action.setError(failure instanceof Error ? failure.message : 'Vui lòng kiểm tra số lượng.'); }
  }
  function apply() {
    if (!review) return;
    void action.run(signal => adjustStock(token, product.id, review, creation.key()!, signal), response => { setReview(null); setSelected(null); setDelta(''); setReason(''); creation.complete(); setNotice(`Đã ghi nhận. Khả dụng hiện tại: ${response.available}`); updated(); });
  }
  return <><CreationStatus request={creation} done={updated} /><h2>{product.title}</h2><p className="return-muted">Tồn kho được quản lý theo size/màu. Tổng khả dụng gồm tất cả kho; điều chỉnh ở đây áp dụng Kho mặc định. Chọn phần Kho hàng bên trên để điều chỉnh tại kho khác.</p>{notice && <p className="return-success" role="status">{notice}</p>}{action.error && <p className="return-error" role="alert">{action.error}</p>}
    <fieldset disabled={action.busy || creation.blocked} className="admin-form"><div className="admin-inline"><label className="form-field">Size biến thể<select className="select" value={size} onChange={e => setSize(e.target.value)}>{product.availableSizes.map(s => <option key={s}>{s}</option>)}</select></label><label className="form-field">Màu biến thể<select className="select" value={color} onChange={e => setColor(e.target.value)}>{product.colorNames.map(c => <option key={c}>{c}</option>)}</select></label><button className="btn btn-secondary" disabled={!size || !color} onClick={() => void action.run(signal => createVariant(token, product.id, size, color, signal), () => { setNotice('Đã tạo hoặc tìm thấy biến thể.'); updated(); })}>Tạo biến thể</button><button className="btn btn-secondary" onClick={updated}>Tải lại tồn kho</button></div>
    {result.state === 'loading' ? <p role="status">Đang tải tồn kho…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <div className="card table-wrap"><table className="data-table"><thead><tr><th>Size</th><th>Màu</th><th>Khả dụng</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{result.data.map(v => <tr key={v.id}><td>{v.size}</td><td>{v.color}</td><td>{v.available}</td><td>{v.active ? 'Cho phép bán' : 'Đã ẩn'}</td><td><div className="admin-inline"><button className="btn btn-secondary" onClick={() => { setSelected(v); setDelta(''); setReason(''); action.setError(''); }}>Điều chỉnh kho {v.size}/{v.color}</button><button className="btn btn-secondary" onClick={() => void action.run(signal => setVariantActive(token, product.id, v.size, v.color, !v.active, signal), updated)}>{v.active ? 'Ẩn biến thể' : 'Hiện biến thể'}</button></div></td></tr>)}</tbody></table>{result.data.length === 0 && <p className="admin-card">Chưa có biến thể. Hãy tạo size/màu trước khi nhập kho.</p>}</div>}
    {selected && <form className="card admin-card admin-form" onSubmit={prepare}><h3>Điều chỉnh {selected.size} / {selected.color}</h3><label className="form-field">Số lượng thay đổi<input className="input" inputMode="numeric" required value={delta} onChange={e => setDelta(e.target.value)} /></label><label className="form-field">Lý do điều chỉnh<input className="input" maxLength={300} required value={reason} onChange={e => setReason(e.target.value)} /></label><button className="btn btn-primary">Xem lại điều chỉnh</button><p>Nhập số dương để nhập kho, số âm để giảm lượng khả dụng. Không ghi đè số hàng đang được giữ cho đơn.</p></form>}</fieldset>
    {result.state === 'ready' && <LowStockNotice key={revision} token={token} variants={result.data} />}
    <StockHistory key={product.id} token={token} id={product.id} revision={revision} />
    <Modal open={review !== null} onClose={() => { if (!action.busy) setReview(null); }} closeDisabled={action.busy} title="Xác nhận điều chỉnh kho" footer={<button className="btn btn-primary" disabled={action.busy || creation.blocked} onClick={apply}>{action.busy ? 'Đang ghi nhận…' : 'Ghi nhận điều chỉnh'}</button>}>{review && <p>{review.size} / {review.color}: {review.delta > 0 ? '+' : ''}{review.delta}. Lý do: {review.reason}</p>}{action.error && <p className="return-error" role="alert">{action.error}</p>}</Modal>
  </>;
}
function Inventory({ token }: { token: string }) {
  const load = useCallback((signal: AbortSignal) => listManagedProducts(token, signal), [token]); const { result, reload } = useAdminResource(load); const [id, setId] = useState('');
  if (result.state === 'loading') return <p role="status">Đang tải sản phẩm…</p>; if (result.state === 'error') return <ResourceError error={result.error} reload={reload} />;
  const product = result.data.find(p => p.id === id) ?? result.data[0];
  return <>{product ? <><label className="form-field">Sản phẩm quản lý kho<select className="select" value={product.id} onChange={e => setId(e.target.value)}>{result.data.map(p => <option key={p.id} value={p.id}>{p.pieceNumber} · {p.title}</option>)}</select></label><ProductInventory key={product.id} token={token} product={product} /></> : <p>Chưa có sản phẩm để quản lý kho.</p>}</>;
}
export function LiveInventoryPage() { return <AdminPage title="Quản lý kho NÉORA" description="Biến thể, khả dụng và nhật ký thay đổi từ backend.">{token => <><WarehousePanel token={token} /><Inventory token={token} /></>}</AdminPage>; }
