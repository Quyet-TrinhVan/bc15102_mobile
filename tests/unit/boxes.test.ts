import type { BoundingBox } from '@/types/api';
import {
  containLayout,
  countAccepted,
  inferVerification,
  newManualBox,
  normToView,
  rectFromDrag,
  removeManualBox,
  toBoxInputs,
  toggleModelRejected,
  updateManualBox,
  viewToNorm,
} from '@/utils/boxes';
import { hitTest } from '@/features/detections/BoxCanvas';

const model = (id: string, x = 0.1, y = 0.1, w = 0.1, h = 0.1): BoundingBox => ({
  id,
  x,
  y,
  w,
  h,
  label: 'Rầy chổng cánh',
  classId: 0,
  confidence: 0.87,
  source: 'MODEL',
  rejected: false,
});

describe('ánh xạ tọa độ contain/letterbox', () => {
  it('ảnh dọc 1920×2560 trong khung 300×300: pillarbox ngang', () => {
    const l = containLayout(1920, 2560, 300, 300);
    expect(l.drawHeight).toBe(300);
    expect(l.drawWidth).toBe(225);
    expect(l.offsetX).toBe(37.5);
    expect(l.offsetY).toBe(0);
    expect(normToView({ x: 0, y: 0, w: 1, h: 1 }, l)).toEqual({
      left: 37.5,
      top: 0,
      width: 225,
      height: 300,
    });
  });
  it('ảnh ngang 4000×3000 trong khung 300×400: letterbox dọc', () => {
    const l = containLayout(4000, 3000, 300, 400);
    expect(l.drawWidth).toBe(300);
    expect(l.drawHeight).toBe(225);
    expect(l.offsetY).toBe(87.5);
    expect(normToView({ x: 0.5, y: 0.5, w: 0.1, h: 0.2 }, l)).toEqual({
      left: 150,
      top: 200,
      width: 30,
      height: 45,
    });
  });
  it('khung kích thước 0 an toàn', () => {
    expect(containLayout(0, 100, 300, 300).scale).toBe(0);
  });
  it('view → norm đảo ngược và kẹp trong ảnh (bỏ vùng letterbox)', () => {
    const l = containLayout(4000, 3000, 300, 400);
    expect(viewToNorm({ x: 150, y: 200 }, l)).toEqual({ x: 0.5, y: 0.5 });
    expect(viewToNorm({ x: -10, y: 10 }, l)).toEqual({ x: 0, y: 0 });
    expect(viewToNorm({ x: 999, y: 999 }, l)).toEqual({ x: 1, y: 1 });
  });
  it('kéo theo mọi hướng; bỏ khung quá nhỏ', () => {
    expect(rectFromDrag({ x: 0.5, y: 0.6 }, { x: 0.2, y: 0.1 })).toEqual({
      x: 0.2,
      y: 0.1,
      w: 0.3,
      h: 0.5,
    });
    expect(rectFromDrag({ x: 0.5, y: 0.5 }, { x: 0.502, y: 0.6 })).toBeNull();
  });
  it('hit test ưu tiên khung nhỏ nhất', () => {
    const big = model('1', 0, 0, 0.5, 0.5);
    const small = model('2', 0.1, 0.1, 0.05, 0.05);
    expect(hitTest([big, small], { x: 0.12, y: 0.12 })?.id).toBe('2');
    expect(hitTest([big, small], { x: 0.9, y: 0.9 })).toBeNull();
  });
});

describe('xác minh MODEL/MANUAL', () => {
  it('MODEL gửi id + source tường minh + tọa độ nguyên vẹn, không gửi confidence/label', () => {
    const [b] = toBoxInputs([{ ...model('11'), rejected: true }]);
    expect(b).toEqual({
      id: '11',
      x: 0.1,
      y: 0.1,
      w: 0.1,
      h: 0.1,
      source: 'MODEL',
      rejected: true,
    });
  });
  it('MANUAL không có id, confidence null, source MANUAL', () => {
    const m = newManualBox({ x: 0.2, y: 0.2, w: 0.1, h: 0.1 });
    const [b] = toBoxInputs([m]);
    expect(b).toEqual({
      x: 0.2,
      y: 0.2,
      w: 0.1,
      h: 0.1,
      label: null,
      confidence: null,
      source: 'MANUAL',
      rejected: false,
    });
    expect(b).not.toHaveProperty('id');
  });
  it('không gửi trùng box MODEL', () => {
    expect(toBoxInputs([model('1'), model('1')])).toHaveLength(1);
  });
  it('VERIFIED khi không đổi; ADJUSTED khi loại MODEL hoặc thêm MANUAL', () => {
    const boxes = [model('1'), model('2')];
    expect(inferVerification(boxes)).toBe('VERIFIED');
    expect(inferVerification(toggleModelRejected(boxes, '1'))).toBe('ADJUSTED');
    expect(inferVerification([...boxes, newManualBox({ x: 0, y: 0, w: 0.1, h: 0.1 })])).toBe(
      'ADJUSTED',
    );
  });
  it('loại khung MODEL không đổi tọa độ/độ tin cậy; khôi phục được', () => {
    const t = toggleModelRejected([model('1')], '1');
    expect(t[0]).toMatchObject({ x: 0.1, confidence: 0.87, rejected: true });
    expect(toggleModelRejected(t, '1')[0]!.rejected).toBe(false);
    expect(countAccepted(t)).toBe(0);
  });
  it('chỉ xóa/vẽ lại được khung MANUAL cục bộ', () => {
    const m = newManualBox({ x: 0.2, y: 0.2, w: 0.1, h: 0.1 });
    const boxes = [model('1'), m];
    expect(removeManualBox(boxes, '1')).toHaveLength(2);
    expect(removeManualBox(boxes, m.id)).toHaveLength(1);
    expect(updateManualBox(boxes, m.id, { x: 0.5, y: 0.5, w: 0.2, h: 0.2 })[1]).toMatchObject({
      x: 0.5,
      w: 0.2,
    });
    expect(updateManualBox(boxes, '1', { x: 0.5, y: 0.5, w: 0.2, h: 0.2 })[0]).toMatchObject({
      x: 0.1,
    });
  });
});
