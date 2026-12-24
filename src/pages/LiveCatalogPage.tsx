import { useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { getAvailability, getCategories, getProducts } from '../api/catalog';
import type { Availability, CatalogCategory, CatalogPage, CatalogProduct } from '../api/catalog';
import { formatVND } from '../utils/format';

export function LiveCatalogPage({ section }: { section: 'products' | 'categories' }) {
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [result, setResult] = useState<CatalogPage | null>(null);
  const [keyword, setKeyword] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<CatalogProduct | null>(null);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [stock, setStock] = useState<Availability | null>(null);
  const [stockError, setStockError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getProducts({ page, size: 20, keyword: query, category }, controller.signal),
      getCategories(controller.signal),
    ]).then(([products, cats]) => {
      setResult(products);
      setCategories(cats);
      setError('');
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Không tải được catalog.');
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, query, category, revision]);

  useEffect(() => {
    if (!selected || !size || !color) return;
    const controller = new AbortController();
    getAvailability(selected.id, size, color, controller.signal)
      .then(setStock)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setStockError(failure instanceof Error ? failure.message : 'Không tải được tồn kho.');
      });
    return () => controller.abort();
  }, [selected, size, color]);

  function openProduct(product: CatalogProduct) {
    setSelected(product);
    setSize(product.availableSizes?.[0] || '');
    setColor(product.colorNames?.[0] || '');
    setStock(null);
    setStockError('');
  }

  return <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
    <div className="page-header">
      <div>
        <h1 className="page-title">{section === 'products' ? 'Sản phẩm NÉORA' : 'Danh mục NÉORA'}</h1>
        <p className="page-desc">Dữ liệu trực tiếp từ catalog-service qua API Gateway. Danh mục được tổng hợp từ sản phẩm đang mở bán.</p>
      </div>
      <button className="btn btn-secondary" type="button" onClick={() => { setLoading(true); setRevision(value => value + 1); }}><RefreshCw size={15} /> Tải lại</button>
    </div>
    <div className="card" style={{ padding: 16, color: 'var(--text-muted)', fontSize: 13 }}>
      Danh mục được tổng hợp từ sản phẩm đang mở bán. Sửa danh mục trong sản phẩm ở mục Sản phẩm; backend chưa có API CRUD danh mục riêng.
    </div>
    {error && <div className="card" role="alert" style={{ padding: 16, color: 'var(--danger)' }}>{error}</div>}
    {section === 'categories' ? <div className="card"><div className="table-wrap"><table className="data-table"><thead><tr><th>Danh mục</th><th>Sản phẩm đang mở bán</th></tr></thead><tbody>
      {categories.map(cat => <tr key={cat.name}><td>{cat.name}</td><td className="tabular">{cat.productCount}</td></tr>)}
      {!loading && categories.length === 0 && <tr><td colSpan={2}>Chưa có danh mục.</td></tr>}
    </tbody></table></div></div> : <>
      <form className="card" style={{ padding: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }} onSubmit={event => { event.preventDefault(); setLoading(true); setPage(0); setQuery(keyword.trim()); }}>
        <div className="input-with-icon" style={{ flex: 1, minWidth: 220 }}><Search size={15} /><input value={keyword} onChange={event => setKeyword(event.target.value)} placeholder="Tìm tên hoặc thương hiệu" /></div>
        <select value={category} onChange={event => { setLoading(true); setCategory(event.target.value); setPage(0); }}><option value="">Tất cả danh mục</option>{categories.map(cat => <option key={cat.name} value={cat.name}>{cat.name}</option>)}</select>
        <button className="btn btn-primary" type="submit">Tìm kiếm</button>
      </form>
      <div className="card"><div className="table-wrap"><table className="data-table"><thead><tr><th>Mã</th><th>Sản phẩm</th><th>Danh mục</th><th>Giá bán</th><th>Đã bán</th><th>Chi tiết</th></tr></thead><tbody>
        {result?.content.map(product => <tr key={product.id}><td>{product.pieceNumber}</td><td><strong>{product.title}</strong><div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{product.brand}</div></td><td>{product.category}</td><td className="tabular">{formatVND(product.price)}</td><td className="tabular">{product.soldCount}</td><td><button className="btn btn-secondary btn-sm" type="button" onClick={() => openProduct(product)}>Xem tồn kho</button></td></tr>)}
        {!loading && !error && result?.content.length === 0 && <tr><td colSpan={6}>Không có sản phẩm phù hợp.</td></tr>}
      </tbody></table></div></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span>{loading ? 'Đang tải…' : `${result?.totalElements ?? 0} sản phẩm`}</span><div style={{ display: 'flex', gap: 8 }}><button className="btn btn-secondary btn-sm" type="button" disabled={page === 0 || loading} onClick={() => { setLoading(true); setPage(value => value - 1); }}>Trước</button><span style={{ padding: 6 }}>{page + 1} / {Math.max(1, result?.totalPages ?? 1)}</span><button className="btn btn-secondary btn-sm" type="button" disabled={loading || page + 1 >= (result?.totalPages ?? 0)} onClick={() => { setLoading(true); setPage(value => value + 1); }}>Sau</button></div></div>
    </>}
    {selected && <div className="card" style={{ padding: 18 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><strong>{selected.title}</strong><button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelected(null)}>Đóng</button></div><p>{selected.description}</p><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><label>Size <select value={size} onChange={event => { setSize(event.target.value); setStock(null); setStockError(''); }}>{selected.availableSizes?.map(value => <option key={value}>{value}</option>)}</select></label><label>Màu <select value={color} onChange={event => { setColor(event.target.value); setStock(null); setStockError(''); }}>{selected.colorNames?.map(value => <option key={value}>{value}</option>)}</select></label></div><p>{stock ? `Có thể bán: ${stock.available}` : stockError || 'Đang tải tồn kho…'}</p></div>}
  </div>;
}
