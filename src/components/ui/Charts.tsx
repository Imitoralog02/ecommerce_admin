import { useState } from 'react';
import type { RevenueSeriesPoint } from '../../types/ecommerce';
import { formatCompactVND, formatVND } from '../../utils/format';

export function RevenueOrdersChart({
  data,
  metric,
  revenueLabel = 'Doanh thu',
}: {
  data: RevenueSeriesPoint[];
  metric: 'revenue' | 'orders';
  revenueLabel?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 680;
  const height = 250;
  const padLeft = 56;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const primaryVals = data.map((d) => (metric === 'revenue' ? d.revenue : d.orders));
  const prevVals = data.map((d) => (metric === 'revenue' ? d.prevRevenue : d.prevOrders));
  const maxVal = Math.max(...primaryVals, ...prevVals, 1) * 1.12;

  const getX = (i: number) =>
    padLeft + (data.length <= 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const getY = (val: number) => padTop + plotH - (val / maxVal) * plotH;

  const buildLinePath = (vals: number[]) =>
    vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(v).toFixed(1)}`).join(' ');

  const primaryLine = buildLinePath(primaryVals);
  const prevLine = buildLinePath(prevVals);
  const areaPath =
    primaryLine +
    ` L ${getX(data.length - 1).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(
      padTop + plotH
    ).toFixed(1)} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const hoveredPoint = hoverIdx !== null ? data[hoverIdx] : null;

  if (data.length === 0) return <p className="workspace-secondary">Chưa có dữ liệu biểu đồ trong kỳ.</p>;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
        <defs>
          <linearGradient id="neoraAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((ratio) => {
          const val = maxVal * ratio;
          const y = getY(val);
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--border-color)"
                strokeDasharray={ratio === 0 ? undefined : '4 4'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-faint)"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {metric === 'revenue'
                  ? val === 0
                    ? '0'
                    : formatCompactVND(val).replace(' ₫', '')
                  : Math.round(val)}
              </text>
            </g>
          );
        })}

        {/* Area */}
        <path d={areaPath} fill="url(#neoraAreaGrad)" />

        {/* Previous period dashed line */}
        <path
          d={prevLine}
          fill="none"
          stroke="var(--text-faint)"
          strokeWidth="1.8"
          strokeDasharray="5 4"
        />

        {/* Current period line */}
        <path
          d={primaryLine}
          fill="none"
          stroke="var(--brand)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Hover crosshair */}
        {hoverIdx !== null && (
          <line
            x1={getX(hoverIdx)}
            y1={padTop}
            x2={getX(hoverIdx)}
            y2={padTop + plotH}
            stroke="var(--brand)"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
        )}

        {/* X labels & interactive hover targets */}
        {data.map((pt, i) => {
          const x = getX(i);
          const y = getY(primaryVals[i]);
          const isHovered = hoverIdx === i;
          return (
            <g
              key={pt.label}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={x - plotW / Math.max(2, data.length * 2)}
                y={padTop}
                width={plotW / Math.max(1, data.length)}
                height={plotH + 24}
                fill="transparent"
              />
              <circle
                cx={x}
                cy={y}
                r={isHovered ? 6 : 3.5}
                fill={isHovered ? 'var(--bg-surface)' : 'var(--brand)'}
                stroke="var(--brand)"
                strokeWidth={isHovered ? 3 : 0}
              />
              <text
                x={x}
                y={height - 10}
                textAnchor="middle"
                fontSize="11.5"
                fontWeight={isHovered ? 700 : 500}
                fill={isHovered ? 'var(--text-primary)' : 'var(--text-muted)'}
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredPoint && hoverIdx !== null && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            right: 12,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-strong)',
            borderRadius: 10,
            padding: '8px 12px',
            boxShadow: 'var(--shadow-md)',
            fontSize: 12.5,
            pointerEvents: 'none',
            minWidth: 195,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 4, color: 'var(--text-primary)' }}>
            Mốc: {hoveredPoint.label}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ color: 'var(--text-muted)' }}>{revenueLabel}:</span>
            <span className="tabular" style={{ fontWeight: 700, color: 'var(--brand-text)' }}>
              {formatVND(hoveredPoint.revenue)}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ color: 'var(--text-muted)' }}>Kỳ trước:</span>
            <span className="tabular" style={{ color: 'var(--text-secondary)' }}>
              {formatVND(hoveredPoint.prevRevenue)}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 2 }}>
            <span style={{ color: 'var(--text-muted)' }}>Số đơn hàng:</span>
            <span className="tabular" style={{ fontWeight: 600 }}>
              {hoveredPoint.orders} đơn
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
  subLabel?: string;
}

export function DonutBreakdownChart({
  segments,
  centerTitle,
  centerValue,
}: {
  segments: DonutSegment[];
  centerTitle: string;
  centerValue: string;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const total = segments.reduce((acc, s) => acc + s.value, 0) || 1;
  const size = 160;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segmentOffsets = segments.reduce<number[]>((acc, _, idx) => {
    if (idx === 0) return [0];
    const prevPct = segments[idx - 1].value / total;
    return [...acc, acc[idx - 1] + prevPct * circumference];
  }, []);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0, margin: '0 auto' }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bg-subtle)"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg, idx) => {
            const pct = seg.value / total;
            const dash = pct * circumference;
            const offset = -segmentOffsets[idx];
            const isHovered = activeIdx === idx;

            return (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${Math.max(0, dash - 2)} ${circumference}`}
                strokeDashoffset={offset}
                style={{ transition: 'stroke-width 0.15s ease', cursor: 'pointer' }}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
              />
            );
          })}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
            {activeIdx !== null ? segments[activeIdx].label : centerTitle}
          </span>
          <span className="tabular" style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-primary)' }}>
            {activeIdx !== null
              ? `${Math.round((segments[activeIdx].value / total) * 100)}%`
              : centerValue}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 180, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {segments.map((seg, idx) => {
          const pct = Math.round((seg.value / total) * 100);
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '6px 8px',
                borderRadius: 8,
                background: activeIdx === idx ? 'var(--bg-subtle)' : 'transparent',
                cursor: 'pointer',
                transition: 'background 0.12s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: seg.color,
                    flexShrink: 0,
                  }}
                />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                    {seg.label}
                  </div>
                  {seg.subLabel && (
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{seg.subLabel}</div>
                  )}
                </div>
              </div>
              <span className="tabular" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
