import { useState } from 'react';
import { Copy, Flame, Plus, TicketPercent, Trash2, Zap } from 'lucide-react';
import { useAdmin } from '../context/adminStore';
import type { FlashSaleCampaign, Voucher, VoucherType } from '../types/ecommerce';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { formatVND } from '../utils/format';
import { ProductThumb } from '../utils/productArt';

const AUDIENCE_LABEL: Record<Voucher['targetAudience'], string> = {
  all: 'Tất cả người dùng',
  new_user: 'Khách hàng mới',
  app_only: 'Độc quyền trên App',
  vip: 'Thành viên Kim Cương',
};

export function PromotionsPage() {
  const {
    vouchers,
    flashSales,
    products,
    saveVoucher,
    toggleVoucherActive,
    deleteVoucher,
    saveFlashSale,
    toggleFlashSaleStatus,
    pushToast,
  } = useAdmin();

  const [subTab, setSubTab] = useState<'vouchers' | 'flash_sale'>('vouchers');
  const [voucherModal, setVoucherModal] = useState(false);
  const [fsModal, setFsModal] = useState(false);

  const [vDraft, setVDraft] = useState<Voucher>({
    id: '',
    code: '',
    title: '',
    type: 'percent',
    value: 15,
    maxDiscount: 200000,
    minOrderValue: 500000,
    usageLimit: 300,
    usedCount: 0,
    targetAudience: 'app_only',
    startDate: '2026-11-09',
    endDate: '2026-11-30',
    active: true,
  });

  const [fsName, setFsName] = useState('Flash Sale Cuối Tuần');
  const [fsSlot, setFsSlot] = useState('20:00 - 22:00');
  const [fsDate, setFsDate] = useState('2026-11-12');
  const [fsProductId, setFsProductId] = useState(products[0]?.id ?? '');
  const [fsDiscount, setFsDiscount] = useState(20);
  const [fsQuota, setFsQuota] = useState(25);

  const handleSaveVoucher = () => {
    if (!vDraft.code.trim() || !vDraft.title.trim()) {
      pushToast('Vui lòng nhập Mã code và Tên chương trình', undefined, 'warning');
      return;
    }
    saveVoucher({
      ...vDraft,
      id: vDraft.id || `vou-${Date.now()}`,
      code: vDraft.code.trim().toUpperCase(),
      title: vDraft.title.trim(),
    });
    setVoucherModal(false);
  };

  const handleCreateFlashSale = () => {
    const prod = products.find((p) => p.id === fsProductId);
    if (!prod || !fsName.trim()) return;
    const flashPrice = Math.round((prod.price * (100 - fsDiscount)) / 100);
    const campaign: FlashSaleCampaign = {
      id: `fs-${Date.now()}`,
      name: fsName.trim(),
      timeSlot: fsSlot,
      date: fsDate,
      status: 'upcoming',
      items: [
        {
          productId: prod.id,
          discountPercent: fsDiscount,
          flashPrice,
          flashStock: fsQuota,
          soldFlash: 0,
        },
      ],
    };
    saveFlashSale(campaign);
    setFsModal(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Khuyến mãi, Voucher & Flash Sale</h1>
          <p className="page-desc">
            Thiết lập mã giảm giá, miễn phí vận chuyển và khung giờ săn Flash Sale kích thích đơn hàng trên App.
          </p>
        </div>
        <div className="page-actions">
          {subTab === 'vouchers' ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setVDraft({
                  id: '',
                  code: '',
                  title: '',
                  type: 'percent',
                  value: 15,
                  maxDiscount: 200000,
                  minOrderValue: 500000,
                  usageLimit: 300,
                  usedCount: 0,
                  targetAudience: 'app_only',
                  startDate: '2026-11-09',
                  endDate: '2026-11-30',
                  active: true,
                });
                setVoucherModal(true);
              }}
            >
              <Plus size={15} /> Phát hành Voucher mới
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setFsModal(true)}>
              <Zap size={15} /> Tạo khung Flash Sale
            </button>
          )}
        </div>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-pill ${subTab === 'vouchers' ? 'active' : ''}`}
          onClick={() => setSubTab('vouchers')}
        >
          <TicketPercent size={15} /> Mã giảm giá (Voucher)
          <span className="tab-count">{vouchers.length}</span>
        </button>
        <button
          type="button"
          className={`tab-pill ${subTab === 'flash_sale' ? 'active' : ''}`}
          onClick={() => setSubTab('flash_sale')}
        >
          <Flame size={15} /> Chiến dịch Flash Sale
          <span className="tab-count">{flashSales.length}</span>
        </button>
      </div>

      {subTab === 'vouchers' ? (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã Voucher & Chương trình</th>
                  <th>Mức ưu đãi</th>
                  <th>Đơn tối thiểu</th>
                  <th>Đối tượng</th>
                  <th>Lượt sử dụng</th>
                  <th>Hiệu lực</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: 'right' }}>Xóa</th>
                </tr>
              </thead>
              <tbody>
                {vouchers.map((v) => {
                  const pct = Math.min(100, Math.round((v.usedCount / Math.max(1, v.usageLimit)) * 100));
                  return (
                    <tr key={v.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            className="mono"
                            style={{
                              fontWeight: 800,
                              fontSize: 13,
                              padding: '3px 9px',
                              borderRadius: 7,
                              background: 'var(--brand-soft)',
                              color: 'var(--brand-text)',
                              border: '1px dashed var(--brand)',
                            }}
                          >
                            {v.code}
                          </span>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 26, height: 26 }}
                            title="Sao chép mã"
                            onClick={() => {
                              navigator.clipboard?.writeText(v.code);
                              pushToast(`Đã sao chép mã ${v.code}`, undefined, 'info');
                            }}
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                          {v.title}
                        </div>
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {v.type === 'percent' && (
                          <span>
                            Giảm {v.value}%
                            {v.maxDiscount ? (
                              <span style={{ fontWeight: 500, fontSize: 12, color: 'var(--text-muted)' }}>
                                {' '}
                                (tối đa {formatVND(v.maxDiscount)})
                              </span>
                            ) : null}
                          </span>
                        )}
                        {v.type === 'fixed' && <span>Giảm {formatVND(v.value)}</span>}
                        {v.type === 'freeship' && <span>Freeship tới {formatVND(v.value)}</span>}
                      </td>
                      <td className="tabular">{formatVND(v.minOrderValue)}</td>
                      <td>
                        <Badge tone="info">{AUDIENCE_LABEL[v.targetAudience]}</Badge>
                      </td>
                      <td style={{ minWidth: 140 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                          <span className="tabular" style={{ fontWeight: 700 }}>
                            {v.usedCount}/{v.usageLimit}
                          </span>
                          <span className="tabular" style={{ color: 'var(--text-muted)' }}>
                            {pct}%
                          </span>
                        </div>
                        <div style={{ height: 6, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: pct > 85 ? 'var(--warning)' : 'var(--brand)',
                            }}
                          />
                        </div>
                      </td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        {v.startDate} → {v.endDate}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`switch-btn ${v.active ? 'on' : ''}`}
                          onClick={() => toggleVoucherActive(v.id)}
                          aria-label="Bật tắt voucher"
                        >
                          <span className="switch-thumb" />
                        </button>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 30, height: 30, color: 'var(--danger)' }}
                          onClick={() => deleteVoucher(v.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {flashSales.map((fs) => (
            <div key={fs.id} className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <Badge tone={fs.status === 'live' ? 'danger' : fs.status === 'upcoming' ? 'info' : 'neutral'} dot>
                    {fs.status === 'live' ? 'ĐANG DIỄN RA' : fs.status === 'upcoming' ? 'SẮP MỞ BÁN' : 'ĐÃ KẾT THÚC'}
                  </Badge>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{fs.name}</h3>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                      Ngày {fs.date} • Khung giờ <strong className="mono">{fs.timeSlot}</strong>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => toggleFlashSaleStatus(fs.id)}
                >
                  Đổi trạng thái
                </button>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Sản phẩm Flash Sale</th>
                      <th>Giá gốc</th>
                      <th>Giảm</th>
                      <th>Giá Flash Sale</th>
                      <th>Tiến độ bán suất</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fs.items.map((item) => {
                      const prod = products.find((p) => p.id === item.productId);
                      if (!prod) return null;
                      const soldPct = Math.round((item.soldFlash / Math.max(1, item.flashStock)) * 100);
                      return (
                        <tr key={item.productId}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <ProductThumb artKey={prod.artKey} imageUrl={prod.imageUrl} size={38} />
                              <div>
                                <div style={{ fontWeight: 600 }}>{prod.name}</div>
                                <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                                  {prod.sku}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="tabular" style={{ textDecoration: 'line-through', color: 'var(--text-muted)' }}>
                            {formatVND(prod.price)}
                          </td>
                          <td>
                            <Badge tone="danger">-{item.discountPercent}%</Badge>
                          </td>
                          <td className="tabular" style={{ fontWeight: 800, color: 'var(--danger)' }}>
                            {formatVND(item.flashPrice)}
                          </td>
                          <td style={{ minWidth: 160 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                              <span className="tabular" style={{ fontWeight: 700 }}>
                                Đã bán {item.soldFlash}/{item.flashStock}
                              </span>
                              <span>{soldPct}%</span>
                            </div>
                            <div style={{ height: 6, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                              <div style={{ width: `${soldPct}%`, height: '100%', background: 'var(--danger)' }} />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Voucher Modal */}
      <Modal
        open={voucherModal}
        onClose={() => setVoucherModal(false)}
        title="Phát hành mã giảm giá (Voucher)"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setVoucherModal(false)}>
              Hủy
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSaveVoucher}>
              Lưu & Kích hoạt
            </button>
          </>
        }
      >
        <div className="grid-2">
          <div className="form-field">
            <label className="form-label">Mã Voucher *</label>
            <input
              className="input mono"
              value={vDraft.code}
              onChange={(e) => setVDraft({ ...vDraft, code: e.target.value.toUpperCase() })}
              placeholder="VD: VELA200K"
            />
          </div>
          <div className="form-field">
            <label className="form-label">Đối tượng áp dụng</label>
            <select
              className="select"
              value={vDraft.targetAudience}
              onChange={(e) =>
                setVDraft({ ...vDraft, targetAudience: e.target.value as Voucher['targetAudience'] })
              }
            >
              <option value="all">Tất cả người dùng</option>
              <option value="app_only">Độc quyền trên App</option>
              <option value="new_user">Khách mới</option>
              <option value="vip">Thành viên Kim Cương</option>
            </select>
          </div>
        </div>

        <div className="form-field">
          <label className="form-label">Tên chương trình *</label>
          <input
            className="input"
            value={vDraft.title}
            onChange={(e) => setVDraft({ ...vDraft, title: e.target.value })}
            placeholder="VD: Siêu ưu đãi cuối tuần trên VelaCart App"
          />
        </div>

        <div className="grid-3">
          <div className="form-field">
            <label className="form-label">Loại giảm</label>
            <select
              className="select"
              value={vDraft.type}
              onChange={(e) => setVDraft({ ...vDraft, type: e.target.value as VoucherType })}
            >
              <option value="percent">Theo %</option>
              <option value="fixed">Số tiền (₫)</option>
              <option value="freeship">Miễn phí ship</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">
              {vDraft.type === 'percent' ? 'Mức giảm (%)' : 'Giá trị (₫)'}
            </label>
            <input
              type="number"
              className="input tabular"
              value={vDraft.value}
              onChange={(e) => setVDraft({ ...vDraft, value: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Số lượt tối đa</label>
            <input
              type="number"
              className="input tabular"
              value={vDraft.usageLimit}
              onChange={(e) => setVDraft({ ...vDraft, usageLimit: Number(e.target.value) || 1 })}
            />
          </div>
        </div>

        <div className="grid-3">
          <div className="form-field">
            <label className="form-label">Đơn tối thiểu (₫)</label>
            <input
              type="number"
              className="input tabular"
              value={vDraft.minOrderValue}
              onChange={(e) => setVDraft({ ...vDraft, minOrderValue: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Từ ngày</label>
            <input
              type="date"
              className="input"
              value={vDraft.startDate}
              onChange={(e) => setVDraft({ ...vDraft, startDate: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Đến ngày</label>
            <input
              type="date"
              className="input"
              value={vDraft.endDate}
              onChange={(e) => setVDraft({ ...vDraft, endDate: e.target.value })}
            />
          </div>
        </div>
      </Modal>

      {/* Create Flash Sale Modal */}
      <Modal
        open={fsModal}
        onClose={() => setFsModal(false)}
        title="Tạo khung giờ Flash Sale mới"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFsModal(false)}>
              Hủy
            </button>
            <button type="button" className="btn btn-primary" onClick={handleCreateFlashSale}>
              Tạo chiến dịch
            </button>
          </>
        }
      >
        <div className="form-field">
          <label className="form-label">Tên chiến dịch</label>
          <input className="input" value={fsName} onChange={(e) => setFsName(e.target.value)} />
        </div>
        <div className="grid-2">
          <div className="form-field">
            <label className="form-label">Ngày diễn ra</label>
            <input type="date" className="input" value={fsDate} onChange={(e) => setFsDate(e.target.value)} />
          </div>
          <div className="form-field">
            <label className="form-label">Khung giờ</label>
            <select className="select" value={fsSlot} onChange={(e) => setFsSlot(e.target.value)}>
              <option value="00:00 - 02:00">00:00 - 02:00</option>
              <option value="12:00 - 14:00">12:00 - 14:00</option>
              <option value="20:00 - 22:00">20:00 - 22:00</option>
            </select>
          </div>
        </div>
        <div className="form-field">
          <label className="form-label">Sản phẩm nổi bật</label>
          <select
            className="select"
            value={fsProductId}
            onChange={(e) => setFsProductId(e.target.value)}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatVND(p.price)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid-2">
          <div className="form-field">
            <label className="form-label">Giảm giá (%)</label>
            <input
              type="number"
              min={5}
              max={80}
              className="input tabular"
              value={fsDiscount}
              onChange={(e) => setFsDiscount(Number(e.target.value) || 10)}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Số suất mở bán</label>
            <input
              type="number"
              min={1}
              className="input tabular"
              value={fsQuota}
              onChange={(e) => setFsQuota(Number(e.target.value) || 10)}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
