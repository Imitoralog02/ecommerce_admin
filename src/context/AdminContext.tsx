import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AdminContext } from './adminStore';
import {
  INITIAL_BANNERS,
  INITIAL_CATEGORIES,
  INITIAL_CUSTOMERS,
  INITIAL_FLASH_SALES,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_PUSH_CAMPAIGNS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
  INITIAL_STAFF,
  INITIAL_STOCK_LOGS,
  INITIAL_TICKETS,
  INITIAL_VOUCHERS,
} from '../data/mockData';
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

const STORAGE_KEY = 'velacart_admin_state_v1';
const THEME_KEY = 'velacart_admin_theme';

interface PersistedState {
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
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        products: parsed.products ?? INITIAL_PRODUCTS,
        categories: parsed.categories ?? INITIAL_CATEGORIES,
        orders: parsed.orders ?? INITIAL_ORDERS,
        customers: parsed.customers ?? INITIAL_CUSTOMERS,
        vouchers: parsed.vouchers ?? INITIAL_VOUCHERS,
        flashSales: parsed.flashSales ?? INITIAL_FLASH_SALES,
        banners: parsed.banners ?? INITIAL_BANNERS,
        pushCampaigns: parsed.pushCampaigns ?? INITIAL_PUSH_CAMPAIGNS,
        reviews: parsed.reviews ?? INITIAL_REVIEWS,
        tickets: parsed.tickets ?? INITIAL_TICKETS,
        stockLogs: parsed.stockLogs ?? INITIAL_STOCK_LOGS,
        staff: parsed.staff ?? INITIAL_STAFF,
        settings: parsed.settings ?? INITIAL_SETTINGS,
        notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    products: INITIAL_PRODUCTS,
    categories: INITIAL_CATEGORIES,
    orders: INITIAL_ORDERS,
    customers: INITIAL_CUSTOMERS,
    vouchers: INITIAL_VOUCHERS,
    flashSales: INITIAL_FLASH_SALES,
    banners: INITIAL_BANNERS,
    pushCampaigns: INITIAL_PUSH_CAMPAIGNS,
    reviews: INITIAL_REVIEWS,
    tickets: INITIAL_TICKETS,
    stockLogs: INITIAL_STOCK_LOGS,
    staff: INITIAL_STAFF,
    settings: INITIAL_SETTINGS,
    notifications: INITIAL_NOTIFICATIONS,
  };
}

const STATUS_LABEL_MAP: Record<OrderStatus, string> = {
  pending: 'Chờ xác nhận',
  processing: 'Đang đóng gói',
  shipping: 'Đang giao hàng',
  completed: 'Đã hoàn thành',
  refund_requested: 'Yêu cầu hoàn / đổi',
  cancelled: 'Đã hủy',
};

export function AdminProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [dataMode, setDataMode] = useState<'live' | 'demo'>(() => localStorage.getItem('admin_data_mode') === 'demo' ? 'demo' : 'live');
  const [activePage, setActivePage] = useState<NavPageId>(() => localStorage.getItem('admin_data_mode') === 'demo' ? 'overview' : 'products');
  const [dateRange, setDateRange] = useState<DateRangePreset>('7d');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [liveTarget,setLiveTarget] = useState<{page:'products'|'customers'|'orders'|'promotions'|'app_storefront';id:string}|null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => { localStorage.setItem('admin_data_mode', dataMode); }, [dataMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
  }, [state]);

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, message?: string, variant: ToastItem['variant'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, message, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const openOrderInOrdersPage = useCallback((orderId: string) => {
    setSelectedOrderId(orderId);
    setActivePage('orders');
  }, []);

  // Products
  const saveProduct = useCallback(
    (product: Product) => {
      setState((prev) => {
        const exists = prev.products.some((p) => p.id === product.id);
        const computedStock =
          product.warehouseStock.hcm + product.warehouseStock.hn + product.warehouseStock.dn;
        const normalized: Product = {
          ...product,
          stock: computedStock,
          status: computedStock === 0 && product.status === 'active' ? 'out_of_stock' : product.status,
          updatedAt: new Date().toISOString(),
        };
        const products = exists
          ? prev.products.map((p) => (p.id === product.id ? normalized : p))
          : [normalized, ...prev.products];
        return { ...prev, products };
      });
      pushToast('Đã lưu sản phẩm', product.name, 'success');
    },
    [pushToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }));
      pushToast('Đã xóa sản phẩm khỏi danh mục', undefined, 'info');
    },
    [pushToast]
  );

  const bulkUpdateProductStatus = useCallback(
    (ids: string[], status: Product['status']) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          ids.includes(p.id) ? { ...p, status, updatedAt: new Date().toISOString() } : p
        ),
      }));
      pushToast(`Đã cập nhật ${ids.length} sản phẩm`, undefined, 'success');
    },
    [pushToast]
  );

  const bulkDeleteProducts = useCallback(
    (ids: string[]) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => !ids.includes(p.id)),
      }));
      pushToast(`Đã xóa ${ids.length} sản phẩm đã chọn`, undefined, 'info');
    },
    [pushToast]
  );

  // Inventory
  const adjustStock = useCallback(
    ({
      productId,
      warehouse,
      delta,
      type,
      reason,
    }: {
      productId: string;
      warehouse: 'hcm' | 'hn' | 'dn';
      delta: number;
      type: StockLog['type'];
      reason: string;
    }) => {
      const warehouseNameMap: Record<'hcm' | 'hn' | 'dn', StockLog['warehouse']> = {
        hcm: 'Kho Tổng TP.HCM',
        hn: 'Kho Hà Nội',
        dn: 'Kho Đà Nẵng',
      };
      setState((prev) => {
        let updatedProduct: Product | null = null;
        const products = prev.products.map((p) => {
          if (p.id !== productId) return p;
          const nextWh = {
            ...p.warehouseStock,
            [warehouse]: Math.max(0, p.warehouseStock[warehouse] + delta),
          };
          const nextTotal = nextWh.hcm + nextWh.hn + nextWh.dn;
          const nextStatus =
            nextTotal === 0
              ? 'out_of_stock'
              : p.status === 'out_of_stock' && nextTotal > 0
                ? 'active'
                : p.status;
          updatedProduct = {
            ...p,
            warehouseStock: nextWh,
            stock: nextTotal,
            status: nextStatus,
            updatedAt: new Date().toISOString(),
          };
          return updatedProduct;
        });

        if (!updatedProduct) return prev;
        const pRef: Product = updatedProduct;
        const log: StockLog = {
          id: `log-${Date.now()}`,
          productId: pRef.id,
          productName: pRef.name,
          sku: pRef.sku,
          warehouse: warehouseNameMap[warehouse],
          type,
          delta,
          afterStock: pRef.stock,
          reason: reason || 'Điều chỉnh tồn kho thủ công',
          actor: 'Trần Quang Huy (Admin)',
          timestamp: new Date().toISOString(),
        };
        return { ...prev, products, stockLogs: [log, ...prev.stockLogs] };
      });
      pushToast('Đã cập nhật tồn kho', reason, 'success');
    },
    [pushToast]
  );

  // Categories
  const saveCategory = useCallback(
    (cat: Category) => {
      setState((prev) => {
        const exists = prev.categories.some((c) => c.id === cat.id);
        const categories = exists
          ? prev.categories.map((c) => (c.id === cat.id ? cat : c))
          : [...prev.categories, cat];
        return { ...prev, categories };
      });
      pushToast('Đã lưu danh mục', cat.name, 'success');
    },
    [pushToast]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
      }));
      pushToast('Đã xóa danh mục', undefined, 'info');
    },
    [pushToast]
  );

  const toggleCategoryVisibility = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === id ? { ...c, visibleOnApp: !c.visibleOnApp } : c
        ),
      }));
      pushToast('Đã cập nhật hiển thị trên Mobile App', undefined, 'info');
    },
    [pushToast]
  );

  // Orders
  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus, note?: string) => {
      const nowLabel = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const dayLabel = new Date().toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
      });

      setState((prev) => {
        const orders = prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          const nextPaymentStatus =
            status === 'completed'
              ? 'paid'
              : status === 'cancelled' && o.paymentStatus === 'paid'
                ? 'refunded'
                : o.paymentStatus;

          const newTimeline = [
            ...o.timeline.map((step) => ({ ...step, done: true })),
            {
              label: note || `Chuyển trạng thái: ${STATUS_LABEL_MAP[status]}`,
              timestamp: `${nowLabel} ${dayLabel}`,
              done: true,
            },
          ];

          return {
            ...o,
            status,
            paymentStatus: nextPaymentStatus,
            updatedAt: new Date().toISOString(),
            timeline: newTimeline,
          };
        });
        return { ...prev, orders };
      });
      pushToast('Cập nhật đơn hàng thành công', `Trạng thái: ${STATUS_LABEL_MAP[status]}`, 'success');
    },
    [pushToast]
  );

  const bulkUpdateOrders = useCallback(
    (orderIds: string[], status: OrderStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          orderIds.includes(o.id)
            ? {
                ...o,
                status,
                paymentStatus: status === 'completed' ? 'paid' : o.paymentStatus,
                updatedAt: new Date().toISOString(),
              }
            : o
        ),
      }));
      pushToast(
        `Đã xử lý hàng loạt ${orderIds.length} đơn`,
        `Chuyển sang: ${STATUS_LABEL_MAP[status]}`,
        'success'
      );
    },
    [pushToast]
  );

  const updateOrderNote = useCallback(
    (orderId: string, note: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, adminNote: note } : o)),
      }));
      pushToast('Đã lưu ghi chú đơn hàng', undefined, 'info');
    },
    [pushToast]
  );

  const createManualOrder = useCallback(
    (order: Order) => {
      setState((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
      }));
      pushToast('Đã tạo đơn hàng mới', order.code, 'success');
    },
    [pushToast]
  );

  // Customers
  const updateCustomer = useCallback(
    (customer: Customer) => {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === customer.id ? customer : c)),
      }));
      pushToast('Đã cập nhật hồ sơ khách hàng', customer.name, 'success');
    },
    [pushToast]
  );

  const toggleCustomerStatus = useCallback(
    (customerId: string) => {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId
            ? { ...c, status: c.status === 'active' ? 'blocked' : 'active' }
            : c
        ),
      }));
      pushToast('Đã thay đổi trạng thái tài khoản khách hàng', undefined, 'info');
    },
    [pushToast]
  );

  const adjustCustomerPoints = useCallback(
    (customerId: string, delta: number) => {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId
            ? { ...c, loyaltyPoints: Math.max(0, c.loyaltyPoints + delta) }
            : c
        ),
      }));
      pushToast('Đã cập nhật điểm thành viên', `${delta > 0 ? '+' : ''}${delta} điểm`, 'success');
    },
    [pushToast]
  );

  // Promotions
  const saveVoucher = useCallback(
    (voucher: Voucher) => {
      setState((prev) => {
        const exists = prev.vouchers.some((v) => v.id === voucher.id);
        const vouchers = exists
          ? prev.vouchers.map((v) => (v.id === voucher.id ? voucher : v))
          : [voucher, ...prev.vouchers];
        return { ...prev, vouchers };
      });
      pushToast('Đã lưu mã giảm giá', voucher.code, 'success');
    },
    [pushToast]
  );

  const toggleVoucherActive = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        vouchers: prev.vouchers.map((v) => (v.id === id ? { ...v, active: !v.active } : v)),
      }));
      pushToast('Đã cập nhật trạng thái voucher', undefined, 'info');
    },
    [pushToast]
  );

  const deleteVoucher = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        vouchers: prev.vouchers.filter((v) => v.id !== id),
      }));
      pushToast('Đã xóa mã giảm giá', undefined, 'info');
    },
    [pushToast]
  );

  const saveFlashSale = useCallback(
    (fs: FlashSaleCampaign) => {
      setState((prev) => {
        const exists = prev.flashSales.some((f) => f.id === fs.id);
        const flashSales = exists
          ? prev.flashSales.map((f) => (f.id === fs.id ? fs : f))
          : [fs, ...prev.flashSales];
        return { ...prev, flashSales };
      });
      pushToast('Đã lưu chiến dịch Flash Sale', fs.name, 'success');
    },
    [pushToast]
  );

  const toggleFlashSaleStatus = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        flashSales: prev.flashSales.map((fs) => {
          if (fs.id !== id) return fs;
          const next: FlashSaleCampaign['status'] =
            fs.status === 'live' ? 'ended' : fs.status === 'upcoming' ? 'live' : 'upcoming';
          return { ...fs, status: next };
        }),
      }));
      pushToast('Đã cập nhật trạng thái Flash Sale', undefined, 'info');
    },
    [pushToast]
  );

  // App storefront & Push
  const saveBanner = useCallback(
    (banner: AppBanner) => {
      setState((prev) => {
        const exists = prev.banners.some((b) => b.id === banner.id);
        const banners = exists
          ? prev.banners.map((b) => (b.id === banner.id ? banner : b))
          : [...prev.banners, banner];
        return { ...prev, banners };
      });
      pushToast('Đã cập nhật banner trên Mobile App', banner.title, 'success');
    },
    [pushToast]
  );

  const deleteBanner = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        banners: prev.banners.filter((b) => b.id !== id),
      }));
      pushToast('Đã xóa banner', undefined, 'info');
    },
    [pushToast]
  );

  const toggleBannerActive = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        banners: prev.banners.map((b) => (b.id === id ? { ...b, active: !b.active } : b)),
      }));
      pushToast('Đã bật/tắt banner trên App', undefined, 'info');
    },
    [pushToast]
  );

  const moveBanner = useCallback((id: string, dir: 'up' | 'down') => {
    setState((prev) => {
      const sorted = [...prev.banners].sort((a, b) => a.position - b.position);
      const idx = sorted.findIndex((b) => b.id === id);
      if (idx === -1) return prev;
      const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= sorted.length) return prev;
      const tempPos = sorted[idx].position;
      sorted[idx] = { ...sorted[idx], position: sorted[swapIdx].position };
      sorted[swapIdx] = { ...sorted[swapIdx], position: tempPos };
      return { ...prev, banners: sorted.sort((a, b) => a.position - b.position) };
    });
  }, []);

  const sendPushCampaign = useCallback(
    (campaign: PushCampaign) => {
      setState((prev) => ({
        ...prev,
        pushCampaigns: [campaign, ...prev.pushCampaigns],
      }));
      pushToast(
        campaign.status === 'sent' ? 'Đã gửi Push Notification!' : 'Đã lên lịch gửi Push',
        campaign.title,
        'success'
      );
    },
    [pushToast]
  );

  // Reviews & Support
  const updateReviewStatus = useCallback(
    (id: string, status: ProductReview['status']) => {
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) => (r.id === id ? { ...r, status } : r)),
      }));
      pushToast('Đã cập nhật trạng thái đánh giá', undefined, 'info');
    },
    [pushToast]
  );

  const replyToReview = useCallback(
    (id: string, reply: string) => {
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === id ? { ...r, shopReply: reply, status: 'published' } : r
        ),
      }));
      pushToast('Đã gửi phản hồi đánh giá', undefined, 'success');
    },
    [pushToast]
  );

  const replyToTicket = useCallback(
    (id: string, text: string) => {
      const time = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === id
            ? {
                ...t,
                status: t.status === 'open' ? 'in_progress' : t.status,
                messages: [...t.messages, { sender: 'admin', text, time }],
              }
            : t
        ),
      }));
      pushToast('Đã gửi phản hồi cho khách hàng', undefined, 'success');
    },
    [pushToast]
  );

  const updateTicketStatus = useCallback(
    (id: string, status: SupportTicket['status']) => {
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) => (t.id === id ? { ...t, status } : t)),
      }));
      pushToast('Đã cập nhật trạng thái yêu cầu hỗ trợ', undefined, 'info');
    },
    [pushToast]
  );

  // Notifications & Settings
  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const updateSettings = useCallback(
    (next: StoreSettings) => {
      setState((prev) => ({ ...prev, settings: next }));
      pushToast('Đã lưu cài đặt hệ thống', undefined, 'success');
    },
    [pushToast]
  );

  const addStaffMember = useCallback(
    (member: StaffMember) => {
      setState((prev) => ({
        ...prev,
        staff: [...prev.staff, member],
      }));
      pushToast('Đã thêm nhân sự quản trị', member.name, 'success');
    },
    [pushToast]
  );

  const removeStaffMember = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        staff: prev.staff.filter((s) => s.id !== id),
      }));
      pushToast('Đã thu hồi quyền truy cập nhân sự', undefined, 'info');
    },
    [pushToast]
  );

  const resetAllData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      products: INITIAL_PRODUCTS,
      categories: INITIAL_CATEGORIES,
      orders: INITIAL_ORDERS,
      customers: INITIAL_CUSTOMERS,
      vouchers: INITIAL_VOUCHERS,
      flashSales: INITIAL_FLASH_SALES,
      banners: INITIAL_BANNERS,
      pushCampaigns: INITIAL_PUSH_CAMPAIGNS,
      reviews: INITIAL_REVIEWS,
      tickets: INITIAL_TICKETS,
      stockLogs: INITIAL_STOCK_LOGS,
      staff: INITIAL_STAFF,
      settings: INITIAL_SETTINGS,
      notifications: INITIAL_NOTIFICATIONS,
    });
    pushToast('Đã khôi phục toàn bộ dữ liệu mẫu', undefined, 'info');
  }, [pushToast]);

  return (
    <AdminContext.Provider
      value={{
        dataMode,
        setDataMode,
        activePage,
        setActivePage,
        dateRange,
        setDateRange,
        theme,
        toggleTheme,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileMenuOpen,
        setMobileMenuOpen,
        commandOpen,
        setCommandOpen,
        selectedOrderId,
        setSelectedOrderId,
        liveTarget,
        setLiveTarget,
        openOrderInOrdersPage,
        ...state,
        toasts,
        pushToast,
        dismissToast,
        saveProduct,
        deleteProduct,
        bulkUpdateProductStatus,
        bulkDeleteProducts,
        adjustStock,
        saveCategory,
        deleteCategory,
        toggleCategoryVisibility,
        updateOrderStatus,
        bulkUpdateOrders,
        updateOrderNote,
        createManualOrder,
        updateCustomer,
        toggleCustomerStatus,
        adjustCustomerPoints,
        saveVoucher,
        toggleVoucherActive,
        deleteVoucher,
        saveFlashSale,
        toggleFlashSaleStatus,
        saveBanner,
        deleteBanner,
        toggleBannerActive,
        moveBanner,
        sendPushCampaign,
        updateReviewStatus,
        replyToReview,
        replyToTicket,
        updateTicketStatus,
        markAllNotificationsRead,
        markNotificationRead,
        updateSettings,
        addStaffMember,
        removeStaffMember,
        resetAllData,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}
