import { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useAdmin } from '../context/adminStore';
import type { Product, ProductStatus, ProductVariant } from '../types/ecommerce';
import { ProductStatusBadge } from '../components/ui/Badge';
import { Drawer } from '../components/ui/Drawer';
import { Modal } from '../components/ui/Modal';
import { exportToCSV, formatVND } from '../utils/format';
import { ART_PRESET_KEYS } from '../utils/artPresets';
import { ProductThumb } from '../utils/productArt';

const EMPTY_PRODUCT = (defaultCategoryId: string): Product => ({
  id: '',
  name: '',
  sku: '',
  categoryId: defaultCategoryId,
  brand: '',
  price: 490000,
  compareAtPrice: undefined,
  stock: 20,
  warehouseStock: { hcm: 12, hn: 5, dn: 3 },
  soldCount: 0,
  rating: 5,
  reviewCount: 0,
  status: 'active',
  badge: undefined,
  artKey: 'shirt',
  imageUrl: '',
  description: '',
  variants: [{ id: `v-${Date.now()}`, label: 'Tiêu chuẩn', sku: 'SKU-STD', price: 490000, stock: 20 }],
  updatedAt: new Date().toISOString(),
});

export function ProductsPage() {
  const {
    products,
    categories,
    settings,
    saveProduct,
    deleteProduct,
    bulkUpdateProductStatus,
    bulkDeleteProducts,
    pushToast,
  } = useAdmin();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all');
  const [sortBy, setSortBy] = useState<'sold' | 'price_asc' | 'price_desc' | 'stock_asc'>('sold');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraft] = useState<Product>(() => EMPTY_PRODUCT(categories[0]?.id ?? 'cat-1'));
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const categoryNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
        );
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'stock_asc') return a.stock - b.stock;
      return b.soldCount - a.soldCount;
    });
  }, [products, categoryFilter, statusFilter, search, sortBy]);

  const activeCount = products.filter((p) => p.status === 'active').length;
  const lowStockCount = products.filter(
    (p) => p.stock > 0 && p.stock <= settings.lowStockThreshold
  ).length;
  const outCount = products.filter((p) => p.stock === 0 || p.status === 'out_of_stock').length;

  const openCreate = () => {
    setDraft(EMPTY_PRODUCT(categories[0]?.id ?? 'cat-1'));
    setDrawerOpen(true);
  };

  const openEdit = (p: Product) => {
    setDraft({
      ...p,
      warehouseStock: { ...p.warehouseStock },
      variants: p.variants.map((v) => ({ ...v })),
    });
    setDrawerOpen(true);
  };

  const handleSaveDraft = () => {
    if (!draft.name.trim() || !draft.sku.trim()) {
      pushToast('Vui lòng nhập Tên sản phẩm và Mã SKU', undefined, 'warning');
      return;
    }
    const finalProduct: Product = {
      ...draft,
      id: draft.id || `prd-${Date.now()}`,
      name: draft.name.trim(),
      sku: draft.sku.trim().toUpperCase(),
      brand: draft.brand.trim() || 'VelaCart Choice',
      updatedAt: new Date().toISOString(),
    };
    saveProduct(finalProduct);
    setDrawerOpen(false);
  };

  const addVariantRow = () => {
    const newVar: ProductVariant = {
      id: `var-${Date.now()}`,
      label: '',
      sku: `${draft.sku || 'SKU'}-V${draft.variants.length + 1}`,
      price: draft.price,
      stock: 5,
    };
    setDraft({ ...draft, variants: [...draft.variants, newVar] });
  };

  const updateVariantRow = (idx: number, patch: Partial<ProductVariant>) => {
    const next = draft.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v));
    setDraft({ ...draft, variants: next });
  };

  const removeVariantRow = (idx: number) => {
    setDraft({ ...draft, variants: draft.variants.filter((_, i) => i !== idx) });
  };

  const allSelected = filtered.length > 0 && filtered.every((p) => selectedIds.includes(p.id));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sản phẩm & Biến thể</h1>
          <p className="page-desc">
            Quản lý toàn bộ danh mục sản phẩm hiển thị trên ứng dụng VelaCart, giá bán, biến thể và tồn kho.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              exportToCSV(
                'san-pham-velacart.csv',
                ['SKU', 'Tên sản phẩm', 'Thương hiệu', 'Danh mục', 'Giá bán', 'Tồn kho', 'Đã bán', 'Trạng thái'],
                filtered.map((p) => [
                  p.sku,
                  p.name,
                  p.brand,
                  categoryNameMap[p.categoryId] ?? '',
                  p.price,
                  p.stock,
                  p.soldCount,
                  p.status,
                ])
              );
              pushToast('Đã xuất danh sách sản phẩm CSV', undefined, 'success');
            }}
          >
            <Download size={15} /> Xuất CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={15} /> Thêm sản phẩm
          </button>
        </div>
      </div>

      {/* Mini Summary Strip */}
      <div className="kpi-grid">
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>Tổng số SKU</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
            {products.length}
          </div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>Đang mở bán</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 800, color: 'var(--success)', marginTop: 4 }}>
            {activeCount}
          </div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>
            Sắp hết hàng (≤ {settings.lowStockThreshold})
          </div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 800, color: 'var(--warning)', marginTop: 4 }}>
            {lowStockCount}
          </div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>Hết hàng</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 800, color: 'var(--danger)', marginTop: 4 }}>
            {outCount}
          </div>
        </div>
      </div>

      {/* Filter & View Bar */}
      <div className="card">
        <div
          style={{
            padding: '14px 16px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, flexWrap: 'wrap' }}>
            <div className="input-with-icon" style={{ minWidth: 230, flex: 1, maxWidth: 320 }}>
              <Search size={15} />
              <input
                className="input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên sản phẩm, SKU, thương hiệu..."
              />
            </div>

            <select
              className="select"
              style={{ width: 'auto', minWidth: 165 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">Tất cả danh mục</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 'auto', minWidth: 145 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ProductStatus)}
            >
              <option value="all">Mọi trạng thái</option>
              <option value="active">Đang bán</option>
              <option value="draft">Bản nháp</option>
              <option value="out_of_stock">Hết hàng</option>
              <option value="archived">Ngừng bán</option>
            </select>

            <select
              className="select"
              style={{ width: 'auto', minWidth: 150 }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            >
              <option value="sold">Bán chạy nhất</option>
              <option value="stock_asc">Tồn kho thấp nhất</option>
              <option value="price_asc">Giá: Thấp → Cao</option>
              <option value="price_desc">Giá: Cao → Thấp</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                display: 'inline-flex',
                background: 'var(--bg-subtle)',
                padding: 3,
                borderRadius: 9,
              }}
            >
              <button
                type="button"
                className={`btn btn-xs ${viewMode === 'table' ? 'btn-secondary' : 'btn-ghost'}`}
                onClick={() => setViewMode('table')}
                title="Dạng bảng"
              >
                <List size={15} />
              </button>
              <button
                type="button"
                className={`btn btn-xs ${viewMode === 'grid' ? 'btn-secondary' : 'btn-ghost'}`}
                onClick={() => setViewMode('grid')}
                title="Dạng lưới"
              >
                <LayoutGrid size={15} />
              </button>
            </div>
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div
            style={{
              padding: '10px 16px',
              background: 'var(--brand-soft)',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--brand-text)' }}>
              Đang chọn {selectedIds.length} sản phẩm
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => {
                  bulkUpdateProductStatus(selectedIds, 'active');
                  setSelectedIds([]);
                }}
              >
                Mở bán hàng loạt
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => {
                  bulkUpdateProductStatus(selectedIds, 'draft');
                  setSelectedIds([]);
                }}
              >
                Chuyển Bản nháp
              </button>
              <button
                type="button"
                className="btn btn-danger-soft btn-xs"
                onClick={() => {
                  bulkDeleteProducts(selectedIds);
                  setSelectedIds([]);
                }}
              >
                Xóa đã chọn
              </button>
            </div>
          </div>
        )}

        {viewMode === 'table' ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 42 }}>
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={() =>
                        setSelectedIds(allSelected ? [] : filtered.map((p) => p.id))
                      }
                    />
                  </th>
                  <th>Sản phẩm</th>
                  <th>Danh mục</th>
                  <th>Giá bán</th>
                  <th>Tồn kho</th>
                  <th>Đã bán & Đánh giá</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id]
                          )
                        }
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <ProductThumb artKey={p.artKey} imageUrl={p.imageUrl} size={44} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span>{p.name}</span>
                            {p.badge && (
                              <span className="badge badge-purple" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                                {p.badge}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            <span className="mono">{p.sku}</span> • {p.brand} • {p.variants.length} biến thể
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontSize: 13 }}>{categoryNameMap[p.categoryId] ?? '—'}</td>
                    <td>
                      <div className="tabular" style={{ fontWeight: 700 }}>
                        {formatVND(p.price)}
                      </div>
                      {p.compareAtPrice && p.compareAtPrice > p.price && (
                        <div
                          className="tabular"
                          style={{ fontSize: 11.5, color: 'var(--text-faint)', textDecoration: 'line-through' }}
                        >
                          {formatVND(p.compareAtPrice)}
                        </div>
                      )}
                    </td>
                    <td>
                      <div
                        className="tabular"
                        style={{
                          fontWeight: 700,
                          color:
                            p.stock === 0
                              ? 'var(--danger)'
                              : p.stock <= settings.lowStockThreshold
                                ? 'var(--warning)'
                                : 'var(--text-primary)',
                        }}
                      >
                        {p.stock} sp
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        HCM {p.warehouseStock.hcm} • HN {p.warehouseStock.hn}
                      </div>
                    </td>
                    <td>
                      <div className="tabular" style={{ fontWeight: 600 }}>
                        {p.soldCount} đã bán
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)' }}>
                        <Star size={12} fill="#F59E0B" stroke="#F59E0B" />
                        <span>{p.rating}</span>
                        <span>({p.reviewCount})</span>
                      </div>
                    </td>
                    <td>
                      <ProductStatusBadge status={p.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 32, height: 32 }}
                          onClick={() => openEdit(p)}
                          title="Chỉnh sửa sản phẩm"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 32, height: 32, color: 'var(--danger)' }}
                          onClick={() => setDeleteTarget(p)}
                          title="Xóa sản phẩm"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                      Không có sản phẩm nào phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            style={{
              padding: 18,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 16,
            }}
          >
            {filtered.map((p) => (
              <div
                key={p.id}
                className="card"
                style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <ProductThumb artKey={p.artKey} imageUrl={p.imageUrl} size={54} radius={12} />
                  <ProductStatusBadge status={p.status} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, lineHeight: 1.35 }}>{p.name}</div>
                  <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>
                    {p.sku} • {p.brand}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <span className="tabular" style={{ fontWeight: 800, fontSize: 16, color: 'var(--brand-text)' }}>
                    {formatVND(p.price)}
                  </span>
                  <span className="tabular" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    Tồn: <strong>{p.stock}</strong>
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => openEdit(p)}
                  >
                    <Edit3 size={14} /> Chỉnh sửa
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-soft btn-sm"
                    onClick={() => setDeleteTarget(p)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Product Slide-Over Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={draft.id ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
        subtitle="Đồng bộ trực tiếp lên App iOS, Android và kho hàng"
        wide
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setDrawerOpen(false)}>
              Hủy
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSaveDraft}>
              Lưu sản phẩm
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <ProductThumb artKey={draft.artKey} imageUrl={draft.imageUrl} size={64} radius={14} />
          <div style={{ flex: 1 }}>
            <div className="form-label" style={{ marginBottom: 6 }}>
              Biểu tượng đại diện nhanh hoặc dán link ảnh
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {ART_PRESET_KEYS.slice(0, 8).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDraft({ ...draft, artKey: k })}
                  style={{
                    padding: 2,
                    borderRadius: 10,
                    border: draft.artKey === k ? '2px solid var(--brand)' : '2px solid transparent',
                    background: 'transparent',
                  }}
                >
                  <ProductThumb artKey={k} size={28} radius={7} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="form-field">
          <label className="form-label">URL Ảnh sản phẩm (tùy chọn)</label>
          <input
            className="input"
            value={draft.imageUrl ?? ''}
            onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
            placeholder="https://example.com/product.jpg (để trống nếu dùng icon minh họa)"
          />
        </div>

        <div className="form-field">
          <label className="form-label">Tên sản phẩm *</label>
          <input
            className="input"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder="VD: Tai nghe Sony WH-1000XM5..."
          />
        </div>

        <div className="grid-3">
          <div className="form-field">
            <label className="form-label">Mã SKU *</label>
            <input
              className="input mono"
              value={draft.sku}
              onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
              placeholder="VC-AUD-015"
            />
          </div>
          <div className="form-field">
            <label className="form-label">Thương hiệu</label>
            <input
              className="input"
              value={draft.brand}
              onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
              placeholder="Sony, Nike, VelaSport..."
            />
          </div>
          <div className="form-field">
            <label className="form-label">Danh mục</label>
            <select
              className="select"
              value={draft.categoryId}
              onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid-3">
          <div className="form-field">
            <label className="form-label">Giá bán (₫)</label>
            <input
              type="number"
              className="input tabular"
              value={draft.price}
              onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Giá gốc gạch ngang (₫)</label>
            <input
              type="number"
              className="input tabular"
              value={draft.compareAtPrice ?? ''}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  compareAtPrice: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              placeholder="Tùy chọn"
            />
          </div>
          <div className="form-field">
            <label className="form-label">Trạng thái</label>
            <select
              className="select"
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value as ProductStatus })}
            >
              <option value="active">Đang bán</option>
              <option value="draft">Bản nháp</option>
              <option value="out_of_stock">Hết hàng</option>
              <option value="archived">Ngừng bán</option>
            </select>
          </div>
        </div>

        <div className="grid-3">
          <div className="form-field">
            <label className="form-label">Tồn Kho TP.HCM</label>
            <input
              type="number"
              min={0}
              className="input tabular"
              value={draft.warehouseStock.hcm}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  warehouseStock: { ...draft.warehouseStock, hcm: Math.max(0, Number(e.target.value) || 0) },
                })
              }
            />
          </div>
          <div className="form-field">
            <label className="form-label">Tồn Kho Hà Nội</label>
            <input
              type="number"
              min={0}
              className="input tabular"
              value={draft.warehouseStock.hn}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  warehouseStock: { ...draft.warehouseStock, hn: Math.max(0, Number(e.target.value) || 0) },
                })
              }
            />
          </div>
          <div className="form-field">
            <label className="form-label">Tồn Kho Đà Nẵng</label>
            <input
              type="number"
              min={0}
              className="input tabular"
              value={draft.warehouseStock.dn}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  warehouseStock: { ...draft.warehouseStock, dn: Math.max(0, Number(e.target.value) || 0) },
                })
              }
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label">Mô tả hiển thị trên Mobile App</label>
          <textarea
            rows={3}
            className="textarea"
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            placeholder="Điểm nổi bật, thông số kỹ thuật, chính sách bảo hành..."
          />
        </div>

        {/* Dynamic Variants */}
        <div className="card" style={{ padding: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontWeight: 700, fontSize: 13.5 }}>
              Biến thể sản phẩm ({draft.variants.length})
            </span>
            <button type="button" className="btn btn-secondary btn-xs" onClick={addVariantRow}>
              <Plus size={13} /> Thêm biến thể
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {draft.variants.map((v, idx) => (
              <div
                key={v.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.3fr 1fr 0.9fr 0.6fr auto',
                  gap: 8,
                  alignItems: 'center',
                }}
              >
                <input
                  className="input"
                  value={v.label}
                  onChange={(e) => updateVariantRow(idx, { label: e.target.value })}
                  placeholder="Màu / Size"
                />
                <input
                  className="input mono"
                  value={v.sku}
                  onChange={(e) => updateVariantRow(idx, { sku: e.target.value })}
                  placeholder="SKU"
                />
                <input
                  type="number"
                  className="input tabular"
                  value={v.price}
                  onChange={(e) => updateVariantRow(idx, { price: Number(e.target.value) || 0 })}
                />
                <input
                  type="number"
                  className="input tabular"
                  value={v.stock}
                  onChange={(e) => updateVariantRow(idx, { stock: Number(e.target.value) || 0 })}
                />
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 32, height: 32, color: 'var(--danger)' }}
                  onClick={() => removeVariantRow(idx)}
                  disabled={draft.variants.length <= 1}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Drawer>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Xác nhận xóa sản phẩm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>
              Hủy
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (deleteTarget) {
                  deleteProduct(deleteTarget.id);
                  setDeleteTarget(null);
                }
              }}
            >
              Xóa vĩnh viễn
            </button>
          </>
        }
      >
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          Bạn có chắc chắn muốn xóa sản phẩm <strong>{deleteTarget?.name}</strong> (
          <span className="mono">{deleteTarget?.sku}</span>) khỏi hệ thống? Thao tác này sẽ ẩn sản phẩm
          trên ứng dụng Mobile ngay lập tức.
        </p>
      </Modal>
    </div>
  );
}
