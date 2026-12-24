import { useEffect, useState } from 'react';

type Resource<T> = { state: 'loading' } | { state: 'error'; error: Error } | { state: 'ready'; data: T };
type Loader<T> = (signal: AbortSignal) => Promise<T>;
type Snapshot<T> = { load: Loader<T>; revision: number; result: Resource<T> };

export function useAdminResource<T>(load: Loader<T>) {
  const [snapshot, setSnapshot] = useState<Snapshot<T> | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(data => {
      if (!controller.signal.aborted) setSnapshot({ load, revision, result: { state: 'ready', data } });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setSnapshot({ load, revision, result: { state: 'error', error: error instanceof Error ? error : new Error('Không tải được dữ liệu.') } });
    });
    return () => controller.abort();
  }, [load, revision]);
  // A new selection must not expose the previous rows under its new page/filter.
  const result: Resource<T> = snapshot?.load === load && snapshot.revision === revision
    ? snapshot.result : { state: 'loading' };
  const reload = () => setRevision(value => value + 1);
  const replace = (data: T) => setSnapshot({ load, revision, result: { state: 'ready', data } });
  return { result, reload, replace };
}
