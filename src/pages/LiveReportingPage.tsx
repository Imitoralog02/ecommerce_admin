import { AdminPage } from '../components/admin/AdminPage';
import { BusinessDashboard } from '../components/admin/BusinessDashboard';

export function LiveReportingPage({ section }: { section: 'overview' | 'analytics' }) {
  return <AdminPage
    title={section === 'analytics' ? 'Báo cáo & Phân tích chuyên sâu' : 'Tổng quan kinh doanh NÉORA'}
    description="Theo dõi đơn hàng, tiền COD thực thu, sản phẩm bán chạy và công việc vận hành."
  >{token => <BusinessDashboard token={token} section={section} />}</AdminPage>;
}
