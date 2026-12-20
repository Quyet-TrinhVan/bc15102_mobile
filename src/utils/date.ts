/**
 * Ngày giờ: backend lưu UTC; ứng dụng HIỂN THỊ theo Asia/Ho_Chi_Minh, độc lập múi giờ thiết bị.
 *
 * Việt Nam dùng UTC+07:00 cố định (không có giờ mùa hè từ 1975), nên quy đổi bằng phép cộng
 * offset — xác định, kiểm thử được và không phụ thuộc dữ liệu Intl/timezone của Hermes.
 */
export const DISPLAY_TIME_ZONE = 'Asia/Ho_Chi_Minh';
export const VN_OFFSET_MINUTES = 7 * 60;
const VN_OFFSET_MS = VN_OFFSET_MINUTES * 60_000;
const DAY_MS = 86_400_000;

const pad = (n: number) => String(n).padStart(2, '0');

export interface VnParts {
  year: number;
  month: number; // 1..12
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/** Thành phần lịch/giờ theo giờ Việt Nam của một thời điểm. */
export function vnParts(date: Date): VnParts {
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
  };
}

/** Thời điểm (instant) ứng với giờ đồng hồ Việt Nam đã cho. */
export function fromVnParts(p: Pick<VnParts, 'year' | 'month' | 'day'> & Partial<VnParts>): Date {
  return new Date(
    Date.UTC(p.year, p.month - 1, p.day, p.hour ?? 0, p.minute ?? 0, p.second ?? 0) - VN_OFFSET_MS,
  );
}

const parse = (iso: string | null | undefined): Date | null => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "YYYY-MM-DD" của ngày lịch Việt Nam chứa thời điểm. */
export function toVnDateKey(date: Date): string {
  const p = vnParts(date);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

export function todayVN(now: Date = new Date()): string {
  return toVnDateKey(now);
}

/** Cộng ngày trên khóa ngày lịch "YYYY-MM-DD" (không đổi múi giờ). */
export function addDaysKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const base = Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) + days * DAY_MS;
  const r = new Date(base);
  return `${r.getUTCFullYear()}-${pad(r.getUTCMonth() + 1)}-${pad(r.getUTCDate())}`;
}

/** Khoảng N ngày kết thúc hôm nay (giờ VN): { from, to } dạng YYYY-MM-DD, gồm cả hai đầu. */
export function lastNDays(n: number, now: Date = new Date()): { from: string; to: string } {
  const to = todayVN(now);
  return { from: addDaysKey(to, -(n - 1)), to };
}

export function formatDateTime(iso?: string | null): string {
  const d = parse(iso);
  if (!d) return '—';
  const p = vnParts(d);
  return `${pad(p.hour)}:${pad(p.minute)} ${pad(p.day)}/${pad(p.month)}/${p.year}`;
}

/** Ngày "YYYY-MM-DD" hiển thị nguyên trạng; thời điểm ISO hiển thị theo giờ VN. */
export function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }
  const date = parse(iso);
  if (!date) return '—';
  const p = vnParts(date);
  return `${pad(p.day)}/${pad(p.month)}/${p.year}`;
}

export function formatTime(iso?: string | null): string {
  const d = parse(iso);
  if (!d) return '—';
  const p = vnParts(d);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

export function formatShortDate(iso: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [, m, d] = iso.split('-');
    return `${d}/${m}`;
  }
  const date = parse(iso);
  if (!date) return '—';
  const p = vnParts(date);
  return `${pad(p.day)}/${pad(p.month)}`;
}

export function formatRelative(iso?: string | null, now: Date = new Date()): string {
  const d = parse(iso);
  if (!d) return '—';
  const sec = Math.round((now.getTime() - d.getTime()) / 1000);
  if (sec < 0) return formatDateTime(iso);
  if (sec < 60) return 'Vừa xong';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} phút trước`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} giờ trước`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days} ngày trước`;
  return formatDateTime(iso);
}

/** Giá trị gửi backend: ISO 8601 UTC (có hậu tố Z = có múi giờ, đúng hợp đồng AwareDatetime). */
export function toApiInstant(date: Date): string {
  return date.toISOString();
}

/**
 * Thời điểm quan sát người dùng chọn, làm tròn xuống phút (giây = 0) để hiển thị và gửi
 * nhất quán. Không bao giờ lấy từ tên tệp hay EXIF.
 */
export function normalizeObservation(date: Date): Date {
  return new Date(Math.floor(date.getTime() / 60_000) * 60_000);
}

/**
 * Kiểm tra phía client cho thời điểm quan sát (backend vẫn là nơi quyết định):
 * không ở tương lai (backend chỉ cho lệch đồng hồ 5 phút).
 */
export function observationError(date: Date | null, now: Date = new Date()): string | null {
  if (!date || Number.isNaN(date.getTime())) return 'Vui lòng chọn thời điểm quan sát.';
  if (date.getTime() > now.getTime()) return 'Thời điểm quan sát không được ở tương lai.';
  return null;
}

/** Số ngày lịch (giờ VN) giữa hai thời điểm: dương nếu `date` trước `now`. */
export function daysAgo(date: Date, now: Date = new Date()): number {
  const a = Date.parse(`${toVnDateKey(now)}T00:00:00Z`);
  const b = Date.parse(`${toVnDateKey(date)}T00:00:00Z`);
  return Math.round((a - b) / DAY_MS);
}
