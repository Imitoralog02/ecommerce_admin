import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Download, X } from 'lucide-react';
import { exportToCSV } from '../../utils/format';

export function LiveTabs<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string; count?: number }[]; onChange: (value: T) => void; label: string }) {
  return <div className="tabs-bar live-tabs" role="group" aria-label={label}>{options.map(option => <button type="button" key={option.value} className={`tab-pill ${option.value === value ? 'active' : ''}`} aria-pressed={option.value === value} onClick={() => onChange(option.value)}>{option.label}{option.count !== undefined && <span className="tab-count">{option.count.toLocaleString('vi-VN')}</span>}</button>)}</div>;
}

export function ExportButton({ filename, headers, load, label = 'Xuất CSV' }: { filename: string; headers: string[]; load: (signal: AbortSignal) => Promise<(string | number)[][]>; label?: string }) {
  const controller = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [error, setError] = useState('');
  useEffect(() => () => controller.current?.abort(), []);
  async function download() {
    const request = new AbortController(); controller.current = request;
    setBusy(true); setMessage(''); setError('');
    try {
      const rows = await load(request.signal);
      if (request.signal.aborted) return;
      exportToCSV(filename, headers, rows);
      setMessage(`Đã xuất ${rows.length.toLocaleString('vi-VN')} dòng.`);
    } catch (failure) {
      if (!request.signal.aborted) setError(failure instanceof Error ? failure.message : 'Không thể xuất dữ liệu.');
    } finally {
      if (controller.current === request) { controller.current = null; setBusy(false); }
    }
  }
  return <div className="live-export"><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void download()}><Download size={15} aria-hidden="true" />{busy ? 'Đang chuẩn bị CSV…' : label}</button>{busy && <button type="button" className="btn btn-ghost" aria-label="Hủy xuất CSV" onClick={() => { controller.current?.abort(); setBusy(false); }}><X size={15} aria-hidden="true" />Hủy</button>}{message && <span role="status" className="workspace-secondary">{message}</span>}{error && <span role="alert" className="return-error">{error}</span>}</div>;
}

export function SelectionBar({ count, children, clear }: { count: number; children: ReactNode; clear: () => void }) {
  return count ? <div className="live-selection"><strong>Đã chọn {count} dòng</strong><div className="workspace-row-actions">{children}<button className="btn btn-ghost btn-sm" type="button" onClick={clear}>Bỏ chọn</button></div></div> : null;
}

export function SectionCard({ title, description, actions, children, className = '' }: { title: string; description?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`card workspace-section ${className}`}><div className="workspace-section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{actions}</div>{children}</section>;
}
