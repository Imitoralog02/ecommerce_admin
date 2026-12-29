import { createContext, useContext } from 'react';
import type { DateRangePreset, NavPageId, ToastItem } from '../types/ecommerce';

export type LiveTarget = {
  page: 'products' | 'customers' | 'orders' | 'promotions' | 'app_storefront';
  id: string;
};

/** Presentation state only. Business records and permissions come from APIs. */
export interface AdminContextValue {
  activePage: NavPageId;
  setActivePage: (page: NavPageId) => void;
  dateRange: DateRangePreset;
  setDateRange: (range: DateRangePreset) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  selectedOrderId: string | null;
  setSelectedOrderId: (id: string | null) => void;
  liveTarget: LiveTarget | null;
  setLiveTarget: (target: LiveTarget | null) => void;
  toasts: ToastItem[];
  pushToast: (title: string, message?: string, variant?: ToastItem['variant']) => void;
  dismissToast: (id: string) => void;
}

export const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminContextValue {
  const context = useContext(AdminContext);
  if (!context) throw new Error('useAdmin must be used within AdminProvider');
  return context;
}
