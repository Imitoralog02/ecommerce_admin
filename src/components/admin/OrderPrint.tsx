import type { BackendOrder } from '../../api/adminOrders';
import { Modal } from '../ui/Modal';
import { Printer } from 'lucide-react';
import { formatDateTime, formatVND } from '../../utils/format';

export function OrderPrint({ order, close }: { order: BackendOrder; close: () => void }) {
  const document = <>
    <h1>NÉORA</h1><h2>Phiếu đơn hàng & giao nhận</h2>
    <p>Mã đơn: {order.id}</p><p>Ngày đặt: {formatDateTime(order.createdAt)}</p>
    <p><strong>Người nhận:</strong> {order.recipientName} · {order.phone}</p><p><strong>Địa chỉ:</strong> {order.addressLine}</p>
    <p>Vận đơn: {order.trackingNumber || 'Chưa có'} · Thanh toán: {['COD', 'CASH_ON_DELIVERY'].includes(order.paymentType) ? 'Thu hộ COD' : order.paymentType}</p>
    <table className="data-table"><thead><tr><th>Sản phẩm</th><th>Size / Màu</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody>{order.items.map((item, index) => <tr key={index}><td>{item.title}</td><td>{item.selectedSize} / {item.selectedColor}</td><td>{item.quantity}</td><td>{formatVND(item.unitPrice)}</td><td>{formatVND(item.subtotal ?? item.unitPrice * item.quantity)}</td></tr>)}</tbody></table>
    {order.subtotal !== undefined && <p>Tiền hàng: {formatVND(order.subtotal)}</p>}{order.discount !== undefined && <p>Giảm giá: {formatVND(order.discount)}</p>}{order.shippingFee !== undefined && <p>Phí giao hàng: {formatVND(order.shippingFee)}</p>}
    <h3>Tổng thanh toán: {formatVND(order.total)}</h3><p>Phiếu nội bộ phục vụ đóng gói và giao nhận. Tình trạng thu tiền được xác nhận riêng bằng biên nhận COD.</p>
  </>;
  return <><Modal open onClose={close} title="Phiếu đơn hàng" large footer={<button className="btn btn-primary" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />In phiếu</button>}><div className="table-wrap">{document}</div></Modal><div className="live-print-document">{document}</div></>;
}
