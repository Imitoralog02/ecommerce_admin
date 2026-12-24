import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  MapPin,
  Package,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import { useAdmin } from '../context/adminStore';
import type { Order, OrderStatus, PaymentMethod, ShippingCarrier } from '../types/ecommerce';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/ui/Badge';
import { Drawer } from '../components/ui/Drawer';
import { Modal } from '../components/ui/Modal';
import { exportToCSV, formatDateTime, formatVND } from '../utils/format';
import { ProductThumb } from '../utils/productArt';

const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  vnpay: 'VNPay QR',
  momo: 'Ví MoMo',
  zalopay: 'ZaloPay',
  cod: 'COD (Thu hộ)',
  vietqr: 'Chuyển khoản VietQR',
};

const ORDER_TABS: { id: 'all' | OrderStatus; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'pending', label: 'Chờ xác nhận' },
  { id: 'processing', label: 'Đang đóng gói' },
  { id: 'shipping', label: 'Đang giao' },
  { id: 'completed', label: 'Hoàn thành' },
  { id: 'refund_requested', label: 'Yêu cầu hoàn / đổi' },
  { id: 'cancelled', label: 'Đã hủy' },
];

export function OrdersPage() {
  const {
    orders,
    products,
    customers,
    selectedOrderId,
    setSelectedOrderId,
    updateOrderStatus,
    bulkUpdateOrders,
    updateOrderNote,
    createManualOrder,
    pushToast,
  } = useAdmin();

  const [tab, setTab] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Note draft per order without cascading effect
  const activeOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );
  const [noteEdits, setNoteEdits] = useState<Record<string, string>>({});
  const noteDraft = activeOrder ? (noteEdits[activeOrder.id] ?? activeOrder.adminNote) : '';

  // Manual order form state
  const [manualCustomerId, setManualCustomerId] = useState(customers[0]?.id ?? '');
  const [manualProductId, setManualProductId] = useState(products[0]?.id ?? '');
  const [manualQty, setManualQty] = useState(1);
  const [manualCarrier, setManualCarrier] = useState<ShippingCarrier>('GHN');
  const [manualPayment, setManualPayment] = useState<PaymentMethod>('cod');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (tab !== 'all' && o.status !== tab) return false;
      if (paymentFilter !== 'all' && o.paymentMethod !== paymentFilter) return false;
      if (q) {
        return (
          o.code.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q) ||
          o.trackingCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, tab, paymentFilter, search]);

  const countByStatus = useMemo(() => {
    const map: Record<string, number> = { all: orders.length };
    orders.forEach((o) => {
      map[o.status] = (map[o.status] ?? 0) + 1;
    });
    return map;
  }, [orders]);

  const allSelected = filtered.length > 0 && filtered.every((o) => selectedIds.includes(o.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((o) => o.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleExportCSV = () => {
    exportToCSV(
      'don-hang-velacart.csv',
      ['Mã đơn', 'Khách hàng', 'SĐT', 'Tỉnh/Thành', 'Kênh', 'Thanh toán', 'Tổng tiền (VND)', 'ĐVVC', 'Mã vận đơn', 'Trạng thái'],
      filtered.map((o) => [
        o.code,
        o.customerName,
        o.customerPhone,
        o.province,
        o.channel,
        PAYMENT_LABEL[o.paymentMethod],
        o.total,
        o.carrier,
        o.trackingCode,
        o.status,
      ])
    );
    pushToast('Đã xuất danh sách đơn hàng CSV', `${filtered.length} dòng dữ liệu`, 'success');
  };

  const handleCreateManualOrder = () => {
    const cust = customers.find((c) => c.id === manualCustomerId) ?? customers[0];
    const prod = products.find((p) => p.id === manualProductId) ?? products[0];
    if (!cust || !prod) return;
    const subtotal = prod.price * Math.max(1, manualQty);
    const shippingFee = subtotal >= 500000 ? 0 : 28000;
    const nowIso = new Date().toISOString();
    const randNum = Math.floor(942 + Math.random() * 500);
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      code: `VC-261109-${randNum}`,
      customerId: cust.id,
      customerName: cust.name,
      customerPhone: cust.phone,
      shippingAddress: cust.address,
      province: cust.province,
      channel: 'App iOS',
      items: [
        {
          productId: prod.id,
          productName: prod.name,
          sku: prod.variants[0]?.sku ?? prod.sku,
          variantLabel: prod.variants[0]?.label ?? 'Tiêu chuẩn',
          quantity: Math.max(1, manualQty),
          unitPrice: prod.price,
          artKey: prod.artKey,
        },
      ],
      subtotal,
      discount: 0,
      shippingFee,
      total: subtotal + shippingFee,
      paymentMethod: manualPayment,
      paymentStatus: manualPayment === 'cod' ? 'unpaid' : 'paid',
      carrier: manualCarrier,
      trackingCode: `${manualCarrier.slice(0, 3).toUpperCase()}-${Math.floor(1000000 + Math.random() * 8999999)}`,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
      adminNote: 'Đơn hàng tạo thủ công từ trang quản trị.',
      timeline: [
        {
          label: 'Tạo đơn thủ công bởi Quản trị viên',
          timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          done: true,
        },
      ],
    };
    createManualOrder(newOrder);
    setCreateOpen(false);
    setSelectedOrderId(newOrder.id);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Đơn hàng & Vận chuyển</h1>
          <p className="page-desc">
            Theo dõi trạng thái xử lý, đối soát thanh toán VNPay/MoMo/COD và bàn giao đơn vị vận chuyển.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExportCSV}>
            <Download size={15} /> Xuất CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={15} /> Tạo đơn hàng
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="tabs-bar">
        {ORDER_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tab-pill ${tab === t.id ? 'active' : ''}`}
            onClick={() => {
              setTab(t.id);
              setSelectedIds([]);
            }}
          >
            <span>{t.label}</span>
            <span className="tab-count">{countByStatus[t.id] ?? 0}</span>
          </button>
        ))}
      </div>

      {/* Search & Filter Toolbar */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260, flexWrap: 'wrap' }}>
            <div className="input-with-icon" style={{ flex: 1, minWidth: 240, maxWidth: 380 }}>
              <Search size={15} />
              <input
                className="input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã đơn, tên khách, SĐT, mã vận đơn..."
              />
            </div>

            <select
              className="select"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentMethod)}
              style={{ width: 'auto', minWidth: 180 }}
            >
              <option value="all">Tất cả phương thức TT</option>
              <option value="vnpay">VNPay QR</option>
              <option value="momo">Ví MoMo</option>
              <option value="zalopay">ZaloPay</option>
              <option value="vietqr">VietQR</option>
              <option value="cod">COD (Thu hộ)</option>
            </select>
          </div>

          {selectedIds.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--brand-text)' }}>
                Đã chọn {selectedIds.length} đơn:
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => {
                  bulkUpdateOrders(selectedIds, 'processing');
                  setSelectedIds([]);
                }}
              >
                Xác nhận & Đóng gói
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => {
                  bulkUpdateOrders(selectedIds, 'shipping');
                  setSelectedIds([]);
                }}
              >
                Bàn giao ĐVVC
              </button>
              <button
                type="button"
                className="btn btn-success-soft btn-xs"
                onClick={() => {
                  bulkUpdateOrders(selectedIds, 'completed');
                  setSelectedIds([]);
                }}
              >
                Hoàn thành
              </button>
            </div>
          )}
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 42 }}>
                  <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} />
                </th>
                <th>Mã đơn & Thời gian</th>
                <th>Khách hàng</th>
                <th>Sản phẩm</th>
                <th>Thanh toán</th>
                <th>Vận chuyển</th>
                <th>Tổng tiền</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const isSelected = selectedIds.includes(o.id);
                const firstItem = o.items[0];
                const extraCount = o.items.length - 1;
                return (
                  <tr
                    key={o.id}
                    className="clickable"
                    onClick={() => setSelectedOrderId(o.id)}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(o.id)}
                      />
                    </td>
                    <td>
                      <div className="mono" style={{ fontWeight: 700, color: 'var(--brand-text)' }}>
                        {o.code}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {formatDateTime(o.createdAt)} • {o.channel}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{o.customerName}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {o.customerPhone} • {o.province}
                      </div>
                    </td>
                    <td>
                      {firstItem && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <ProductThumb artKey={firstItem.artKey} size={34} radius={8} />
                          <div>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: 13,
                                maxWidth: 210,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {firstItem.productName}
                            </div>
                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                              SL: {firstItem.quantity}
                              {extraCount > 0 ? ` (+${extraCount} SP khác)` : ''}
                            </div>
                          </div>
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 12.5 }}>
                        {PAYMENT_LABEL[o.paymentMethod]}
                      </div>
                      <div style={{ marginTop: 3 }}>
                        <PaymentStatusBadge status={o.paymentStatus} />
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 12.5 }}>{o.carrier}</div>
                      <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {o.trackingCode}
                      </div>
                    </td>
                    <td className="tabular" style={{ fontWeight: 700 }}>
                      {formatVND(o.total)}
                    </td>
                    <td>
                      <OrderStatusBadge status={o.status} />
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                    Không tìm thấy đơn hàng nào khớp với bộ lọc hiện tại.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Slide-Over Drawer */}
      <Drawer
        open={Boolean(activeOrder)}
        onClose={() => setSelectedOrderId(null)}
        title={activeOrder ? `Chi tiết đơn hàng ${activeOrder.code}` : ''}
        subtitle={
          activeOrder
            ? `Đặt lúc ${formatDateTime(activeOrder.createdAt)} qua ${activeOrder.channel}`
            : ''
        }
        wide
        footer={
          activeOrder && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setInvoiceOrder(activeOrder)}
              >
                <Printer size={15} /> In phiếu giao hàng
              </button>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {activeOrder.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-danger-soft btn-sm"
                      onClick={() => updateOrderStatus(activeOrder.id, 'cancelled', 'Admin hủy đơn')}
                    >
                      <XCircle size={15} /> Hủy đơn
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        updateOrderStatus(activeOrder.id, 'processing', 'Đã xác nhận & chuyển kho đóng gói')
                      }
                    >
                      <CheckCircle2 size={15} /> Xác nhận đơn
                    </button>
                  </>
                )}

                {activeOrder.status === 'processing' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      updateOrderStatus(
                        activeOrder.id,
                        'shipping',
                        `Đã bàn giao cho ${activeOrder.carrier} (${activeOrder.trackingCode})`
                      )
                    }
                  >
                    <Truck size={15} /> Bàn giao {activeOrder.carrier}
                  </button>
                )}

                {activeOrder.status === 'shipping' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      updateOrderStatus(activeOrder.id, 'completed', 'Giao hàng & đối soát thành công')
                    }
                  >
                    <CheckCircle2 size={15} /> Đánh dấu Hoàn thành
                  </button>
                )}

                {activeOrder.status === 'refund_requested' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        updateOrderStatus(activeOrder.id, 'completed', 'Đã xử lý đổi size thành công')
                      }
                    >
                      Đổi hàng xong
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() =>
                        updateOrderStatus(activeOrder.id, 'cancelled', 'Đã hoàn tiền cho khách hàng')
                      }
                    >
                      <RotateCcw size={15} /> Duyệt hoàn tiền
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        }
      >
        {activeOrder && (
          <>
            {/* Status Header Card */}
            <div
              style={{
                padding: '14px 16px',
                borderRadius: 12,
                background: 'var(--bg-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <OrderStatusBadge status={activeOrder.status} />
                <PaymentStatusBadge status={activeOrder.paymentStatus} />
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                ĐVVC: <strong>{activeOrder.carrier}</strong> •{' '}
                <span className="mono">{activeOrder.trackingCode}</span>
              </div>
            </div>

            {/* Customer & Address */}
            <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>Thông tin nhận hàng</div>
              <div style={{ fontWeight: 600 }}>{activeOrder.customerName}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, color: 'var(--text-secondary)' }}>
                <Phone size={14} /> {activeOrder.customerPhone}
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7, fontSize: 13, color: 'var(--text-secondary)' }}>
                <MapPin size={14} style={{ marginTop: 2, flexShrink: 0 }} />
                <span>{activeOrder.shippingAddress}</span>
              </div>
            </div>

            {/* Order Items */}
            <div className="card" style={{ overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-color)', fontWeight: 700, fontSize: 13.5 }}>
                Sản phẩm trong đơn ({activeOrder.items.length})
              </div>
              <div style={{ padding: '4px 16px' }}>
                {activeOrder.items.map((item) => (
                  <div
                    key={item.sku}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 0',
                      borderBottom: '1px solid var(--border-color)',
                    }}
                  >
                    <ProductThumb artKey={item.artKey} size={44} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.productName}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Phân loại: {item.variantLabel} • <span className="mono">{item.sku}</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="tabular" style={{ fontWeight: 700 }}>
                        {formatVND(item.unitPrice * item.quantity)}
                      </div>
                      <div className="tabular" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {formatVND(item.unitPrice)} × {item.quantity}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ padding: '12px 16px', background: 'var(--bg-subtle)', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Tạm tính</span>
                  <span className="tabular">{formatVND(activeOrder.subtotal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>
                    Giảm giá {activeOrder.voucherCode ? `(${activeOrder.voucherCode})` : ''}
                  </span>
                  <span className="tabular" style={{ color: 'var(--success)' }}>
                    -{formatVND(activeOrder.discount)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Phí vận chuyển</span>
                  <span className="tabular">
                    {activeOrder.shippingFee === 0 ? 'Miễn phí' : formatVND(activeOrder.shippingFee)}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderTop: '1px dashed var(--border-strong)',
                    paddingTop: 8,
                    marginTop: 2,
                    fontSize: 15,
                    fontWeight: 800,
                  }}
                >
                  <span>Tổng thanh toán ({PAYMENT_LABEL[activeOrder.paymentMethod]})</span>
                  <span className="tabular" style={{ color: 'var(--brand-text)' }}>
                    {formatVND(activeOrder.total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 12 }}>
                Lịch sử xử lý đơn hàng
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {activeOrder.timeline.map((step, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        marginTop: 5,
                        flexShrink: 0,
                        background: step.done ? 'var(--brand)' : 'var(--border-strong)',
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: step.done ? 600 : 400, fontSize: 13 }}>
                        {step.label}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{step.timestamp}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Admin Note */}
            <div className="form-field">
              <label className="form-label">Ghi chú nội bộ (chỉ nhân viên thấy)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  value={noteDraft}
                  onChange={(e) =>
                    setNoteEdits((prev) => ({ ...prev, [activeOrder.id]: e.target.value }))
                  }
                  placeholder="Nhập ghi chú đóng gói hoặc lưu ý giao hàng..."
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => updateOrderNote(activeOrder.id, noteDraft)}
                >
                  Lưu
                </button>
              </div>
            </div>
          </>
        )}
      </Drawer>

      {/* Printable Shipping Invoice Modal */}
      <Modal
        open={Boolean(invoiceOrder)}
        onClose={() => setInvoiceOrder(null)}
        title="Phiếu giao hàng & Hóa đơn điện tử"
        subtitle={invoiceOrder ? `Mã đơn ${invoiceOrder.code}` : ''}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setInvoiceOrder(null)}>
              Đóng
            </button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> In phiếu ngay
            </button>
          </>
        }
      >
        {invoiceOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: 12 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16 }}>VELACART E-COMMERCE</div>
                <div style={{ color: 'var(--text-muted)' }}>Kho xuất hàng: TP. Hồ Chí Minh • Hotline: 1900 6868</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="mono" style={{ fontWeight: 800, fontSize: 15 }}>{invoiceOrder.code}</div>
                <div className="mono" style={{ color: 'var(--text-muted)' }}>Vận đơn: {invoiceOrder.trackingCode}</div>
              </div>
            </div>
            <div>
              <strong>Người nhận:</strong> {invoiceOrder.customerName} — {invoiceOrder.customerPhone}
              <br />
              <strong>Địa chỉ:</strong> {invoiceOrder.shippingAddress}
            </div>
            <table className="data-table" style={{ border: '1px solid var(--border-color)' }}>
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>SL</th>
                  <th>Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {invoiceOrder.items.map((it) => (
                  <tr key={it.sku}>
                    <td>
                      {it.productName} ({it.variantLabel})
                    </td>
                    <td className="tabular">{it.quantity}</td>
                    <td className="tabular">{formatVND(it.unitPrice * it.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 800, fontSize: 15 }}>
              <span>Tiền thu hộ (COD):</span>
              <span className="tabular">
                {invoiceOrder.paymentStatus === 'paid' ? '0 ₫ (Đã thanh toán)' : formatVND(invoiceOrder.total)}
              </span>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Manual Order Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo đơn hàng thủ công"
        subtitle="Dành cho đơn đặt qua Hotline, Zalo OA hoặc khách sỉ"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
              Hủy
            </button>
            <button type="button" className="btn btn-primary" onClick={handleCreateManualOrder}>
              <FileText size={15} /> Tạo đơn hàng
            </button>
          </>
        }
      >
        <div className="form-field">
          <label className="form-label">Khách hàng</label>
          <select
            className="select"
            value={manualCustomerId}
            onChange={(e) => setManualCustomerId(e.target.value)}
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.phone} ({c.province})
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label className="form-label">Sản phẩm</label>
          <select
            className="select"
            value={manualProductId}
            onChange={(e) => setManualProductId(e.target.value)}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatVND(p.price)} (Tồn: {p.stock})
              </option>
            ))}
          </select>
        </div>

        <div className="grid-3">
          <div className="form-field">
            <label className="form-label">Số lượng</label>
            <input
              type="number"
              min={1}
              className="input"
              value={manualQty}
              onChange={(e) => setManualQty(Number(e.target.value) || 1)}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Đơn vị vận chuyển</label>
            <select
              className="select"
              value={manualCarrier}
              onChange={(e) => setManualCarrier(e.target.value as ShippingCarrier)}
            >
              <option value="GHN">GHN</option>
              <option value="GHTK">GHTK</option>
              <option value="Viettel Post">Viettel Post</option>
              <option value="SPX Express">SPX Express</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Thanh toán</label>
            <select
              className="select"
              value={manualPayment}
              onChange={(e) => setManualPayment(e.target.value as PaymentMethod)}
            >
              <option value="cod">COD</option>
              <option value="vietqr">VietQR</option>
              <option value="vnpay">VNPay</option>
              <option value="momo">MoMo</option>
            </select>
          </div>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 10,
            background: 'var(--bg-subtle)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
          }}
        >
          <Package size={16} />
          <span>
            Tổng dự kiến:{' '}
            <strong className="tabular">
              {formatVND(
                (products.find((p) => p.id === manualProductId)?.price ?? 0) * Math.max(1, manualQty)
              )}
            </strong>
          </span>
        </div>
      </Modal>
    </div>
  );
}
