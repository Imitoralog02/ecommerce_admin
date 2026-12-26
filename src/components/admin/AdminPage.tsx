import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { logoutAdmin } from '../../api/adminSession';
import { AdminSignIn } from './AdminSignIn';
import { useAdminSession } from '../../hooks/useAdminSession';
import '../../pages/LiveReturnsPage.css';
import './AdminPage.css';

export { AdminSignIn } from './AdminSignIn';

export function AdminPage({ title, description, children }: { title: string; description: string; children: (token: string) => ReactNode }) {
  const token = useAdminSession();
  return <div className="returns-page admin-live"><div className="page-header"><div><h1 className="page-title">{title}</h1><p className="page-desc">{description}</p></div>{token && <button className="btn btn-secondary" onClick={() => { void logoutAdmin(token); }}>Đăng xuất quản trị</button>}</div>{token ? <Fragment key={token}>{children(token)}</Fragment> : <AdminSignIn />}</div>;
}
export function ResourceError({ error, reload }: { error: Error; reload: () => void }) { return <div className="return-error" role="alert"><p>{error.message}</p><button className="btn btn-secondary" onClick={reload}>Thử lại</button></div>; }
