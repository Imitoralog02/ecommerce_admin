import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Search, SearchX } from 'lucide-react';

export function SearchField({ label, placeholder, value, onChange }: { label: string; placeholder: string; value: string; onChange: (value: string) => void }) {
  return <label className="workspace-search"><Search size={18} aria-hidden="true" /><input type="search" maxLength={200} aria-label={label} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} /></label>;
}

export function WorkspaceMetrics({ items }: { items: { label: string; value: ReactNode; hint: string; tone?: string }[] }) {
  return <div className="workspace-metrics">{items.map(item => <div className={`card workspace-metric ${item.tone ?? ''}`} key={item.label}><span>{item.label}</span><strong>{item.value}</strong><small>{item.hint}</small></div>)}</div>;
}

export function EmptyResults({ title = 'Không tìm thấy kết quả', description, reset }: { title?: string; description: string; reset?: () => void }) {
  return <div className="workspace-empty" role="status"><SearchX size={28} aria-hidden="true" /><strong>{title}</strong><p>{description}</p>{reset && <button type="button" className="btn btn-secondary" onClick={reset}>Xóa bộ lọc</button>}</div>;
}

export function Pagination({ page, totalPages, onChange, summary }: { page: number; totalPages: number; onChange: (page: number) => void; summary: ReactNode }) {
  return <div className="workspace-pagination"><span>{summary}</span><div><button type="button" className="btn btn-secondary" disabled={page === 0} onClick={() => onChange(page - 1)}><ChevronLeft size={15} aria-hidden="true" />Trang trước</button><span>Trang <strong>{page + 1}</strong> / {Math.max(1, totalPages)}</span><button type="button" className="btn btn-secondary" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>Trang sau<ChevronRight size={15} aria-hidden="true" /></button></div></div>;
}

export function RecordId({ value }: { value: string }) {
  return <details className="workspace-id"><summary title={value}>{value.length > 24 ? `${value.slice(0, 12)}…${value.slice(-6)}` : value}</summary><code>{value}</code></details>;
}

