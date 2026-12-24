import { useCallback } from 'react';
import { platformGet, platformSave } from '../../api/adminPlatform';
import { ResourceError } from './AdminPage';
import { RecordForm } from './PlatformControls';
import { formText } from '../../utils/platformForms';
import { useAdminResource } from '../../hooks/useAdminResource';
export function OrderNote({ token, id }: { token: string; id: string }) {
  const load = useCallback((signal: AbortSignal) => platformGet<{ note: string }>(token, `/admin/order-notes/${encodeURIComponent(id)}`, signal), [token, id]); const { result, reload } = useAdminResource(load);
  return <section><h3>Ghi chú nội bộ đơn hàng</h3>{result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : result.state === 'loading' ? <p role="status">Đang tải ghi chú…</p> : <RecordForm key={result.data.note} fields={[{ name: 'note', label: 'Ghi chú cho bộ phận vận hành', type: 'textarea', value: result.data.note }]} save={(data, signal) => platformSave(token, `/admin/order-notes/${encodeURIComponent(id)}`, 'PUT', { note: formText(data, 'note') }, signal)} saved={reload} />}</section>;
}

