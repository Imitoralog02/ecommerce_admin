import type { DateRangePreset } from '../types/ecommerce';

export function reportDates(preset: DateRangePreset, now = new Date()) {
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const from = new Date(to);
  if (preset === '7d') from.setUTCDate(from.getUTCDate() - 6);
  if (preset === '30d') from.setUTCDate(from.getUTCDate() - 29);
  if (preset === 'quarter') from.setUTCMonth(Math.floor(from.getUTCMonth() / 3) * 3, 1);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function percentChange(current: number, previous: number) {
  return previous === 0 ? current === 0 ? '0%' : 'Chưa có kỳ trước' : `${current >= previous ? '+' : ''}${((current - previous) / previous * 100).toFixed(1).replace('.', ',')}%`;
}
