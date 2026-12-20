/** Định dạng số/nhãn tiếng Việt. Giá trị null luôn là "Chưa có dữ liệu" — không bao giờ thành 0. */
export function formatNumber(n: number | null | undefined, digits = 0): string {
  if (n == null || Number.isNaN(n)) return '—';
  return n
    .toFixed(digits)
    .replace('.', ',')
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export const NO_DATA = 'Chưa có dữ liệu';

/** Số rầy hiển thị: null/undefined = chưa có quan sát (KHÔNG hiển thị 0). */
export function formatCount(n: number | null | undefined): string {
  return n == null ? NO_DATA : `${formatNumber(n)} con`;
}

export function formatPercent(v: number | null | undefined): string {
  if (v == null) return '—';
  return `${Math.round(v * 100)}%`;
}

export function formatArea(ha: number | null | undefined): string {
  return ha == null ? '—' : `${formatNumber(ha, ha % 1 === 0 ? 0 : 1)} ha`;
}
