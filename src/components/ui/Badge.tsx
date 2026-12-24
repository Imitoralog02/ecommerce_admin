import type { ReactNode } from 'react';
import type { CustomerTier, OrderStatus, PaymentStatus, ProductStatus } from '../../types/ecommerce';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'neutral';

export function Badge({
  tone = 'neutral',
  dot = false,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  children: ReactNode;
}) {
  return (
    <span className={`badge badge-${tone}`}>
      {dot && <span className="badge-dot" />}
      {children}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  switch (status) {
    case 'pending':
      return (
        <Badge tone="warning" dot>
          Chờ xác nhận
        </Badge>
      );
    case 'processing':
      return (
        <Badge tone="info" dot>
          Đang đóng gói
        </Badge>
      );
    case 'shipping':
      return (
        <Badge tone="purple" dot>
          Đang giao
        </Badge>
      );
    case 'completed':
      return (
        <Badge tone="success" dot>
          Hoàn thành
        </Badge>
      );
    case 'refund_requested':
      return (
        <Badge tone="danger" dot>
          Yêu cầu hoàn / đổi
        </Badge>
      );
    case 'cancelled':
      return (
        <Badge tone="neutral" dot>
          Đã hủy
        </Badge>
      );
  }
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  switch (status) {
    case 'paid':
      return <Badge tone="success">Đã thanh toán</Badge>;
    case 'unpaid':
      return <Badge tone="warning">Chờ thu hộ (COD)</Badge>;
    case 'refunded':
      return <Badge tone="neutral">Đã hoàn tiền</Badge>;
  }
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  switch (status) {
    case 'active':
      return (
        <Badge tone="success" dot>
          Đang bán
        </Badge>
      );
    case 'draft':
      return (
        <Badge tone="neutral" dot>
          Bản nháp
        </Badge>
      );
    case 'out_of_stock':
      return (
        <Badge tone="danger" dot>
          Hết hàng
        </Badge>
      );
    case 'archived':
      return (
        <Badge tone="warning" dot>
          Ngừng bán
        </Badge>
      );
  }
}

export function CustomerTierBadge({ tier }: { tier: CustomerTier }) {
  switch (tier) {
    case 'diamond':
      return <Badge tone="purple">💎 Kim Cương</Badge>;
    case 'gold':
      return <Badge tone="warning">★ Thành viên Vàng</Badge>;
    case 'silver':
      return <Badge tone="info">Bạc Thân thiết</Badge>;
    case 'new':
      return <Badge tone="success">Khách mới</Badge>;
    case 'at_risk':
      return <Badge tone="danger">Nguy cơ rời bỏ</Badge>;
  }
}
