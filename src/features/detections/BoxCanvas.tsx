/**
 * Ảnh gốc + bounding box tương tác (react-native-svg). Tọa độ box chuẩn hóa 0..1 theo ảnh đã xoay EXIF;
 * tỉ lệ khung dùng width/height của CaptureImage (không đoán từ ảnh tải về), ánh xạ "contain" có letterbox.
 *
 * Chế độ:
 *  - select: chạm để chọn khung (khung nhỏ nhất chứa điểm chạm được ưu tiên).
 *  - draw: kéo để vẽ khung thủ công mới (hoặc vẽ lại khung thủ công đang chọn).
 * Không vẽ khung lên ảnh đã chú thích của máy chủ (ảnh đó đã có khung).
 */
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';

import { SignedImage } from '@/components/ui/SignedImage';
import type { BoundingBox } from '@/types/api';
import { colors } from '@/theme/tokens';
import { containLayout, normToView, rectFromDrag, viewToNorm, type NormRect } from '@/utils/boxes';

export type CanvasMode = 'select' | 'draw';

const TAP_SLOP = 6;

export function boxColor(b: BoundingBox): string {
  if (b.rejected) return colors.boxRejected;
  return b.source === 'MANUAL' ? colors.boxManual : colors.boxModel;
}

/** Khung (chưa loại hoặc đã loại) chứa điểm; ưu tiên khung có diện tích nhỏ nhất. */
export function hitTest(
  boxes: readonly BoundingBox[],
  p: { x: number; y: number },
): BoundingBox | null {
  let best: BoundingBox | null = null;
  for (const b of boxes) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (!best || b.w * b.h < best.w * best.h) best = b;
    }
  }
  return best;
}

export function BoxCanvas({
  imageUri,
  imageWidth,
  imageHeight,
  boxes,
  selectedId,
  mode,
  showBoxes = true,
  onSelect,
  onDrawn,
  onImageExpired,
  height,
  testID,
}: {
  imageUri: string | null | undefined;
  imageWidth: number;
  imageHeight: number;
  boxes: readonly BoundingBox[];
  selectedId: string | null;
  mode: CanvasMode;
  showBoxes?: boolean;
  onSelect?: (id: string | null) => void;
  onDrawn?: (rect: NormRect) => void;
  onImageExpired?: () => void;
  height: number;
  testID?: string;
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [draft, setDraft] = useState<NormRect | null>(null);

  const layout = useMemo(
    () => containLayout(imageWidth, imageHeight, size.w, size.h),
    [imageWidth, imageHeight, size],
  );

  // Điểm bắt đầu cử chỉ: chỉ đọc/ghi trong event handler.
  const startRef = useRef<{
    norm: { x: number; y: number };
    x: number;
    y: number;
    pageX: number;
    pageY: number;
  } | null>(null);

  const pointFrom = (e: GestureResponderEvent) => {
    const s = startRef.current;
    if (!s) return null;
    return { x: s.x + (e.nativeEvent.pageX - s.pageX), y: s.y + (e.nativeEvent.pageY - s.pageY) };
  };

  const onGrant = (e: GestureResponderEvent) => {
    const { locationX, locationY, pageX, pageY } = e.nativeEvent;
    startRef.current = {
      norm: viewToNorm({ x: locationX, y: locationY }, layout),
      x: locationX,
      y: locationY,
      pageX,
      pageY,
    };
  };

  const onMove = (e: GestureResponderEvent) => {
    const s = startRef.current;
    const p = pointFrom(e);
    if (mode !== 'draw' || !s || !p) return;
    setDraft(rectFromDrag(s.norm, viewToNorm(p, layout), 0));
  };

  const onRelease = (e: GestureResponderEvent) => {
    const s = startRef.current;
    const p = pointFrom(e);
    startRef.current = null;
    setDraft(null);
    if (!s || !p) return;
    const isTap = Math.abs(p.x - s.x) < TAP_SLOP && Math.abs(p.y - s.y) < TAP_SLOP;
    if (mode === 'draw' && !isTap) {
      const rect = rectFromDrag(s.norm, viewToNorm(p, layout));
      if (rect) onDrawn?.(rect);
    } else if (isTap) {
      onSelect?.(hitTest(boxes, s.norm)?.id ?? null);
    }
  };

  const onLayout = (e: LayoutChangeEvent) =>
    setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

  return (
    <View style={[styles.root, { height }]} onLayout={onLayout} testID={testID}>
      <SignedImage
        uri={imageUri}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        onExpired={onImageExpired}
        accessibilityLabel="Ảnh tấm bẫy"
      />
      {size.w > 0 && showBoxes ? (
        <View
          style={StyleSheet.absoluteFill}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => mode === 'draw'}
          onResponderTerminationRequest={() => mode !== 'draw'}
          onResponderGrant={onGrant}
          onResponderMove={onMove}
          onResponderRelease={onRelease}
          onResponderTerminate={() => {
            startRef.current = null;
            setDraft(null);
          }}
          testID={testID ? `${testID}-overlay` : undefined}
        >
          <Svg width={size.w} height={size.h} pointerEvents="none">
            {boxes.map((b, i) => {
              const r = normToView(b, layout);
              const selected = b.id === selectedId;
              const c = boxColor(b);
              return (
                <Rect
                  key={b.id}
                  x={r.left}
                  y={r.top}
                  width={Math.max(1, r.width)}
                  height={Math.max(1, r.height)}
                  stroke={c}
                  strokeWidth={selected ? 3 : 1.6}
                  strokeDasharray={b.rejected ? '4 3' : undefined}
                  fill={selected ? `${c}33` : 'transparent'}
                  testID={`box-${i}`}
                />
              );
            })}
            {boxes.map((b, i) => {
              if (b.id !== selectedId) return null;
              const r = normToView(b, layout);
              return (
                <SvgText
                  key={`l-${b.id}`}
                  x={r.left}
                  y={Math.max(10, r.top - 4)}
                  fontSize={11}
                  fontWeight="700"
                  fill={boxColor(b)}
                >
                  {`#${i + 1}`}
                </SvgText>
              );
            })}
            {draft
              ? (() => {
                  const r = normToView(draft, layout);
                  return (
                    <Rect
                      x={r.left}
                      y={r.top}
                      width={r.width}
                      height={r.height}
                      stroke={colors.boxManual}
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      fill={`${colors.boxManual}22`}
                    />
                  );
                })()
              : null}
          </Svg>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%', backgroundColor: '#0F1E16', borderRadius: 12, overflow: 'hidden' },
});
