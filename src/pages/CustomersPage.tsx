import { useMemo, useState } from 'react';
import {
  Award,
  Download,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  Smartphone,
  Unlock,
} from 'lucide-react';
import { useAdmin } from '../context/adminStore';
import type { Customer, CustomerTier } from '../types/ecommerce';
import { Badge, CustomerTierBadge, OrderStatusBadge } from '../components/ui/Badge';
import { Drawer } from '../components/ui/Drawer';
import { exportToCSV, formatDateShort, formatVND, getInitials } from '../utils/format';

const TIER_TABS: { id: 'all' | CustomerTier; label: string }[] = [
  { id: 'all', label: 'Tất cả khách hàng' },
  { id: 'diamond', label: 'Kim Cương' },
  { id: 'gold', label: 'Thành viên Vàng' },
  { id: 'silver', label: 'Bạc Thân thiết' },
  { id: 'new', label: 'Khách mới' },
  { id: 'at_risk', label: 'Nguy cơ rời bỏ' },
];

export function CustomersPage() {
  const {
    customers,
    orders,
    updateCustomer,
    toggleCustomerStatus,
    adjustCustomerPoints,
    openOrderInOrdersPage,
    pushToast,
  } = useAdmin();

  const [tierTab, setTierTab] = useState<'all' | CustomerTier>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (tierTab !== 'all' && c.tier !== tierTab) return false;
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.province.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [customers, tierTab, search]);

  const activeCustomer: Customer | null = useMemo(
    () => customers.find((c) => c.id === selectedId) ?? null,
    [customers, selectedId]
  );

  const customerOrders = useMemo(() => {
    if (!activeCustomer) return [];
    return orders.filter((o) => o.customerId === activeCustomer.id);
  }, [orders, activeCustomer]);

  const openCustomer = (c: Customer) => {
    setSelectedId(c.id);
    setNoteInput(c.note);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Khách hàng & Thành viên (CRM)</h1>
          <p className="page-desc">
            Phân hạng hội viên App, theo dõi giá trị vòng đời (CLV), điểm thưởng và thiết bị sử dụng.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            exportToCSV(
              'khach-hang-velacart.csv',
              ['Tên', 'Email', 'SĐT', 'Hạng', 'Thiết bị', 'Tổng chi tiêu', 'Số đơn', 'Điểm'],
              filtered.map((c) => [
                c.name,
                c.email,
                c.phone,
                c.tier,
                c.device,
                c.totalSpent,
                c.orderCount,
                c.loyaltyPoints,
              ])
            );
            pushToast('Đã xuất danh sách khách hàng CSV', undefined, 'success');
          }}
        >
          <Download size={15} /> Xuất CSV
        </button>
      </div>

      {/* Tier Filter Tabs */}
      <div className="tabs-bar">
        {TIER_TABS.map((t) => {
          const count =
            t.id === 'all' ? customers.length : customers.filter((c) => c.tier === t.id).length;
          return (
            <button
              key={t.id}
              type="button"
              className={`tab-pill ${tierTab === t.id ? 'active' : ''}`}
              onClick={() => setTierTab(t.id)}
            >
              <span>{t.label}</span>
              <span className="tab-count">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="card">
        <div
          style={{
            padding: '14px 16px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div className="input-with-icon" style={{ minWidth: 260, flex: 1, maxWidth: 400 }}>
            <Search size={15} />
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, số điện thoại, email, tỉnh thành..."
            />
          </div>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            Hiển thị <strong>{filtered.length}</strong> khách hàng
          </span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Khách hàng</th>
                <th>Hạng thành viên</th>
                <th>Thiết bị App</th>
                <th>Số đơn</th>
                <th>Tổng chi tiêu</th>
                <th>Điểm thưởng</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="clickable" onClick={() => openCustomer(c)}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: '50%',
                          background: 'var(--brand-soft)',
                          color: 'var(--brand-text)',
                          fontWeight: 700,
                          fontSize: 13,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(c.name)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700 }}>{c.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {c.phone} • {c.province}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <CustomerTierBadge tier={c.tier} />
                  </td>
                  <td>
                    <span className="badge badge-neutral" style={{ fontSize: 11.5 }}>
                      <Smartphone size={12} /> {c.device} v{c.appVersion}
                    </span>
                  </td>
                  <td className="tabular" style={{ fontWeight: 600 }}>
                    {c.orderCount} đơn
                  </td>
                  <td className="tabular" style={{ fontWeight: 700 }}>
                    {formatVND(c.totalSpent)}
                  </td>
                  <td className="tabular" style={{ fontWeight: 600, color: 'var(--brand-text)' }}>
                    {c.loyaltyPoints.toLocaleString('vi-VN')} điểm
                  </td>
                  <td>
                    {c.status === 'active' ? (
                      <Badge tone="success" dot>
                        Hoạt động
                      </Badge>
                    ) : (
                      <Badge tone="danger" dot>
                        Đã khóa
                      </Badge>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                    Không tìm thấy khách hàng nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Detail Drawer */}
      <Drawer
        open={Boolean(activeCustomer)}
        onClose={() => setSelectedId(null)}
        title={activeCustomer?.name ?? ''}
        subtitle={
          activeCustomer ? `Tham gia từ ${formatDateShort(activeCustomer.joinedAt)}` : ''
        }
        wide
        footer={
          activeCustomer && (
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
              <button
                type="button"
                className={
                  activeCustomer.status === 'active' ? 'btn btn-danger-soft btn-sm' : 'btn btn-success-soft btn-sm'
                }
                onClick={() => toggleCustomerStatus(activeCustomer.id)}
              >
                {activeCustomer.status === 'active' ? (
                  <>
                    <Lock size={14} /> Khóa tài khoản
                  </>
                ) : (
                  <>
                    <Unlock size={14} /> Mở khóa tài khoản
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => adjustCustomerPoints(activeCustomer.id, 200)}
              >
                <Award size={14} /> Tặng +200 điểm tri ân
              </button>
            </div>
          )
        }
      >
        {activeCustomer && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <CustomerTierBadge tier={activeCustomer.tier} />
              <span className="badge badge-neutral">
                <Smartphone size={13} /> {activeCustomer.device} App v{activeCustomer.appVersion}
              </span>
            </div>

            <div className="grid-3">
              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tổng chi tiêu</div>
                <div className="tabular" style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>
                  {formatVND(activeCustomer.totalSpent)}
                </div>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Số đơn hàng</div>
                <div className="tabular" style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>
                  {activeCustomer.orderCount} đơn
                </div>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Điểm tích lũy</div>
                <div className="tabular" style={{ fontSize: 17, fontWeight: 800, color: 'var(--brand-text)', marginTop: 4 }}>
                  {activeCustomer.loyaltyPoints.toLocaleString('vi-VN')}
                </div>
              </div>
            </div>

            <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>Thông tin liên hệ & Địa chỉ mặc định</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <Mail size={14} style={{ color: 'var(--text-muted)' }} /> {activeCustomer.email}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <Phone size={14} style={{ color: 'var(--text-muted)' }} /> {activeCustomer.phone}
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13 }}>
                <MapPin size={14} style={{ color: 'var(--text-muted)', marginTop: 2, flexShrink: 0 }} />
                <span>{activeCustomer.address}</span>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Ghi chú chăm sóc khách hàng</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Nhập lưu ý về sở thích, khung giờ nhận hàng..."
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => updateCustomer({ ...activeCustomer, note: noteInput })}
                >
                  Lưu
                </button>
              </div>
            </div>

            <div className="card" style={{ overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-color)', fontWeight: 700, fontSize: 13.5 }}>
                Lịch sử đơn hàng ({customerOrders.length})
              </div>
              {customerOrders.length > 0 ? (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Mã đơn</th>
                        <th>Ngày đặt</th>
                        <th>Tổng tiền</th>
                        <th>Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customerOrders.map((o) => (
                        <tr
                          key={o.id}
                          className="clickable"
                          onClick={() => openOrderInOrdersPage(o.id)}
                        >
                          <td className="mono" style={{ fontWeight: 700, color: 'var(--brand-text)' }}>
                            {o.code}
                          </td>
                          <td style={{ fontSize: 12.5 }}>{formatDateShort(o.createdAt)}</td>
                          <td className="tabular" style={{ fontWeight: 600 }}>
                            {formatVND(o.total)}
                          </td>
                          <td>
                            <OrderStatusBadge status={o.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  Chưa có đơn hàng gần đây trong danh sách.
                </div>
              )}
            </div>
          </>
        )}
      </Drawer>
    </div>
  );
}
