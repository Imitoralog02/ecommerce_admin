import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

export function StatCard({
  title,
  value,
  subValue,
  delta,
  deltaPositive = true,
  icon,
  accentColor = '#4F46E5',
  sparkline = [18, 24, 21, 32, 29, 41, 48],
}: {
  title: string;
  value: string;
  subValue?: string;
  delta?: string;
  deltaPositive?: boolean;
  icon: ReactNode;
  accentColor?: string;
  sparkline?: number[];
}) {
  const min = Math.min(...sparkline);
  const max = Math.max(...sparkline);
  const span = max - min || 1;
  const width = 96;
  const height = 34;
  const pts = sparkline
    .map((val, i) => {
      const x = (i / Math.max(1, sparkline.length - 1)) * width;
      const y = height - ((val - min) / span) * (height - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>{title}</span>
        <span
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            background: `${accentColor}16`,
            color: accentColor,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div
            className="tabular"
            style={{
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: 'var(--text-primary)',
              lineHeight: 1.15,
            }}
          >
            {value}
          </div>
          {subValue && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{subValue}</div>
          )}
        </div>

        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ flexShrink: 0 }}>
          <polyline
            fill="none"
            stroke={accentColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={pts}
          />
        </svg>
      </div>

      {delta && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontWeight: 700,
              color: deltaPositive ? 'var(--success)' : 'var(--danger)',
              background: deltaPositive ? 'var(--success-soft)' : 'var(--danger-soft)',
              padding: '2px 7px',
              borderRadius: 999,
            }}
          >
            {deltaPositive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
            {delta}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>so với kỳ trước</span>
        </div>
      )}
    </div>
  );
}
