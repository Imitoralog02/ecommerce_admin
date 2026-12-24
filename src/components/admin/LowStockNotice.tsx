import { useCallback } from 'react';
import { platformGet } from '../../api/adminPlatform';
import type { StorefrontConfig } from '../../api/adminPlatform';
import type { Variant } from '../../api/adminManagement';
import { ResourceError } from './AdminPage';
import { useAdminResource } from '../../hooks/useAdminResource';
export function LowStockNotice({ token, variants }: { token: string; variants: Variant[] }) {
  const load = useCallback((signal: AbortSignal) => platformGet<StorefrontConfig>(token, '/storefront/config', signal), [token]);
  const { result, reload } = useAdminResource(load);
  if (result.state === 'loading') return <p role="status">Đang đọc ngưỡng tồn kho…</p>;
  if (result.state === 'error') return <ResourceError error={result.error} reload={reload} />;
  const threshold = result.data.low_stock_threshold, low = variants.filter(row => row.active && row.available <= threshold);
  return <aside className="return-callout"><p>Ngưỡng cảnh báo: {threshold} sản phẩm / biến thể. {low.length ? `${low.length} biến thể khả dụng thấp: ${low.map(row => `${row.size}/${row.color}: ${row.available}`).join(' · ')}` : 'Chưa có biến thể đang bán chạm ngưỡng.'}</p></aside>;
}
