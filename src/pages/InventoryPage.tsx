import { useMemo, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, Boxes, Search, SlidersHorizontal } from 'lucide-react';
import { useAdmin } from '../context/adminStore';
import type { Product, StockLog } from '../types/ecommerce';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { formatDateTime } from '../utils/format';
import { ProductThumb } from '../utils/productArt';

export function InventoryPage() {
  const { products, stockLogs, settings, adjustStock } = useAdmin();
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [warehouse, setWarehouse] = useState<'hcm' | 'hn' | 'dn'>('hcm');
  const [adjustType, setAdjustType] = useState<StockLog['type']>('import');
  const [quantity, setQuantity] = useState(20);
  const [reason, setReason] = useState('Nhập lô hàng bổ sung');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (stockFilter === 'low' && (p.stock === 0 || p.stock > settings.lowStockThreshold)) return false;
      if (stockFilter === 'out' && p.stock > 0) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, stockFilter, search, settings.lowStockThreshold]);

  const totalUnits = products.reduce((acc, p) => acc + p.stock, 0);
  const totalHcm = products.reduce((acc, p) => acc + p.warehouseStock.hcm, 0);
  const totalHn = products.reduce((acc, p) => acc + p.warehouseStock.hn, 0);
  const totalDn = products.reduce((acc, p) => acc + p.warehouseStock.dn, 0);

  const handleConfirmAdjust = () => {
    if (!adjustProduct) return;
    const signedDelta = adjustType === 'import' ? Math.abs(quantity) : -Math.abs(quantity);
    adjustStock({
      productId: adjustProduct.id,
      warehouse,
      delta: signedDelta,
      type: adjustType,
      reason,
    });
    setAdjustProduct(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Kho hàng & Tồn kho</h1>
          <p className="page-desc">
            Giám sát phân bổ hàng hóa tại 3 kho vùng miền, cảnh báo hết hàng và nhật ký nhập/xuất kho.
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>Tổng tồn toàn hệ thống</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
            {totalUnits.toLocaleString('vi-VN')} sp
          </div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>Kho Tổng TP.HCM</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 800, color: 'var(--brand-text)', marginTop: 4 }}>
            {totalHcm.toLocaleString('vi-VN')} sp
          </div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>Kho Hà Nội</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 800, color: 'var(--info)', marginTop: 4 }}>
            {totalHn.toLocaleString('vi-VN')} sp
          </div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>Kho Đà Nẵng</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 800, color: 'var(--success)', marginTop: 4 }}>
            {totalDn.toLocaleString('vi-VN')} sp
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="card">
        <div
          style={{
            padding: '14px 16px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div className="input-with-icon" style={{ minWidth: 240, flex: 1, maxWidth: 360 }}>
            <Search size={15} />
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên sản phẩm hoặc SKU..."
            />
          </div>
          <div className="tabs-bar">
            {[
              { id: 'all', label: 'Tất cả SKU' },
              { id: 'low', label: `Sắp hết (≤ ${settings.lowStockThreshold})` },
              { id: 'out', label: 'Hết hàng (0)' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab-pill ${stockFilter === t.id ? 'active' : ''}`}
                onClick={() => setStockFilter(t.id as typeof stockFilter)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Sản phẩm & SKU</th>
                <th>Kho TP.HCM</th>
                <th>Kho Hà Nội</th>
                <th>Kho Đà Nẵng</th>
                <th>Tổng tồn</th>
                <th>Tình trạng</th>
                <th style={{ textAlign: 'right' }}>Điều chỉnh</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <ProductThumb artKey={p.artKey} imageUrl={p.imageUrl} size={38} />
                      <div>
                        <div style={{ fontWeight: 600 }}>{p.name}</div>
                        <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {p.sku}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="tabular">{p.warehouseStock.hcm}</td>
                  <td className="tabular">{p.warehouseStock.hn}</td>
                  <td className="tabular">{p.warehouseStock.dn}</td>
                  <td className="tabular" style={{ fontWeight: 800 }}>
                    {p.stock}
                  </td>
                  <td>
                    {p.stock === 0 ? (
                      <Badge tone="danger" dot>
                        Hết hàng
                      </Badge>
                    ) : p.stock <= settings.lowStockThreshold ? (
                      <Badge tone="warning" dot>
                        Sắp hết
                      </Badge>
                    ) : (
                      <Badge tone="success" dot>
                        Ổn định
                      </Badge>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      onClick={() => {
                        setAdjustProduct(p);
                        setAdjustType('import');
                        setQuantity(20);
                        setReason('Nhập hàng bổ sung vào kho');
                      }}
                    >
                      <SlidersHorizontal size={13} /> Nhập / Điều chỉnh
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Movement Log */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Nhật ký biến động kho gần đây</h2>
            <div className="card-subtitle">Mọi thao tác nhập kho, xuất đơn hàng và kiểm kê đều được ghi vết</div>
          </div>
          <Boxes size={18} style={{ color: 'var(--text-muted)' }} />
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Sản phẩm</th>
                <th>Kho</th>
                <th>Biến động</th>
                <th>Tồn sau</th>
                <th>Lý do & Người thực hiện</th>
              </tr>
            </thead>
            <tbody>
              {stockLogs.map((log) => (
                <tr key={log.id}>
                  <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{log.productName}</div>
                    <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {log.sku}
                    </div>
                  </td>
                  <td>{log.warehouse}</td>
                  <td>
                    <span
                      className="tabular"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontWeight: 700,
                        color: log.delta >= 0 ? 'var(--success)' : 'var(--danger)',
                      }}
                    >
                      {log.delta >= 0 ? <ArrowUpCircle size={14} /> : <ArrowDownCircle size={14} />}
                      {log.delta >= 0 ? `+${log.delta}` : log.delta}
                    </span>
                  </td>
                  <td className="tabular" style={{ fontWeight: 700 }}>
                    {log.afterStock}
                  </td>
                  <td>
                    <div style={{ fontSize: 13 }}>{log.reason}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Bởi: {log.actor}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      <Modal
        open={Boolean(adjustProduct)}
        onClose={() => setAdjustProduct(null)}
        title="Điều chỉnh tồn kho"
        subtitle={adjustProduct ? `${adjustProduct.name} (${adjustProduct.sku})` : ''}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setAdjustProduct(null)}>
              Hủy
            </button>
            <button type="button" className="btn btn-primary" onClick={handleConfirmAdjust}>
              Xác nhận cập nhật kho
            </button>
          </>
        }
      >
        <div className="grid-2">
          <div className="form-field">
            <label className="form-label">Kho hàng áp dụng</label>
            <select
              className="select"
              value={warehouse}
              onChange={(e) => setWarehouse(e.target.value as 'hcm' | 'hn' | 'dn')}
            >
              <option value="hcm">Kho Tổng TP.HCM (Hiện có: {adjustProduct?.warehouseStock.hcm})</option>
              <option value="hn">Kho Hà Nội (Hiện có: {adjustProduct?.warehouseStock.hn})</option>
              <option value="dn">Kho Đà Nẵng (Hiện có: {adjustProduct?.warehouseStock.dn})</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">Loại thao tác</label>
            <select
              className="select"
              value={adjustType}
              onChange={(e) => setAdjustType(e.target.value as StockLog['type'])}
            >
              <option value="import">Nhập thêm hàng (+)</option>
              <option value="export">Xuất kho thủ công (-)</option>
              <option value="adjust">Kiểm kê giảm (-)</option>
            </select>
          </div>
        </div>

        <div className="form-field">
          <label className="form-label">Số lượng</label>
          <input
            type="number"
            min={1}
            className="input tabular"
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
          />
        </div>

        <div className="form-field">
          <label className="form-label">Ghi chú / Lý do</label>
          <input
            className="input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="VD: Nhập lô mới từ nhà cung cấp..."
          />
        </div>
      </Modal>
    </div>
  );
}
