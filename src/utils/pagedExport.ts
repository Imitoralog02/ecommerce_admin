interface ExportPage<T> { content: T[]; totalElements: number; totalPages: number }

/** Called only for explicit exports; browsing remains server-paginated. */
export async function collectExport<T>(fetchPage: (page: number, signal: AbortSignal) => Promise<ExportPage<T>>, key: (row: T) => string, signal: AbortSignal) {
  const first = await fetchPage(0, signal);
  if (first.totalElements > 100_000 || first.totalPages > 5000) throw new Error('Tối đa 100.000 dòng mỗi lần xuất. Thu hẹp bộ lọc rồi thử lại.');
  const rows = new Map(first.content.map(row => [key(row), row]));
  for (let page = 1; page < first.totalPages; page++) {
    signal.throwIfAborted();
    const next = await fetchPage(page, signal);
    if (next.totalElements !== first.totalElements || next.totalPages !== first.totalPages) throw new Error('Dữ liệu vừa thay đổi trong lúc xuất. Vui lòng thử lại để tránh thiếu dòng.');
    next.content.forEach(row => rows.set(key(row), row));
  }
  signal.throwIfAborted();
  if (rows.size !== first.totalElements) throw new Error('Dữ liệu vừa thay đổi trong lúc xuất. Vui lòng tải lại và thử lại.');
  return [...rows.values()];
}
