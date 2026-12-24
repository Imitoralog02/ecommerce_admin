import { useMemo, useState } from 'react';
import { Edit3, FolderTree, Plus, Trash2 } from 'lucide-react';
import { useAdmin } from '../context/adminStore';
import type { Category } from '../types/ecommerce';
import { Modal } from '../components/ui/Modal';
import { ART_PRESET_KEYS } from '../utils/artPresets';
import { ProductThumb } from '../utils/productArt';

export function CategoriesPage() {
  const {
    categories,
    products,
    saveCategory,
    deleteCategory,
    toggleCategoryVisibility,
    pushToast,
  } = useAdmin();

  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<Category>({
    id: '',
    name: '',
    slug: '',
    parentId: null,
    iconKey: 'shirt',
    color: '#4F46E5',
    displayOrder: 1,
    visibleOnApp: true,
    description: '',
  });

  const productCounts = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      map[p.categoryId] = (map[p.categoryId] ?? 0) + 1;
    });
    return map;
  }, [products]);

  const sortedCategories = [...categories].sort((a, b) => a.displayOrder - b.displayOrder);

  const openCreate = () => {
    setDraft({
      id: '',
      name: '',
      slug: '',
      parentId: null,
      iconKey: 'shirt',
      color: '#4F46E5',
      displayOrder: categories.length + 1,
      visibleOnApp: true,
      description: '',
    });
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setDraft({ ...cat });
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!draft.name.trim()) {
      pushToast('Vui lòng nhập tên danh mục', undefined, 'warning');
      return;
    }
    const slug =
      draft.slug.trim() ||
      draft.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    saveCategory({
      ...draft,
      id: draft.id || `cat-${Date.now()}`,
      name: draft.name.trim(),
      slug,
    });
    setModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Danh mục & Ngành hàng</h1>
          <p className="page-desc">
            Cấu trúc cây danh mục, thứ tự hiển thị và trạng thái xuất hiện trên trang chủ Mobile App.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={15} /> Thêm danh mục
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Thứ tự</th>
                <th>Danh mục</th>
                <th>Đường dẫn (Slug)</th>
                <th>Phân cấp</th>
                <th>Số sản phẩm</th>
                <th>Hiển thị trên App</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {sortedCategories.map((cat) => {
                const parent = categories.find((c) => c.id === cat.parentId);
                const count = productCounts[cat.id] ?? 0;
                return (
                  <tr key={cat.id}>
                    <td className="tabular" style={{ fontWeight: 700, width: 80 }}>
                      #{cat.displayOrder}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <ProductThumb artKey={cat.iconKey} size={40} radius={10} />
                        <div>
                          <div style={{ fontWeight: 700 }}>{cat.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {cat.description}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="mono" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        /{cat.slug}
                      </span>
                    </td>
                    <td>
                      {parent ? (
                        <span className="badge badge-info">
                          <FolderTree size={12} /> Con của {parent.name}
                        </span>
                      ) : (
                        <span className="badge badge-neutral">Danh mục gốc</span>
                      )}
                    </td>
                    <td className="tabular" style={{ fontWeight: 700 }}>
                      {count} SKU
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button
                          type="button"
                          className={`switch-btn ${cat.visibleOnApp ? 'on' : ''}`}
                          onClick={() => toggleCategoryVisibility(cat.id)}
                          aria-label="Bật tắt hiển thị danh mục"
                        >
                          <span className="switch-thumb" />
                        </button>
                        <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                          {cat.visibleOnApp ? 'Đang hiện' : 'Đang ẩn'}
                        </span>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 32, height: 32 }}
                          onClick={() => openEdit(cat)}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 32, height: 32, color: 'var(--danger)' }}
                          onClick={() => {
                            if (count > 0) {
                              pushToast(
                                'Không thể xóa danh mục đang có sản phẩm',
                                `Còn ${count} sản phẩm thuộc danh mục này`,
                                'warning'
                              );
                              return;
                            }
                            deleteCategory(cat.id);
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={draft.id ? 'Chỉnh sửa danh mục' : 'Tạo danh mục mới'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Hủy
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              Lưu danh mục
            </button>
          </>
        }
      >
        <div className="form-field">
          <label className="form-label">Biểu tượng ngành hàng</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {ART_PRESET_KEYS.slice(0, 10).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setDraft({ ...draft, iconKey: k })}
                style={{
                  padding: 2,
                  borderRadius: 10,
                  border: draft.iconKey === k ? '2px solid var(--brand)' : '2px solid transparent',
                  background: 'transparent',
                }}
              >
                <ProductThumb artKey={k} size={32} radius={8} />
              </button>
            ))}
          </div>
        </div>

        <div className="grid-2">
          <div className="form-field">
            <label className="form-label">Tên danh mục *</label>
            <input
              className="input"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="VD: Thiết bị âm thanh..."
            />
          </div>
          <div className="form-field">
            <label className="form-label">Slug (tự tạo nếu bỏ trống)</label>
            <input
              className="input mono"
              value={draft.slug}
              onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
              placeholder="thiet-bi-am-thanh"
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-field">
            <label className="form-label">Danh mục cha</label>
            <select
              className="select"
              value={draft.parentId ?? ''}
              onChange={(e) => setDraft({ ...draft, parentId: e.target.value || null })}
            >
              <option value="">Không (Danh mục gốc)</option>
              {categories
                .filter((c) => c.id !== draft.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Thứ tự hiển thị</label>
            <input
              type="number"
              min={1}
              className="input tabular"
              value={draft.displayOrder}
              onChange={(e) => setDraft({ ...draft, displayOrder: Number(e.target.value) || 1 })}
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label">Mô tả ngắn</label>
          <textarea
            rows={2}
            className="textarea"
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          />
        </div>
      </Modal>
    </div>
  );
}
