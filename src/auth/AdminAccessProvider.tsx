import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { adminJson } from '../api/adminHttp';
import { bindAdminIdentity } from '../api/adminSession';
import { useAdminSession } from '../hooks/useAdminSession';
import { useAdmin } from '../context/adminStore';
import { AdminAccessContext } from './AdminAccessContext';
import { hasPermission } from './adminPermissions';
import type { AdminScope } from './adminPermissions';
type Result = { token: string; scope: AdminScope; id: string } | { token: string; error: Error } | null;
export function AdminAccessProvider({ children }: { children: ReactNode }) {
  const token = useAdminSession(), { dataMode } = useAdmin();
  const [result, setResult] = useState<Result>(null), [revision, setRevision] = useState(0);
  const active = dataMode === 'live' && Boolean(token);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    adminJson<{ id: string; scope: AdminScope }>(token, '/admin/access', { signal: controller.signal }).then(response => {
      if (!['OWNER', 'OPERATIONS', 'CATALOG', 'SUPPORT'].includes(response.scope)) throw new Error('Phạm vi quản trị chưa được hỗ trợ.');
      if (!controller.signal.aborted) { bindAdminIdentity(token, response.id, response.scope); setResult({ token, ...response }); }
    }).catch((error: unknown) => { if (!controller.signal.aborted) setResult({ token, error: error instanceof Error ? error : new Error('Không đọc được quyền quản trị.') }); });
    return () => controller.abort();
  }, [active, token, revision]);
  const current = result?.token === token ? result : null;
  const scope = active ? current && 'scope' in current ? current.scope : null : 'OWNER';
  return <AdminAccessContext.Provider value={{ scope, actorId: active && current && 'id' in current ? current.id : '', loading: active && current === null, error: active && current && 'error' in current ? current.error : null, can: permission => hasPermission(scope, permission), retry: () => { setResult(null); setRevision(value => value + 1); } }}>{children}</AdminAccessContext.Provider>;
}
