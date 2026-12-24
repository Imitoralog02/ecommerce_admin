export type NavPageId =
  | 'overview'
  | 'orders'
  | 'returns'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'customers'
  | 'promotions'
  | 'app_storefront'
  | 'reviews_support'
  | 'analytics'
  | 'settings';

export type DateRangePreset = 'today' | '7d' | '30d' | 'quarter';

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipping'
  | 'completed'
  | 'refund_requested'
  | 'cancelled';

export type PaymentMethod = 'vnpay' | 'momo' | 'cod' | 'zalopay' | 'vietqr';
export type PaymentStatus = 'paid' | 'unpaid' | 'refunded';
export type ShippingCarrier = 'GHN' | 'GHTK' | 'Viettel Post' | 'SPX Express';

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  variantLabel: string;
  quantity: number;
  unitPrice: number;
  artKey: string;
}

export interface OrderTimelineStep {
  label: string;
  timestamp: string;
  note?: string;
  done: boolean;
}

export interface Order {
  id: string;
  code: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  province: string;
  channel: 'App iOS' | 'App Android' | 'Web Mobile';
  items: OrderItem[];
  subtotal: number;
  discount: number;
  voucherCode?: string;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  carrier: ShippingCarrier;
  trackingCode: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  adminNote: string;
  timeline: OrderTimelineStep[];
}

export type ProductStatus = 'active' | 'draft' | 'out_of_stock' | 'archived';

export interface ProductVariant {
  id: string;
  label: string;
  sku: string;
  price: number;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  categoryId: string;
  brand: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  warehouseStock: {
    hcm: number;
    hn: number;
    dn: number;
  };
  soldCount: number;
  rating: number;
  reviewCount: number;
  status: ProductStatus;
  badge?: 'Mới' | 'Bán chạy' | 'Flash Sale' | 'Nổi bật';
  artKey: string;
  imageUrl?: string;
  description: string;
  variants: ProductVariant[];
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  iconKey: string;
  color: string;
  displayOrder: number;
  visibleOnApp: boolean;
  description: string;
}

export type CustomerTier = 'diamond' | 'gold' | 'silver' | 'new' | 'at_risk';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  tier: CustomerTier;
  device: 'iOS' | 'Android';
  appVersion: string;
  totalSpent: number;
  orderCount: number;
  loyaltyPoints: number;
  province: string;
  address: string;
  status: 'active' | 'blocked';
  joinedAt: string;
  lastOrderAt: string;
  note: string;
}

export type VoucherType = 'percent' | 'fixed' | 'freeship';

export interface Voucher {
  id: string;
  code: string;
  title: string;
  type: VoucherType;
  value: number;
  maxDiscount?: number;
  minOrderValue: number;
  usageLimit: number;
  usedCount: number;
  targetAudience: 'all' | 'new_user' | 'app_only' | 'vip';
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface FlashSaleItem {
  productId: string;
  discountPercent: number;
  flashPrice: number;
  flashStock: number;
  soldFlash: number;
}

export interface FlashSaleCampaign {
  id: string;
  name: string;
  timeSlot: string;
  date: string;
  status: 'live' | 'upcoming' | 'ended';
  items: FlashSaleItem[];
}

export interface AppBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  deepLink: string;
  gradient: string;
  badgeText: string;
  position: number;
  active: boolean;
  clicks: number;
}

export interface PushCampaign {
  id: string;
  title: string;
  body: string;
  audience: 'all' | 'vip' | 'abandoned_cart' | 'inactive_7d';
  deepLink: string;
  status: 'sent' | 'scheduled';
  sentAt: string;
  deliveredCount: number;
  openRate: number;
  ctr: number;
}

export interface ProductReview {
  id: string;
  productId: string;
  productName: string;
  artKey: string;
  customerName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  hasMedia: boolean;
  createdAt: string;
  status: 'pending' | 'published' | 'hidden';
  shopReply?: string;
}

export interface TicketMessage {
  sender: 'customer' | 'admin';
  text: string;
  time: string;
}

export interface SupportTicket {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  orderCode?: string;
  topic: 'Đổi trả / Hoàn tiền' | 'Vận chuyển' | 'Lỗi thanh toán' | 'Tư vấn sản phẩm';
  priority: 'high' | 'medium' | 'low';
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
  messages: TicketMessage[];
}

export interface StockLog {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  warehouse: 'Kho Tổng TP.HCM' | 'Kho Hà Nội' | 'Kho Đà Nẵng';
  type: 'import' | 'export' | 'adjust' | 'order';
  delta: number;
  afterStock: number;
  reason: string;
  actor: string;
  timestamp: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: 'Super Admin' | 'Quản lý Đơn hàng' | 'Thủ kho' | 'CSKH & Marketing';
  status: 'active' | 'invited';
  lastActive: string;
}

export interface StoreSettings {
  appName: string;
  hotline: string;
  supportEmail: string;
  currency: string;
  vatPercent: number;
  freeShipThreshold: number;
  lowStockThreshold: number;
  appVersionIOS: string;
  appVersionAndroid: string;
  maintenanceMode: boolean;
  paymentGateways: {
    vnpay: boolean;
    momo: boolean;
    zalopay: boolean;
    cod: boolean;
    vietqr: boolean;
  };
  carriers: {
    ghn: { enabled: boolean; baseFee: number };
    ghtk: { enabled: boolean; baseFee: number };
    viettelPost: { enabled: boolean; baseFee: number };
    spx: { enabled: boolean; baseFee: number };
  };
}

export interface AdminNotification {
  id: string;
  title: string;
  description: string;
  time: string;
  type: 'order' | 'stock' | 'refund' | 'system';
  read: boolean;
  targetPage: NavPageId;
}

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  variant: 'success' | 'info' | 'warning' | 'danger';
}

export interface RevenueSeriesPoint {
  prevOrders?: number;
  label: string;
  revenue: number;
  prevRevenue: number;
  orders: number;
}
