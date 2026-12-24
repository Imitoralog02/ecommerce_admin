import { useCreationRequest } from '../hooks/useCreationRequest';
import { CreationStatus } from '../components/admin/CreationStatus';
import { CatalogImages } from '../components/admin/CatalogImages';
import { ConfirmAction } from '../components/admin/PlatformControls';
import { platformDelete, platformGet, platformSave } from '../api/adminPlatform';
import { useCallback, useState } from 'react';
import { getManagedProduct, listManagedProducts, saveManagedProduct } from '../api/adminManagement';
import type { ManagedProduct } from '../api/adminManagement';
import { AdminPage, ResourceError } from '../components/admin/AdminPage';
import { Modal } from '../components/ui/Modal';
import { useAdminResource } from '../hooks/useAdminResource';
import { useAdminMutation } from '../hooks/useAdminMutation';
import { productInput } from '../utils/adminForms';
import { formatVND } from '../utils/format';

function ProductForm({ token, product, close, saved, lock }: { token: string; product: ManagedProduct | null; close: () => void; saved: () => void; lock: (busy: boolean) => void }) {
  const [colors, setColors] = useState(product ? product.colorNames.map((name, i) => ({ name, code: product.availableColors[i] ?? '' })) : [{ name: '', code: '#000000' }]);
  const action = useAdminMutation(lock);
  const creation = useCreationRequest(token, product ? null : 'product');
  const done = () => { creation.complete(); saved(); };
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try { const input = productInput(event.currentTarget, product, colors); void action.run(signal => saveManagedProduct(token, product?.id ?? null, input, signal, creation.key()), done); }
    catch (failure) { action.setError(failure instanceof Error ? failure.message : 'Vui lòng kiểm tra sản phẩm.'); }
  }
  return <form className="admin-form" onSubmit={submit}><CreationStatus request={creation} done={saved} />{action.error && <p className="return-error" role="alert">{action.error}</p>}
    {action.uncertain && <p role="alert">Chưa xác định kết quả tạo. Đóng và tải lại danh sách để kiểm tra trước khi tạo tiếp.</p>}
    <fieldset disabled={action.busy || action.uncertain || creation.blocked}>
      <div className="admin-grid">{([['pieceNumber', 'Mã sản phẩm'], ['title', 'Tên sản phẩm'], ['brand', 'Thương hiệu'], ['category', 'Danh mục'], ['subCategory', 'Nhóm phụ']] as const).map(([name, label]) => <label className="form-field" key={name}>{label}<input className="input" name={name} required={name !== 'subCategory'} defaultValue={product?.[name] ?? (name === 'brand' ? 'NÉORA' : '')} /></label>)}</div>
      <div className="admin-grid"><label className="form-field">Giá bán (VND)<input className="input" name="price" inputMode="numeric" required defaultValue={product?.price ?? ''} /></label><label className="form-field">Giá gốc (VND)<input className="input" name="originalPrice" inputMode="numeric" defaultValue={product?.originalPrice ?? ''} /></label></div>
      <label className="form-field">Các size (ngăn bằng dấu phẩy)<input className="input" name="sizes" required defaultValue={product?.availableSizes.join(', ') ?? 'S, M, L'} /></label>
      <h3>Màu sản phẩm</h3>{colors.map((color, index) => <div className="admin-inline" key={index}><label className="form-field">Tên màu {index + 1}<input className="input" required value={color.name} onChange={e => setColors(rows => rows.map((r, i) => i === index ? { ...r, name: e.target.value } : r))} /></label><label className="form-field">Mã màu {index + 1}<input className="input" required value={color.code} onChange={e => setColors(rows => rows.map((r, i) => i === index ? { ...r, code: e.target.value } : r))} /></label><button className="btn btn-secondary" type="button" disabled={colors.length === 1} onClick={() => setColors(rows => rows.filter((_, i) => i !== index))}>Bỏ màu {index + 1}</button></div>)}
      <button className="btn btn-secondary" type="button" onClick={() => setColors(rows => [...rows, { name: '', code: '#000000' }])}>Thêm màu</button>
      {([['composition', 'Chất liệu'], ['description', 'Mô tả']] as const).map(([name, label]) => <label className="form-field" key={name}>{label}<textarea className="textarea" name={name} rows={3} defaultValue={product?.[name] ?? ''} /></label>)}
      <label className="form-field">Ảnh công khai / asset<input className="input" name="imagePath" defaultValue={product?.imagePath ?? ''} placeholder="https://... hoặc assets/..." /></label>
      <p className="return-muted">Chỉ gắn ảnh đã có đường dẫn công khai hoặc asset của app. Upload và sắp xếp ảnh qua nút “Ảnh sản phẩm” trong danh sách.</p>
      <div className="admin-grid"><label className="form-field">Kiểu ảnh<input className="input" name="imageType" defaultValue={product?.imageType ?? ''} /></label><label className="form-field">Nhãn<input className="input" name="tag" defaultValue={product?.tag ?? ''} /></label></div>
      <label><input type="checkbox" name="heroPiece" defaultChecked={product?.heroPiece ?? false} /> Sản phẩm nổi bật</label>
      <label><input type="checkbox" name="active" defaultChecked={product?.active ?? false} disabled={!product} /> Mở bán</label>
      <p className="return-callout">Sản phẩm mới được tạo ở trạng thái nháp. Thêm biến thể, tồn kho và ảnh trước khi mở bán. Backend kiểm tra điều kiện mở bán.</p>
      <div className="admin-inline"><button className="btn btn-primary">{action.busy ? 'Đang lưu…' : 'Lưu sản phẩm'}</button><button type="button" className="btn btn-secondary" onClick={close}>Đóng</button></div>
    </fieldset>
  </form>;
}
function ProductEditor({ token, id, close, saved, lock }: { token: string; id: string | null; close: () => void; saved: () => void; lock: (busy: boolean) => void }) {
  const load = useCallback((signal: AbortSignal) => id ? getManagedProduct(token, id, signal) : Promise.resolve(null), [token, id]);
  const { result, reload } = useAdminResource(load);
  return result.state === 'loading' ? <p role="status">Đang tải sản phẩm…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <ProductForm token={token} product={result.data} close={close} saved={saved} lock={lock} />;
}
function Products({ token }: { token: string }) {
  const load = useCallback((signal: AbortSignal) => listManagedProducts(token, signal), [token]); const { result, reload } = useAdminResource(load);
  const [editor, setEditor] = useState<{ id: string | null } | null>(null), [query, setQuery] = useState('');
  const [locked, setLocked] = useState(false), [images, setImages] = useState<string | null>(null), [archiveView, setArchiveView] = useState(false);
  return <><div className="admin-toolbar"><input className="input" aria-label="Tìm sản phẩm quản trị" placeholder="Tên, mã hoặc danh mục" value={query} onChange={e => setQuery(e.target.value)} /><div className="admin-inline"><button className="btn btn-secondary" onClick={reload}>Tải lại</button><button className="btn btn-primary" onClick={() => setEditor({ id: null })}>Tạo sản phẩm nháp</button></div></div>
    {result.state === 'loading' ? <p role="status">Đang tải sản phẩm…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <div className="card table-wrap"><table className="data-table"><thead><tr><th>Mã / sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{result.data.filter(p => `${p.title} ${p.pieceNumber} ${p.category}`.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi'))).map(p => <tr key={p.id}><td><strong>{p.title}</strong><div>{p.pieceNumber} · {p.brand}</div></td><td>{p.category}</td><td>{formatVND(p.price)}</td><td>{p.active ? 'Đang mở bán' : 'Nháp / đã ẩn'}</td><td><button className="btn btn-secondary" onClick={() => setEditor({ id: p.id })}>Sửa sản phẩm</button><button className="btn btn-secondary" onClick={() => setImages(p.id)}>Ảnh sản phẩm</button>{!p.active && <ConfirmAction label="Lưu trữ sản phẩm" explanation="Gỡ sản phẩm khỏi catalog quản trị chính. Giữ dữ liệu lịch sử và có thể khôi phục về nháp." action={signal => platformDelete(token, '/admin/products/' + encodeURIComponent(p.id), signal)} done={reload} />}</td></tr>)}</tbody></table>{result.data.length === 0 && <p className="admin-card">Chưa có sản phẩm.</p>}</div>}
    <button className="btn btn-secondary" onClick={() => setArchiveView(value => !value)}>Thùng lưu trữ sản phẩm</button>{archiveView && <ArchivedProducts token={token} saved={reload} />}
    <Modal open={images !== null} onClose={() => setImages(null)} title="Ảnh sản phẩm" large>{images && <CatalogImages key={images} token={token} productId={images} />}</Modal>
    <Modal open={editor !== null} onClose={() => setEditor(null)} closeDisabled={locked} title={editor?.id ? 'Sửa sản phẩm' : 'Tạo sản phẩm nháp'} large>{editor && <ProductEditor key={editor.id ?? 'new'} token={token} id={editor.id} lock={setLocked} close={() => setEditor(null)} saved={() => { setLocked(false); setEditor(null); reload(); }} />}</Modal>
  </>;
}
function ArchivedProducts({ token, saved }: { token: string; saved: () => void }) {
  const load = useCallback((signal: AbortSignal) => platformGet<{ id: string; title: string }[]>(token, '/admin/products/archived', signal), [token]); const { result, reload } = useAdminResource(load);
  return result.state === 'loading' ? <p>Đang tải thùng lưu trữ…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <section className="card admin-card"><h3>Sản phẩm lưu trữ</h3>{result.data.map(row => <div key={row.id}><p>{row.title}</p><ConfirmAction label="Khôi phục về nháp" explanation="Khôi phục sản phẩm, chưa tự mở bán." action={signal => platformSave(token, '/admin/products/' + encodeURIComponent(row.id) + '/restore', 'POST', {}, signal)} done={() => { reload(); saved(); }} /></div>)}</section>;
}
export function LiveProductsPage() { return <AdminPage title="Sản phẩm NÉORA" description="Quản lý toàn bộ sản phẩm, gồm cả nháp và sản phẩm đang ẩn.">{token => <Products token={token} />}</AdminPage>; }
