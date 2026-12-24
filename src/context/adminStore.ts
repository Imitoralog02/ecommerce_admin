import { createContext, useContext } from 'react';
import type {
  AdminNotification,
  AppBanner,
  Category,
  Customer,
  DateRangePreset,
  FlashSaleCampaign,
  NavPageId,
  Order,
  OrderStatus,
  Product,
  ProductReview,
  PushCampaign,
  StaffMember,
  StockLog,
  StoreSettings,
  SupportTicket,
  ToastItem,
  Voucher,
} from '../types/ecommerce';

export interface AdminContextValue {
  dataMode: 'live' | 'demo';
  setDataMode: (mode: 'live' | 'demo') => void;
  activePage: NavPageId;
  setActivePage: (page: NavPageId) => void;
  dateRange: DateRangePreset;
  setDateRange: (range: DateRangePreset) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (v: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;
  selectedOrderId: string | null;
  setSelectedOrderId: (id: string | null) => void;
  liveTarget: { page: 'products' | 'customers' | 'orders' | 'promotions' | 'app_storefront'; id: string } | null;
  setLiveTarget: (target: { page: 'products' | 'customers' | 'orders' | 'promotions' | 'app_storefront'; id: string } | null) => void;
  openOrderInOrdersPage: (orderId: string) => void;

  // Data collections
  products: Product[];
  categories: Category[];
  orders: Order[];
  customers: Customer[];
  vouchers: Voucher[];
  flashSales: FlashSaleCampaign[];
  banners: AppBanner[];
  pushCampaigns: PushCampaign[];
  reviews: ProductReview[];
  tickets: SupportTicket[];
  stockLogs: StockLog[];
  staff: StaffMember[];
  settings: StoreSettings;
  notifications: AdminNotification[];
  toasts: ToastItem[];

  // Toast
  pushToast: (title: string, message?: string, variant?: ToastItem['variant']) => void;
  dismissToast: (id: string) => void;

  // Product actions
  saveProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  bulkUpdateProductStatus: (ids: string[], status: Product['status']) => void;
  bulkDeleteProducts: (ids: string[]) => void;

  // Inventory actions
  adjustStock: (params: {
    productId: string;
    warehouse: 'hcm' | 'hn' | 'dn';
    delta: number;
    type: StockLog['type'];
    reason: string;
  }) => void;

  // Category actions
  saveCategory: (cat: Category) => void;
  deleteCategory: (id: string) => void;
  toggleCategoryVisibility: (id: string) => void;

  // Order actions
  updateOrderStatus: (orderId: string, status: OrderStatus, note?: string) => void;
  bulkUpdateOrders: (orderIds: string[], status: OrderStatus) => void;
  updateOrderNote: (orderId: string, note: string) => void;
  createManualOrder: (order: Order) => void;

  // Customer actions
  updateCustomer: (customer: Customer) => void;
  toggleCustomerStatus: (customerId: string) => void;
  adjustCustomerPoints: (customerId: string, delta: number) => void;

  // Promotions actions
  saveVoucher: (voucher: Voucher) => void;
  toggleVoucherActive: (id: string) => void;
  deleteVoucher: (id: string) => void;
  saveFlashSale: (fs: FlashSaleCampaign) => void;
  toggleFlashSaleStatus: (id: string) => void;

  // App storefront & Push actions
  saveBanner: (banner: AppBanner) => void;
  deleteBanner: (id: string) => void;
  toggleBannerActive: (id: string) => void;
  moveBanner: (id: string, dir: 'up' | 'down') => void;
  sendPushCampaign: (campaign: PushCampaign) => void;

  // Reviews & Support actions
  updateReviewStatus: (id: string, status: ProductReview['status']) => void;
  replyToReview: (id: string, reply: string) => void;
  replyToTicket: (id: string, text: string) => void;
  updateTicketStatus: (id: string, status: SupportTicket['status']) => void;

  // Notifications & Settings
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  updateSettings: (next: StoreSettings) => void;
  addStaffMember: (member: StaffMember) => void;
  removeStaffMember: (id: string) => void;
  resetAllData: () => void;
}

export const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used within AdminProvider');
  }
  return ctx;
}
