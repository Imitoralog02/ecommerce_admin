import { useEffect, useRef, useState } from 'react';
import { adminJson, AdminApiError } from '../api/adminHttp';
import { useAdminAccess } from '../auth/AdminAccessContext';

const paths = { product: '/admin/products', category: '/admin/categories', banner: '/admin/banners', promotion: '/admin/promotions', 'flash-sale': '/admin/flash-sales', warehouse: '/admin/warehouses', 'warehouse-transfer': '/admin/warehouses/transfers', 'stock-adjustment': '/admin/warehouses/adjustments', 'manual-order': '/admin/orders','customer-membership':'/admin/customers/membership' } as const;
export type CreationScope = keyof typeof paths;
type Recovery = { state: 'checking' | 'ready' } | { state: 'error'; message: string } | { state: 'recovered'; id: string };

/** Stores only an actor-scoped receipt key, never a token or form/customer data. */
export function useCreationRequest(token: string, scope: CreationScope | null, context = '') {
  const { actorId } = useAdminAccess();
  const storageKey = `neora:create:${actorId}:${scope}${context ? `:${context}` : ''}`;
  const receipt = useRef<string | null>(null);
  const [result, setResult] = useState<{ token: string; storageKey: string; revision: number; recovery: Recovery; pending?: boolean } | null>(null);
  const [revision, setRevision] = useState(0);
  const recovery: Recovery = result?.token === token && result.storageKey === storageKey && result.revision === revision ? result.recovery : { state: 'checking' };
  useEffect(() => {
    const controller = new AbortController();
    receipt.current = null;
    if (!scope) return () => controller.abort();
    async function recover(): Promise<Recovery> {
      const key = sessionStorage.getItem(storageKey);
      if (!key) return { state: 'ready' };
      if (!/^[0-9a-f-]{36}$/i.test(key)) throw new Error('Mã khôi phục không hợp lệ.');
      receipt.current = key;
      try {
        const response = await adminJson<{ id?: string; code?: string; available?: number }>(token, `${paths[scope!]}/requests/${key}`, { signal: controller.signal });
        return { state: 'recovered', id: response.id ?? response.code ?? (response.available !== undefined ? `Khả dụng: ${response.available}` : key) };
      } catch (error) { if (error instanceof AdminApiError && error.status === 404) return { state: 'ready' }; throw error; }
    }
    recover().then(value => { if (!controller.signal.aborted) setResult({ token, storageKey, revision, recovery: value, pending: Boolean(receipt.current) }); }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ token, storageKey, revision, recovery: { state: 'error', message: error instanceof Error ? error.message : 'Không kiểm tra được yêu cầu trước.' } });
    });
    return () => controller.abort();
  }, [scope, token, storageKey, revision]);
  function key() {
    if (!scope) return undefined;
    if (recovery.state !== 'ready') throw new Error('Cần kiểm tra kết quả yêu cầu trước.');
    const stored = sessionStorage.getItem(storageKey);
    if (stored && stored !== receipt.current) { setRevision(value => value + 1); throw new Error('Có yêu cầu khác đang chờ kiểm tra. Vui lòng kiểm tra kết quả trước.'); }
    if (!receipt.current) {
      const next = crypto.randomUUID();
      sessionStorage.setItem(storageKey, next);
      receipt.current = next;
    }
    setResult({ token, storageKey, revision, recovery, pending: true });
    return receipt.current;
  }
  function complete() { if (scope) sessionStorage.removeItem(storageKey); receipt.current = null; setResult({ token, storageKey, revision, recovery: { state: 'ready' }, pending: false }); }
  return { key, complete, recovery, pending: result?.token === token && result.storageKey === storageKey && Boolean(result.pending), blocked: Boolean(scope) && recovery.state !== 'ready', retry: () => setRevision(value => value + 1) };
}
