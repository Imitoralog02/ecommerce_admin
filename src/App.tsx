import { lazy, Suspense, useEffect } from 'react';
import { AdminAccessProvider } from './auth/AdminAccessProvider';
import { useAdminAccess } from './auth/AdminAccessContext';
import { canOpenPage, firstPage } from './auth/adminPermissions';
import { ResourceError } from './components/admin/AdminPage';
import { AdminLoginPage } from './components/admin/AdminLoginPage';
import { AdminSessionBoundary, AdminLogoutNotice } from './components/admin/AdminSessionBoundary';
import { useAdminSession } from './hooks/useAdminSession';
import { CommandPalette } from './components/layout/CommandPalette';
const LiveCommandPalette = lazy(() => import('./components/layout/LiveCommandPalette').then(module => ({default:module.LiveCommandPalette})));
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { ToastContainer } from './components/ui/ToastContainer';
import { AdminProvider } from './context/AdminContext';
import { useAdmin } from './context/adminStore';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AppStorefrontPage } from './pages/AppStorefrontPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CustomersPage } from './pages/CustomersPage';
import { InventoryPage } from './pages/InventoryPage';
const LiveCategoriesPage = lazy(() => import('./pages/LiveCategoriesPage').then(module => ({ default: module.LiveCategoriesPage })));
const LiveCustomersPage = lazy(() => import('./pages/LiveCustomersPage').then(module => ({ default: module.LiveCustomersPage })));
const LiveStorefrontPage = lazy(() => import('./pages/LiveStorefrontPage').then(module => ({ default: module.LiveStorefrontPage })));
const LiveOrdersPage = lazy(() => import('./pages/LiveOrdersPage').then(module => ({ default: module.LiveOrdersPage })));
import { LiveReturnsPage } from './pages/LiveReturnsPage';
const LiveProductsPage = lazy(() => import('./pages/LiveProductsPage').then(module => ({ default: module.LiveProductsPage })));
const LiveInventoryPage = lazy(() => import('./pages/LiveInventoryPage').then(module => ({ default: module.LiveInventoryPage })));
const LivePromotionsPage = lazy(() => import('./pages/LivePromotionsPage').then(module => ({ default: module.LivePromotionsPage })));
const LiveSettingsPage = lazy(() => import('./pages/LiveSettingsPage').then(module => ({ default: module.LiveSettingsPage })));
const LiveReportingPage = lazy(() => import('./pages/LiveReportingPage').then(module => ({ default: module.LiveReportingPage })));
const LiveReviewsPage = lazy(() => import('./pages/LiveModerationPage').then(module => ({ default: module.LiveModerationPage })));
import { OrdersPage } from './pages/OrdersPage';
import { OverviewPage } from './pages/OverviewPage';
import { ProductsPage } from './pages/ProductsPage';
import { PromotionsPage } from './pages/PromotionsPage';
import { ReviewsSupportPage } from './pages/ReviewsSupportPage';
import { SettingsPage } from './pages/SettingsPage';

function AdminWorkspace() {
  const { activePage, dataMode, setActivePage,liveTarget } = useAdmin();
  const access = useAdminAccess();
  useEffect(() => {
    if (dataMode === 'live' && !access.loading && !access.error && access.scope && !canOpenPage(access.scope, activePage)) setActivePage(firstPage(access.scope));
  }, [access.scope, access.loading, access.error, activePage, dataMode, setActivePage]);

  const renderPage = () => {
    if (dataMode === 'live') {
      if (access.loading) return <p role="status">Đang đọc quyền quản trị…</p>;
      if (access.error) return <ResourceError error={access.error} reload={access.retry} />;
      if (!canOpenPage(access.scope, activePage)) return <p role="status">Đang mở màn hình phù hợp với quyền của bạn…</p>;
      if (activePage === 'products') return <LiveProductsPage key={liveTarget?.page==='products'?liveTarget.id:''} />;
      if (activePage === 'categories') return <LiveCategoriesPage />;
      if (activePage === 'inventory') return <LiveInventoryPage />;
      if (activePage === 'promotions') return <LivePromotionsPage />;
      if (activePage === 'settings') return <LiveSettingsPage />;
      if (activePage === 'reviews_support') return <LiveReviewsPage />;
      if (activePage === 'customers') return <LiveCustomersPage key={liveTarget?.page==='customers'?liveTarget.id:''} />;
      if (activePage === 'app_storefront') return <LiveStorefrontPage />;
      if (activePage === 'overview' || activePage === 'analytics') return <LiveReportingPage section={activePage} />;
      if (activePage === 'orders') return <LiveOrdersPage />;
      if (activePage === 'returns') return <LiveReturnsPage />;
      return <div className="card" style={{ padding: 24, maxWidth: 680 }}>
        <h1 className="page-title">Chưa có API quản trị cho mục này</h1>
        <p className="page-desc" style={{ marginTop: 12 }}>Backend NÉORA hiện chưa cung cấp endpoint quản trị cho màn hình này. Chọn “Dữ liệu mẫu” trên thanh công cụ để xem bản thiết kế UI. Chế độ API thật chỉ hiển thị dữ liệu được backend cung cấp.</p>
      </div>;
    }
    switch (activePage) {
      case 'overview':
        return <OverviewPage />;
      case 'returns':
      case 'orders':
        return <OrdersPage />;
      case 'products':
        return <ProductsPage />;
      case 'categories':
        return <CategoriesPage />;
      case 'inventory':
        return <InventoryPage />;
      case 'customers':
        return <CustomersPage />;
      case 'promotions':
        return <PromotionsPage />;
      case 'app_storefront':
        return <AppStorefrontPage />;
      case 'reviews_support':
        return <ReviewsSupportPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return (
    <div className="admin-shell">
      <Sidebar />
      <div className="admin-main">
        <Topbar />
        <main className="admin-content"><Suspense fallback={<p role="status">Đang tải màn quản trị…</p>}>{renderPage()}</Suspense></main>
      </div>
      {dataMode === 'demo' && <CommandPalette />}
      {dataMode === 'live' && <Suspense fallback={null}><LiveCommandPalette /></Suspense>}
      <ToastContainer />
    </div>
  );
}

function AdminEntry() {
  const token = useAdminSession();
  const { setDataMode, setActivePage } = useAdmin();
  if (!token) return <><AdminLogoutNotice /><AdminLoginPage onAuthenticated={() => { setDataMode('live'); setActivePage('overview'); }} /></>;
  return <AdminSessionBoundary><AdminWorkspace key={token} /></AdminSessionBoundary>;
}

export function App() {
  return (
    <AdminProvider>
      <AdminAccessProvider><AdminEntry /></AdminAccessProvider>
    </AdminProvider>
  );
}

export default App;
