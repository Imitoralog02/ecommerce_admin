import { lazy, Suspense, useEffect } from 'react';
import { AdminAccessProvider } from './auth/AdminAccessProvider';
import { useAdminAccess } from './auth/AdminAccessContext';
import { canOpenPage, firstPage } from './auth/adminPermissions';
import { ResourceError } from './components/admin/AdminPage';
import { AdminLoginPage } from './components/admin/AdminLoginPage';
import { AdminSessionBoundary, AdminLogoutNotice } from './components/admin/AdminSessionBoundary';
import { useAdminSession } from './hooks/useAdminSession';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { ToastContainer } from './components/ui/ToastContainer';
import { AdminProvider } from './context/AdminContext';
import { useAdmin } from './context/adminStore';
import { LiveReturnsPage } from './pages/LiveReturnsPage';

const LiveCommandPalette = lazy(() => import('./components/layout/LiveCommandPalette').then(module => ({ default: module.LiveCommandPalette })));
const LiveCategoriesPage = lazy(() => import('./pages/LiveCategoriesPage').then(module => ({ default: module.LiveCategoriesPage })));
const LiveCustomersPage = lazy(() => import('./pages/LiveCustomersPage').then(module => ({ default: module.LiveCustomersPage })));
const LiveStorefrontPage = lazy(() => import('./pages/LiveStorefrontPage').then(module => ({ default: module.LiveStorefrontPage })));
const LiveOrdersPage = lazy(() => import('./pages/LiveOrdersPage').then(module => ({ default: module.LiveOrdersPage })));
const LiveProductsPage = lazy(() => import('./pages/LiveProductsPage').then(module => ({ default: module.LiveProductsPage })));
const LiveInventoryPage = lazy(() => import('./pages/LiveInventoryPage').then(module => ({ default: module.LiveInventoryPage })));
const LivePromotionsPage = lazy(() => import('./pages/LivePromotionsPage').then(module => ({ default: module.LivePromotionsPage })));
const LiveSettingsPage = lazy(() => import('./pages/LiveSettingsPage').then(module => ({ default: module.LiveSettingsPage })));
const LiveReportingPage = lazy(() => import('./pages/LiveReportingPage').then(module => ({ default: module.LiveReportingPage })));
const LiveReviewsPage = lazy(() => import('./pages/LiveModerationPage').then(module => ({ default: module.LiveModerationPage })));

function AdminWorkspace() {
  const { activePage, setActivePage, liveTarget } = useAdmin();
  const access = useAdminAccess();
  useEffect(() => {
    if (!access.loading && !access.error && access.scope && !canOpenPage(access.scope, activePage)) setActivePage(firstPage(access.scope));
  }, [access.scope, access.loading, access.error, activePage, setActivePage]);

  const renderPage = () => {
    if (access.loading) return <p role="status">Đang đọc quyền quản trị…</p>;
    if (access.error) return <ResourceError error={access.error} reload={access.retry} />;
    if (!canOpenPage(access.scope, activePage)) return <p role="status">Đang mở màn hình phù hợp với quyền của bạn…</p>;
    switch (activePage) {
      case 'products': return <LiveProductsPage key={liveTarget?.page === 'products' ? liveTarget.id : ''} />;
      case 'categories': return <LiveCategoriesPage />;
      case 'inventory': return <LiveInventoryPage />;
      case 'promotions': return <LivePromotionsPage />;
      case 'settings': return <LiveSettingsPage />;
      case 'reviews_support': return <LiveReviewsPage />;
      case 'customers': return <LiveCustomersPage key={liveTarget?.page === 'customers' ? liveTarget.id : ''} />;
      case 'app_storefront': return <LiveStorefrontPage />;
      case 'overview': case 'analytics': return <LiveReportingPage section={activePage} />;
      case 'orders': return <LiveOrdersPage />;
      case 'returns': return <LiveReturnsPage />;
    }
  };

  return (
    <div className="admin-shell">
      <Sidebar />
      <div className="admin-main">
        <Topbar />
        <main className="admin-content"><Suspense fallback={<p role="status">Đang tải màn quản trị…</p>}>{renderPage()}</Suspense></main>
      </div>
      <Suspense fallback={null}><LiveCommandPalette /></Suspense>
      <ToastContainer />
    </div>
  );
}

function AdminEntry() {
  const token = useAdminSession();
  const { setActivePage } = useAdmin();
  if (!token) return <><AdminLogoutNotice /><AdminLoginPage onAuthenticated={() => setActivePage('overview')} /></>;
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
