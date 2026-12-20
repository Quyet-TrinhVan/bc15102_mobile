/**
 * Ngữ nghĩa nghiệp vụ hiển thị (khớp backend monitoring/service.py, DETECTION_WORKFLOW §8):
 *  - Chỉ VERIFIED/ADJUSTED là quan sát. PENDING là bản nháp, REJECTED không bao giờ là số 0.
 *  - Trạm không có quan sát trong phiên ACTIVE: "Chưa có dữ liệu" (không phải 0).
 *  - Nhiều ảnh của CÙNG một tấm bẫy không cộng dồn; kỳ không có ảnh là null.
 */
import type {
  AlertStatus,
  Detection,
  RiskLevel,
  StationSnapshot,
  TrendData,
  VerificationStatus,
} from '@/types/api';
import { ALERT_FLOW, RISK_META } from '@/constants/meta';

export function isObservation(v: VerificationStatus | null | undefined): boolean {
  return v === 'VERIFIED' || v === 'ADJUSTED';
}

/** Số rầy hiện tại của trạm, hoặc null khi phiên hiện tại chưa có quan sát đã xác minh. */
export function stationCurrentCount(
  s: Pick<StationSnapshot, 'hasCurrentData' | 'latestCount'>,
): number | null {
  return s.hasCurrentData ? s.latestCount : null;
}

export type DetectionCountView =
  | { kind: 'pending'; modelCount: number }
  | { kind: 'verified'; verifiedCount: number; modelCount: number }
  | { kind: 'rejected'; modelCount: number };

/** Số đếm hiển thị theo trạng thái xác minh. PENDING không bao giờ được trình bày như đã xác minh. */
export function detectionCountView(
  d: Pick<Detection, 'verification' | 'verifiedCount' | 'rawCount' | 'count'>,
): DetectionCountView {
  const modelCount = d.rawCount;
  switch (d.verification) {
    case 'PENDING':
      return { kind: 'pending', modelCount };
    case 'REJECTED':
      return { kind: 'rejected', modelCount };
    default:
      return { kind: 'verified', verifiedCount: d.verifiedCount ?? d.count, modelCount };
  }
}

/** Chuỗi giá trị của một trạm trên biểu đồ xu hướng — null giữ nguyên (không có quan sát). */
export function trendValues(
  trend: Pick<TrendData, 'points'>,
  stationId: string,
): (number | null)[] {
  return trend.points.map((p) => {
    const v = p[stationId];
    return typeof v === 'number' ? v : null;
  });
}

/** Giá trị lớn nhất bỏ qua null; null nếu không có quan sát nào. */
export function maxObserved(values: readonly (number | null)[]): number | null {
  let max: number | null = null;
  for (const v of values) if (v != null && (max == null || v > max)) max = v;
  return max;
}

/** Số kỳ có quan sát (không tính kỳ trống). */
export const observedCount = (values: readonly (number | null)[]) =>
  values.filter((v) => v != null).length;

export function compareRisk(a: RiskLevel, b: RiskLevel): number {
  return RISK_META[a].order - RISK_META[b].order;
}

/**
 * Trạng thái đích hợp lệ (gợi ý giao diện, cùng quy tắc check_transition của backend):
 * tiến về sau (được bỏ bước), không lùi; ngoại lệ RESOLVED → IN_PROGRESS (mở lại).
 * Backend vẫn kiểm tra lại (ví dụ: không mở lại khi trạm đã có cảnh báo mở khác).
 */
export function allowedAlertTargets(current: AlertStatus): AlertStatus[] {
  if (current === 'RESOLVED') return ['IN_PROGRESS'];
  const idx = ALERT_FLOW.indexOf(current);
  return ALERT_FLOW.filter((_, i) => i > idx);
}

/** RESOLVED bắt buộc ghi chú xử lý (backend: RESOLUTION_NOTE_REQUIRED). */
export const requiresNote = (target: AlertStatus) => target === 'RESOLVED';
