import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AdminContext } from './adminStore';
import type { LiveTarget } from './adminStore';
import type { DateRangePreset, NavPageId, ToastItem } from '../types/ecommerce';

const THEME_KEY = 'neora_admin_theme';
const LEGACY_THEME_KEY = 'velacart_admin_theme';

function readTheme(): 'light' | 'dark' {
  try {
    return (localStorage.getItem(THEME_KEY) ?? localStorage.getItem(LEGACY_THEME_KEY)) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const [activePage, setActivePage] = useState<NavPageId>('products');
  const [dateRange, setDateRange] = useState<DateRangePreset>('7d');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [liveTarget, setLiveTarget] = useState<LiveTarget | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [theme, setTheme] = useState(readTheme);
  const toastTimers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    // Remove only retired prototype state. Authentication and draft receipts are separate.
    try {
      localStorage.removeItem('velacart_admin_state_v1');
      localStorage.removeItem('admin_data_mode');
    } catch {
      // The workspace can still run when browser storage is unavailable.
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
      localStorage.removeItem(LEGACY_THEME_KEY);
    } catch {
      // Keep the selected theme for this tab even when persistence is unavailable.
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(open => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const timers = toastTimers.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(values => values.filter(toast => toast.id !== id));
  }, []);

  const pushToast = useCallback((title: string, message?: string, variant: ToastItem['variant'] = 'success') => {
    const id = crypto.randomUUID();
    setToasts(values => [...values, { id, title, message, variant }]);
    const timer = setTimeout(() => {
      setToasts(values => values.filter(toast => toast.id !== id));
      toastTimers.current.delete(timer);
    }, 3600);
    toastTimers.current.add(timer);
  }, []);

  const toggleTheme = useCallback(() => setTheme(value => value === 'light' ? 'dark' : 'light'), []);

  return <AdminContext.Provider value={{
    activePage, setActivePage, dateRange, setDateRange, theme, toggleTheme,
    sidebarCollapsed, setSidebarCollapsed, mobileMenuOpen, setMobileMenuOpen,
    commandOpen, setCommandOpen, selectedOrderId, setSelectedOrderId,
    liveTarget, setLiveTarget, toasts, pushToast, dismissToast,
  }}>{children}</AdminContext.Provider>;
}
