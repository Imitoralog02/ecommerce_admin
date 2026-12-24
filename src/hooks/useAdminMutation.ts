import { useEffect, useRef, useState } from 'react';
import { AdminApiError } from '../api/adminHttp';

export function useAdminMutation(onBusyChange?: (busy: boolean) => void) {
  const pending = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [uncertain, setUncertain] = useState(false);
  useEffect(() => () => pending.current?.abort(), []);
  async function run<T>(action: (signal: AbortSignal) => Promise<T>, done: (result: T) => void, nonIdempotentCreate = false) {
    if (pending.current || uncertain) return;
    const controller = new AbortController(); pending.current = controller; setBusy(true); setError(''); onBusyChange?.(true);
    try { const result = await action(controller.signal); if (!controller.signal.aborted) done(result); }
    catch (failure) { if (!controller.signal.aborted) {
      setError(failure instanceof Error ? failure.message : 'Không lưu được dữ liệu.');
      if (nonIdempotentCreate && failure instanceof AdminApiError && (failure.status === 0 || failure.status >= 500)) setUncertain(true);
    } } finally { pending.current = null; if (!controller.signal.aborted) { setBusy(false); onBusyChange?.(false); } }
  }
  return { run, busy, error, uncertain, setError };
}
