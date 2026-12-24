import { useState } from 'react';
import {
  CreditCard,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Store,
  Trash2,
  Truck,
} from 'lucide-react';
import { useAdmin } from '../context/adminStore';
import type { StaffMember, StoreSettings } from '../types/ecommerce';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { formatVND } from '../utils/format';

export function SettingsPage() {
  const { settings, staff, updateSettings, addStaffMember, removeStaffMember, resetAllData } =
    useAdmin();

  const [draft, setDraft] = useState<StoreSettings>(settings);
  const [staffModal, setStaffModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<StaffMember['role']>('Quản lý Đơn hàng');

  const handleSaveSettings = () => {
    updateSettings(draft);
  };

  const handleAddStaff = () => {
    if (!newName.trim() || !newEmail.trim()) return;
    addStaffMember({
      id: `stf-${Date.now()}`,
      name: newName.trim(),
      email: newEmail.trim(),
      role: newRole,
      status: 'active',
      lastActive: 'Vừa được thêm',
    });
    setNewName('');
    setNewEmail('');
    setStaffModal(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Cài đặt Hệ thống & Phân quyền</h1>
          <p className="page-desc">
            Cấu hình thông tin App E-Commerce, cổng thanh toán, đối tác vận chuyển và vai trò nhân sự.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={resetAllData}>
            <RotateCcw size={15} /> Khôi phục dữ liệu mẫu
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSaveSettings}>
            <Save size={15} /> Lưu tất cả cài đặt
          </button>
        </div>
      </div>

      {/* General & App Config */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Store size={17} style={{ color: 'var(--brand)' }} />
              <h2 className="card-title">Thông tin Ứng dụng & Cửa hàng</h2>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-field">
              <label className="form-label">Tên ứng dụng hiển thị</label>
              <input
                className="input"
                value={draft.appName}
                onChange={(e) => setDraft({ ...draft, appName: e.target.value })}
              />
            </div>
            <div className="grid-2">
              <div className="form-field">
                <label className="form-label">Hotline CSKH</label>
                <input
                  className="input"
                  value={draft.hotline}
                  onChange={(e) => setDraft({ ...draft, hotline: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Email hỗ trợ</label>
                <input
                  className="input"
                  value={draft.supportEmail}
                  onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
                />
              </div>
            </div>
            <div className="grid-3">
              <div className="form-field">
                <label className="form-label">Thuế VAT (%)</label>
                <input
                  type="number"
                  className="input tabular"
                  value={draft.vatPercent}
                  onChange={(e) => setDraft({ ...draft, vatPercent: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Mức Freeship (₫)</label>
                <input
                  type="number"
                  className="input tabular"
                  value={draft.freeShipThreshold}
                  onChange={(e) =>
                    setDraft({ ...draft, freeShipThreshold: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="form-field">
                <label className="form-label">Ngưỡng cảnh báo kho</label>
                <input
                  type="number"
                  className="input tabular"
                  value={draft.lowStockThreshold}
                  onChange={(e) =>
                    setDraft({ ...draft, lowStockThreshold: Number(e.target.value) || 5 })
                  }
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--bg-subtle)',
                marginTop: 4,
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>Chế độ bảo trì App Mobile</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Tạm dừng đặt hàng trên iOS v{draft.appVersionIOS} & Android v{draft.appVersionAndroid}
                </div>
              </div>
              <button
                type="button"
                className={`switch-btn ${draft.maintenanceMode ? 'on' : ''}`}
                onClick={() => setDraft({ ...draft, maintenanceMode: !draft.maintenanceMode })}
              >
                <span className="switch-thumb" />
              </button>
            </div>
          </div>
        </div>

        {/* Payment Gateways & Carriers */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CreditCard size={17} style={{ color: 'var(--brand)' }} />
                <h2 className="card-title">Cổng thanh toán tích hợp</h2>
              </div>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(
                [
                  { key: 'vnpay', label: 'VNPay QR & Thẻ nội địa' },
                  { key: 'momo', label: 'Ví điện tử MoMo (One-Touch App)' },
                  { key: 'zalopay', label: 'Ví ZaloPay' },
                  { key: 'vietqr', label: 'Chuyển khoản nhanh VietQR' },
                  { key: 'cod', label: 'Thanh toán khi nhận hàng (COD)' },
                ] as const
              ).map((gw) => (
                <div
                  key={gw.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 0',
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: 13.5 }}>{gw.label}</span>
                  <button
                    type="button"
                    className={`switch-btn ${draft.paymentGateways[gw.key] ? 'on' : ''}`}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        paymentGateways: {
                          ...draft.paymentGateways,
                          [gw.key]: !draft.paymentGateways[gw.key],
                        },
                      })
                    }
                  >
                    <span className="switch-thumb" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Truck size={17} style={{ color: 'var(--brand)' }} />
                <h2 className="card-title">Đối tác Vận chuyển</h2>
              </div>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(
                [
                  { key: 'ghn', label: 'Giao Hàng Nhanh (GHN)' },
                  { key: 'ghtk', label: 'Giao Hàng Tiết Kiệm (GHTK)' },
                  { key: 'viettelPost', label: 'Viettel Post' },
                  { key: 'spx', label: 'SPX Express' },
                ] as const
              ).map((c) => (
                <div
                  key={c.key}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{c.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Cước cơ bản: {formatVND(draft.carriers[c.key].baseFee)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`switch-btn ${draft.carriers[c.key].enabled ? 'on' : ''}`}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        carriers: {
                          ...draft.carriers,
                          [c.key]: {
                            ...draft.carriers[c.key],
                            enabled: !draft.carriers[c.key].enabled,
                          },
                        },
                      })
                    }
                  >
                    <span className="switch-thumb" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Staff & RBAC */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={17} style={{ color: 'var(--brand)' }} />
            <div>
              <h2 className="card-title">Nhân sự & Phân quyền Quản trị (RBAC)</h2>
              <div className="card-subtitle">Kiểm soát quyền truy cập vào đơn hàng, kho vận và tài chính</div>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStaffModal(true)}>
            <Plus size={14} /> Thêm nhân sự
          </button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Vai trò</th>
                <th>Hoạt động gần nhất</th>
                <th>Trạng thái</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{m.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.email}</div>
                  </td>
                  <td>
                    <Badge tone={m.role === 'Super Admin' ? 'purple' : 'info'}>{m.role}</Badge>
                  </td>
                  <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{m.lastActive}</td>
                  <td>
                    <Badge tone="success" dot>
                      Đang hoạt động
                    </Badge>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {m.role !== 'Super Admin' && (
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 30, height: 30, color: 'var(--danger)' }}
                        onClick={() => removeStaffMember(m.id)}
                        title="Xóa quyền truy cập"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={staffModal}
        onClose={() => setStaffModal(false)}
        title="Mời nhân sự quản trị mới"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setStaffModal(false)}>
              Hủy
            </button>
            <button type="button" className="btn btn-primary" onClick={handleAddStaff}>
              Thêm nhân sự
            </button>
          </>
        }
      >
        <div className="form-field">
          <label className="form-label">Họ và tên</label>
          <input
            className="input"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="VD: Nguyễn Thu Hà"
          />
        </div>
        <div className="form-field">
          <label className="form-label">Email công ty</label>
          <input
            className="input"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="ha.nguyen@velacart.vn"
          />
        </div>
        <div className="form-field">
          <label className="form-label">Vai trò phân quyền</label>
          <select
            className="select"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as StaffMember['role'])}
          >
            <option value="Quản lý Đơn hàng">Quản lý Đơn hàng</option>
            <option value="Thủ kho">Thủ kho</option>
            <option value="CSKH & Marketing">CSKH & Marketing</option>
          </select>
        </div>
      </Modal>
    </div>
  );
}
