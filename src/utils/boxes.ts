/**
 * Bounding box: quy ước tọa độ và hợp đồng xác minh (backend là nguồn sự thật).
 *
 * Backend trả box CHUẨN HÓA 0..1: x, y = góc trên-trái; w, h = kích thước; tính trên ảnh gốc
 * SAU KHI xoay theo EXIF (validate_image dùng ImageOps.exif_transpose; CaptureImage.width/height là
 * kích thước đã xoay, ảnh phục vụ qua proxy cũng là bản đã lưu). Vì vậy chỉ cần ánh xạ contain:
 *   view = offset + norm * drawSize.
 */
import type { BoundingBox, BoundingBoxInput } from '@/types/api';

export interface ContainLayout {
  /** Kích thước ảnh hiển thị (pt) và lề letterbox trong khung. */
  drawWidth: number;
  drawHeight: number;
  offsetX: number;
  offsetY: number;
  scale: number;
}

/** Bố cục "contain": ảnh nằm trọn trong khung, giữ tỉ lệ, căn giữa (letterbox/pillarbox). */
export function containLayout(
  imageWidth: number,
  imageHeight: number,
  boxWidth: number,
  boxHeight: number,
): ContainLayout {
  if (imageWidth <= 0 || imageHeight <= 0 || boxWidth <= 0 || boxHeight <= 0) {
    return { drawWidth: 0, drawHeight: 0, offsetX: 0, offsetY: 0, scale: 0 };
  }
  const scale = Math.min(boxWidth / imageWidth, boxHeight / imageHeight);
  const drawWidth = imageWidth * scale;
  const drawHeight = imageHeight * scale;
  return {
    drawWidth,
    drawHeight,
    offsetX: (boxWidth - drawWidth) / 2,
    offsetY: (boxHeight - drawHeight) / 2,
    scale,
  };
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface NormRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function normToView(box: NormRect, layout: ContainLayout): Rect {
  return {
    left: layout.offsetX + box.x * layout.drawWidth,
    top: layout.offsetY + box.y * layout.drawHeight,
    width: box.w * layout.drawWidth,
    height: box.h * layout.drawHeight,
  };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Điểm trong khung hiển thị → tọa độ chuẩn hóa (kẹp trong ảnh, bỏ phần letterbox). */
export function viewToNorm(
  point: { x: number; y: number },
  layout: ContainLayout,
): { x: number; y: number } {
  if (layout.drawWidth <= 0 || layout.drawHeight <= 0) return { x: 0, y: 0 };
  return {
    x: clamp01((point.x - layout.offsetX) / layout.drawWidth),
    y: clamp01((point.y - layout.offsetY) / layout.drawHeight),
  };
}

/** Kích thước tối thiểu của khung thủ công (tỉ lệ theo cạnh ảnh) — tránh khung "chấm" do chạm nhầm. */
export const MIN_MANUAL_SIZE = 0.01;

/** Khung chuẩn hóa từ hai điểm kéo (bất kỳ hướng), kẹp trong ảnh; null nếu quá nhỏ. */
export function rectFromDrag(
  a: { x: number; y: number },
  b: { x: number; y: number },
  minSize: number = MIN_MANUAL_SIZE,
): NormRect | null {
  const x1 = clamp01(Math.min(a.x, b.x));
  const y1 = clamp01(Math.min(a.y, b.y));
  const x2 = clamp01(Math.max(a.x, b.x));
  const y2 = clamp01(Math.max(a.y, b.y));
  const w = x2 - x1;
  const h = y2 - y1;
  if (w < minSize || h < minSize) return null;
  return { x: round6(x1), y: round6(y1), w: round6(w), h: round6(h) };
}

const round6 = (v: number) => Math.round(v * 1e6) / 1e6;

/** Tiền tố id của khung người dùng vừa vẽ, chưa lưu trên máy chủ (không bao giờ gửi đi). */
export const LOCAL_BOX_PREFIX = 'local-';
export const isLocalBox = (b: Pick<BoundingBox, 'id'>) => b.id.startsWith(LOCAL_BOX_PREFIX);

let localCounter = 0;
export function newManualBox(rect: NormRect, label = 'Rầy chổng cánh'): BoundingBox {
  localCounter += 1;
  return {
    id: `${LOCAL_BOX_PREFIX}${Date.now()}-${localCounter}`,
    ...rect,
    label,
    classId: 0,
    confidence: null, // không bịa độ tin cậy cho khung thủ công
    source: 'MANUAL',
    rejected: false,
  };
}

/**
 * Khung gửi khi xác nhận (POST /detections/{id}/confirm). Hợp đồng backend:
 *  - MODEL: gửi `id` + `source: 'MODEL'` (bắt buộc tường minh) + tọa độ ĐÚNG như đã nhận; backend
 *    chỉ đọc `rejected`; không gửi confidence/label để không thể "sửa" chúng.
 *  - MANUAL: không có `id`, `source: 'MANUAL'`, `confidence: null`.
 * Mỗi khung MODEL gửi đúng một lần.
 */
export function toBoxInputs(boxes: readonly BoundingBox[]): BoundingBoxInput[] {
  const seen = new Set<string>();
  const out: BoundingBoxInput[] = [];
  for (const b of boxes) {
    if (b.source === 'MODEL' && !isLocalBox(b)) {
      if (seen.has(b.id)) continue;
      seen.add(b.id);
      out.push({
        id: b.id,
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        source: 'MODEL',
        rejected: !!b.rejected,
      });
    } else {
      out.push({
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        label: null,
        confidence: null,
        source: 'MANUAL',
        rejected: !!b.rejected,
      });
    }
  }
  return out;
}

/** Trạng thái xác minh suy ra (cùng quy tắc backend): ADJUSTED khi loại khung mô hình hoặc có khung thủ công. */
export function inferVerification(boxes: readonly BoundingBox[]): 'VERIFIED' | 'ADJUSTED' {
  return boxes.some((b) => (b.source === 'MODEL' && b.rejected) || b.source === 'MANUAL')
    ? 'ADJUSTED'
    : 'VERIFIED';
}

/**
 * Số khung đang được chấp nhận — CHỈ để xem trước trên màn hình. Số chính thức luôn là
 * `verifiedCount` backend trả về sau khi xác nhận.
 */
export const countAccepted = (boxes: readonly BoundingBox[]) =>
  boxes.filter((b) => !b.rejected).length;

/** Đảo trạng thái loại bỏ của một khung MODEL (không đổi tọa độ/độ tin cậy/nhãn). */
export function toggleModelRejected(boxes: readonly BoundingBox[], id: string): BoundingBox[] {
  return boxes.map((b) =>
    b.id === id && b.source === 'MODEL' ? { ...b, rejected: !b.rejected } : b,
  );
}

/** Xóa khung thủ công cục bộ; khung MODEL không thể xóa (chỉ có thể đánh dấu loại bỏ). */
export function removeManualBox(boxes: readonly BoundingBox[], id: string): BoundingBox[] {
  return boxes.filter((b) => !(b.id === id && b.source === 'MANUAL' && isLocalBox(b)));
}

/** Cập nhật tọa độ khung thủ công cục bộ. */
export function updateManualBox(
  boxes: readonly BoundingBox[],
  id: string,
  rect: NormRect,
): BoundingBox[] {
  return boxes.map((b) =>
    b.id === id && b.source === 'MANUAL' && isLocalBox(b) ? { ...b, ...rect } : b,
  );
}
