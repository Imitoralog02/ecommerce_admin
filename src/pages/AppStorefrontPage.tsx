import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BellRing,
  Image as ImageIcon,
  Plus,
  Send,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useAdmin } from '../context/adminStore';
import type { AppBanner, PushCampaign } from '../types/ecommerce';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { formatCompactVND, formatDateTime } from '../utils/format';
import { ProductThumb } from '../utils/productArt';

const BANNER_GRADIENTS = [
  { label: 'Indigo Tech', value: 'linear-gradient(135deg, #4338CA 0%, #6366F1 50%, #3B82F6 100%)' },
  { label: 'Midnight Minimal', value: 'linear-gradient(135deg, #0F172A 0%, #334155 100%)' },
  { label: 'Rose Beauty', value: 'linear-gradient(135deg, #BE185D 0%, #EC4899 100%)' },
  { label: 'Emerald Sport', value: 'linear-gradient(135deg, #047857 0%, #10B981 100%)' },
];

export function AppStorefrontPage() {
  const {
    banners,
    categories,
    products,
    pushCampaigns,
    saveBanner,
    deleteBanner,
    toggleBannerActive,
    moveBanner,
    sendPushCampaign,
    pushToast,
  } = useAdmin();

  const [subTab, setSubTab] = useState<'storefront' | 'push'>('storefront');
  const [bannerModal, setBannerModal] = useState(false);
  const [bDraft, setBDraft] = useState<AppBanner>({
    id: '',
    title: '',
    subtitle: '',
    ctaText: 'Mua ngay',
    deepLink: 'velacart://flash-sale/fs-1',
    gradient: BANNER_GRADIENTS[0].value,
    badgeText: 'ƯU ĐÃI MỚI',
    position: banners.length + 1,
    active: true,
    clicks: 0,
  });

  // Push Notification composer state
  const [pushTitle, setPushTitle] = useState('🔥 Deal nóng 11.11 — Giảm thêm 15% cho toàn bộ đơn App!');
  const [pushBody, setPushBody] = useState('Nhập mã MEGA1111 tại bước thanh toán. Freeship toàn quốc đơn từ 300K.');
  const [pushAudience, setPushAudience] = useState<PushCampaign['audience']>('all');
  const [pushDeepLink, setPushDeepLink] = useState('velacart://promotions');

  const sortedBanners = [...banners].sort((a, b) => a.position - b.position);
  const activeBanners = sortedBanners.filter((b) => b.active);
  const activeCategories = categories.filter((c) => c.visibleOnApp).slice(0, 4);
  const featuredProducts = products.filter((p) => p.status === 'active').slice(0, 4);

  const handleSaveBanner = () => {
    if (!bDraft.title.trim()) {
      pushToast('Vui lòng nhập tiêu đề Banner', undefined, 'warning');
      return;
    }
    saveBanner({
      ...bDraft,
      id: bDraft.id || `bn-${Date.now()}`,
      title: bDraft.title.trim(),
    });
    setBannerModal(false);
  };

  const handleSendPush = (scheduled: boolean) => {
    if (!pushTitle.trim() || !pushBody.trim()) {
      pushToast('Vui lòng nhập Tiêu đề và Nội dung thông báo', undefined, 'warning');
      return;
    }
    const audienceSize: Record<PushCampaign['audience'], number> = {
      all: 42850,
      vip: 1840,
      abandoned_cart: 3120,
      inactive_7d: 5490,
    };
    sendPushCampaign({
      id: `push-${Date.now()}`,
      title: pushTitle.trim(),
      body: pushBody.trim(),
      audience: pushAudience,
      deepLink: pushDeepLink,
      status: scheduled ? 'scheduled' : 'sent',
      sentAt: new Date().toISOString(),
      deliveredCount: audienceSize[pushAudience],
      openRate: scheduled ? 0 : 28.4,
      ctr: scheduled ? 0 : 11.2,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Giao diện Mobile App & Thông báo đẩy</h1>
          <p className="page-desc">
            Tùy biến Banner trang chủ trên iOS/Android theo thời gian thực và gửi Push Notification đến người dùng.
          </p>
        </div>
        {subTab === 'storefront' && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setBDraft({
                id: '',
                title: '',
                subtitle: '',
                ctaText: 'Xem ngay',
                deepLink: 'velacart://category/dien-tu-am-thanh',
                gradient: BANNER_GRADIENTS[0].value,
                badgeText: 'HOT DEAL',
                position: banners.length + 1,
                active: true,
                clicks: 0,
              });
              setBannerModal(true);
            }}
          >
            <Plus size={15} /> Thêm Banner App
          </button>
        )}
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-pill ${subTab === 'storefront' ? 'active' : ''}`}
          onClick={() => setSubTab('storefront')}
        >
          <ImageIcon size={15} /> Banner & Bố cục Trang chủ App
        </button>
        <button
          type="button"
          className={`tab-pill ${subTab === 'push' ? 'active' : ''}`}
          onClick={() => setSubTab('push')}
        >
          <BellRing size={15} /> Chiến dịch Push Notification
          <span className="tab-count">{pushCampaigns.length}</span>
        </button>
      </div>

      {subTab === 'storefront' ? (
        <div className="grid-main-aside" style={{ alignItems: 'start' }}>
          {/* Banner Editor List */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Danh sách Banner Carousel ({banners.length})</h2>
                <div className="card-subtitle">Thay đổi sẽ hiển thị ngay lập tức trên khung xem trước bên phải</div>
              </div>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {sortedBanners.map((b, idx) => (
                <div
                  key={b.id}
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: 12,
                    padding: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    flexWrap: 'wrap',
                  }}
                >
                  <div
                    style={{
                      width: 112,
                      height: 64,
                      borderRadius: 10,
                      background: b.gradient,
                      color: '#fff',
                      padding: 8,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ fontSize: 9, fontWeight: 700, opacity: 0.9 }}>{b.badgeText}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, lineHeight: 1.2 }}>{b.ctaText} →</span>
                  </div>

                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{b.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>{b.subtitle}</div>
                    <div style={{ display: 'flex', gap: 10, marginTop: 6, fontSize: 11.5, color: 'var(--text-muted)' }}>
                      <span className="mono">{b.deepLink}</span>
                      <span>•</span>
                      <span className="tabular">{b.clicks.toLocaleString('vi-VN')} lượt chạm</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 30, height: 30 }}
                      disabled={idx === 0}
                      onClick={() => moveBanner(b.id, 'up')}
                      title="Đưa lên"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 30, height: 30 }}
                      disabled={idx === sortedBanners.length - 1}
                      onClick={() => moveBanner(b.id, 'down')}
                      title="Đưa xuống"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className={`switch-btn ${b.active ? 'on' : ''}`}
                      onClick={() => toggleBannerActive(b.id)}
                      aria-label="Bật tắt banner"
                    >
                      <span className="switch-thumb" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 30, height: 30, color: 'var(--danger)' }}
                      onClick={() => deleteBanner(b.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Mobile App Frame Preview */}
          <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13.5 }}>
              <Smartphone size={16} style={{ color: 'var(--brand)' }} /> Xem trước trên Mobile App
            </div>

            <div
              style={{
                width: 300,
                borderRadius: 34,
                border: '8px solid #0F172A',
                background: 'var(--bg-canvas)',
                overflow: 'hidden',
                boxShadow: 'var(--shadow-lg)',
              }}
            >
              {/* Notch bar */}
              <div
                style={{
                  background: '#0F172A',
                  color: '#fff',
                  padding: '6px 16px 8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                <span>09:41</span>
                <span style={{ width: 64, height: 14, borderRadius: 99, background: '#1E293B' }} />
                <span>5G 100%</span>
              </div>

              {/* App Header */}
              <div style={{ padding: '10px 12px', background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontWeight: 800, fontSize: 14, color: 'var(--brand)' }}>VelaCart</span>
                  <span className="badge badge-danger" style={{ fontSize: 10, padding: '1px 6px' }}>11.11 LIVE</span>
                </div>
                <div
                  style={{
                    background: 'var(--bg-subtle)',
                    borderRadius: 8,
                    padding: '6px 10px',
                    fontSize: 11.5,
                    color: 'var(--text-muted)',
                  }}
                >
                  🔍 Tìm tai nghe, sneaker, serum...
                </div>
              </div>

              {/* App Scrollable Body */}
              <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 430, overflowY: 'auto' }}>
                {activeBanners[0] && (
                  <div
                    style={{
                      borderRadius: 14,
                      background: activeBanners[0].gradient,
                      color: '#fff',
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <span
                      style={{
                        alignSelf: 'flex-start',
                        fontSize: 9.5,
                        fontWeight: 800,
                        background: 'rgba(255,255,255,0.2)',
                        padding: '2px 7px',
                        borderRadius: 99,
                      }}
                    >
                      {activeBanners[0].badgeText}
                    </span>
                    <div style={{ fontWeight: 800, fontSize: 14, lineHeight: 1.25 }}>
                      {activeBanners[0].title}
                    </div>
                    <div style={{ fontSize: 11, opacity: 0.9 }}>{activeBanners[0].subtitle}</div>
                    <span
                      style={{
                        marginTop: 4,
                        alignSelf: 'flex-start',
                        background: '#fff',
                        color: '#0F172A',
                        fontWeight: 700,
                        fontSize: 11,
                        padding: '4px 10px',
                        borderRadius: 8,
                      }}
                    >
                      {activeBanners[0].ctaText}
                    </span>
                  </div>
                )}

                {/* Categories grid */}
                <div>
                  <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6 }}>Ngành hàng nổi bật</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                    {activeCategories.map((c) => (
                      <div key={c.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                        <ProductThumb artKey={c.iconKey} size={36} radius={10} />
                        <span style={{ fontSize: 9.5, lineHeight: 1.15, color: 'var(--text-secondary)' }}>
                          {c.name.split('&')[0]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Product cards */}
                <div>
                  <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6 }}>Gợi ý hôm nay</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {featuredProducts.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-color)',
                          borderRadius: 10,
                          padding: 8,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'center', padding: '4px 0' }}>
                          <ProductThumb artKey={p.artKey} imageUrl={p.imageUrl} size={46} />
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            lineHeight: 1.25,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {p.name}
                        </div>
                        <div className="tabular" style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--brand)' }}>
                          {formatCompactVND(p.price)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid-main-aside" style={{ alignItems: 'start' }}>
          {/* Push Composer & History */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Soạn thông báo đẩy (Push Notification)</h2>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-field">
                  <label className="form-label">Tiêu đề thông báo</label>
                  <input
                    className="input"
                    value={pushTitle}
                    onChange={(e) => setPushTitle(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Nội dung hiển thị</label>
                  <textarea
                    rows={3}
                    className="textarea"
                    value={pushBody}
                    onChange={(e) => setPushBody(e.target.value)}
                  />
                </div>
                <div className="grid-2">
                  <div className="form-field">
                    <label className="form-label">Nhóm người nhận</label>
                    <select
                      className="select"
                      value={pushAudience}
                      onChange={(e) => setPushAudience(e.target.value as PushCampaign['audience'])}
                    >
                      <option value="all">Tất cả người dùng App (42.850)</option>
                      <option value="abandoned_cart">Giỏ hàng bỏ quên (3.120)</option>
                      <option value="vip">Thành viên VIP Kim Cương (1.840)</option>
                      <option value="inactive_7d">Chưa mở App 7 ngày (5.490)</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Deep Link khi chạm</label>
                    <input
                      className="input mono"
                      value={pushDeepLink}
                      onChange={(e) => setPushDeepLink(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => handleSendPush(true)}
                  >
                    Lên lịch gửi
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleSendPush(false)}
                  >
                    <Send size={15} /> Gửi Push ngay
                  </button>
                </div>
              </div>
            </div>

            {/* History Table */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Lịch sử chiến dịch Push</h2>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nội dung thông báo</th>
                      <th>Thiết bị nhận</th>
                      <th>Tỉ lệ mở / CTR</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pushCampaigns.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{c.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{c.body}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 3 }}>
                            {formatDateTime(c.sentAt)}
                          </div>
                        </td>
                        <td className="tabular" style={{ fontWeight: 600 }}>
                          {c.deliveredCount.toLocaleString('vi-VN')}
                        </td>
                        <td className="tabular">
                          {c.status === 'sent' ? `${c.openRate}% mở • ${c.ctr}% CTR` : 'Chờ gửi'}
                        </td>
                        <td>
                          <Badge tone={c.status === 'sent' ? 'success' : 'info'} dot>
                            {c.status === 'sent' ? 'Đã gửi' : 'Đã lên lịch'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Lock Screen Notification Preview */}
          <div className="card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 14 }}>
              Xem trước màn hình khóa iOS / Android
            </div>
            <div
              style={{
                borderRadius: 24,
                padding: '28px 14px',
                background: 'linear-gradient(160deg, #1E1B4B 0%, #312E81 55%, #0F172A 100%)',
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
              }}
            >
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 12, opacity: 0.75 }}>Thứ Hai, 09 Tháng 11</div>
                <div style={{ fontSize: 42, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                  09:41
                </div>
              </div>

              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.14)',
                  backdropFilter: 'blur(12px)',
                  borderRadius: 16,
                  padding: 12,
                  border: '1px solid rgba(255,255,255,0.2)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700 }}>
                    <span
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 5,
                        background: '#4F46E5',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 10,
                      }}
                    >
                      V
                    </span>
                    VELACART
                  </span>
                  <span style={{ fontSize: 11, opacity: 0.75 }}>bây giờ</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{pushTitle || 'Tiêu đề thông báo'}</div>
                <div style={{ fontSize: 12, opacity: 0.9, marginTop: 2 }}>
                  {pushBody || 'Nội dung thông báo sẽ xuất hiện ở đây...'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Banner Modal */}
      <Modal
        open={bannerModal}
        onClose={() => setBannerModal(false)}
        title="Thêm Banner mới cho Mobile App"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setBannerModal(false)}>
              Hủy
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSaveBanner}>
              Lưu Banner
            </button>
          </>
        }
      >
        <div className="form-field">
          <label className="form-label">Tiêu đề nổi bật *</label>
          <input
            className="input"
            value={bDraft.title}
            onChange={(e) => setBDraft({ ...bDraft, title: e.target.value })}
            placeholder="VD: Tuần lễ Công nghệ — Giảm đến 40%"
          />
        </div>
        <div className="form-field">
          <label className="form-label">Phụ đề ngắn</label>
          <input
            className="input"
            value={bDraft.subtitle}
            onChange={(e) => setBDraft({ ...bDraft, subtitle: e.target.value })}
            placeholder="VD: Freeship hỏa tốc 2h cho mọi đơn hàng..."
          />
        </div>
        <div className="grid-2">
          <div className="form-field">
            <label className="form-label">Nhãn Badge</label>
            <input
              className="input"
              value={bDraft.badgeText}
              onChange={(e) => setBDraft({ ...bDraft, badgeText: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Nút hành động (CTA)</label>
            <input
              className="input"
              value={bDraft.ctaText}
              onChange={(e) => setBDraft({ ...bDraft, ctaText: e.target.value })}
            />
          </div>
        </div>
        <div className="grid-2">
          <div className="form-field">
            <label className="form-label">Màu nền Gradient</label>
            <select
              className="select"
              value={bDraft.gradient}
              onChange={(e) => setBDraft({ ...bDraft, gradient: e.target.value })}
            >
              {BANNER_GRADIENTS.map((g) => (
                <option key={g.label} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Deep Link điều hướng</label>
            <input
              className="input mono"
              value={bDraft.deepLink}
              onChange={(e) => setBDraft({ ...bDraft, deepLink: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
