/**
 * Biểu đồ đường SVG (react-native-svg), không WebView, không thư viện chart nặng.
 *
 * - Giá trị null = kỳ không có quan sát: đường bị NGẮT, không nội suy, không vẽ thành 0.
 * - Kỳ có giá trị mà hai bên đều trống được vẽ thành chấm đơn.
 * - Đường ngưỡng (nếu có) vẽ nét đứt có nhãn.
 * - Chạm một cột để xem giá trị từng trạm của kỳ đó.
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';

import { AppText } from '@/components/ui/primitives';
import { colors, radius, spacing } from '@/theme/tokens';

export interface ChartSeries {
  id: string;
  name: string;
  color: string;
  values: (number | null)[];
}

export interface ChartThreshold {
  value: number;
  label: string;
  color: string;
}

export const SERIES_COLORS = ['#1D633D', '#0E7490', '#EA580C', '#7C3AED', '#CA8A04', '#DB2777'];

const PAD = { left: 34, right: 12, top: 14, bottom: 26 };

/** Đoạn liên tục (bỏ null) của một chuỗi giá trị — dùng để vẽ đường bị ngắt tại kỳ trống. */
export function segments(values: readonly (number | null)[]): { index: number; value: number }[][] {
  const out: { index: number; value: number }[][] = [];
  let current: { index: number; value: number }[] = [];
  values.forEach((v, index) => {
    if (v == null) {
      if (current.length) out.push(current);
      current = [];
    } else {
      current.push({ index, value: v });
    }
  });
  if (current.length) out.push(current);
  return out;
}

/** Trục Y "đẹp": bội số 1/2/5 bao trùm giá trị lớn nhất (tối thiểu 5). */
export function niceMax(max: number): number {
  if (max <= 5) return 5;
  const pow = 10 ** Math.floor(Math.log10(max));
  for (const m of [1, 2, 5, 10]) if (m * pow >= max) return m * pow;
  return 10 * pow;
}

export function LineChart({
  labels,
  series,
  thresholds = [],
  height = 220,
  unit = 'con/bẫy',
  testID,
}: {
  labels: string[];
  series: ChartSeries[];
  thresholds?: ChartThreshold[];
  height?: number;
  unit?: string;
  testID?: string;
}) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  const yMax = useMemo(() => {
    let max = 0;
    for (const s of series) for (const v of s.values) if (v != null && v > max) max = v;
    for (const t of thresholds) if (t.value > max) max = t.value;
    return niceMax(max);
  }, [series, thresholds]);

  const n = labels.length;
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = height - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (n <= 1 ? plotW / 2 : (i * plotW) / (n - 1));
  const y = (v: number) => PAD.top + plotH - (v / yMax) * plotH;
  const ticks = [0, yMax / 2, yMax];
  const labelEvery = Math.max(1, Math.ceil(n / 6));
  const colW = n <= 1 ? plotW : plotW / (n - 1);
  // Luôn ghi nhãn kỳ cuối, bỏ nhãn đều đặn quá sát nó để không chồng chữ.
  const showLabel = (i: number) =>
    i === n - 1 || (i % labelEvery === 0 && n - 1 - i >= Math.ceil(labelEvery * 0.7));

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View testID={testID} accessibilityLabel={`Biểu đồ số rầy (${unit})`}>
      <View style={{ height }} onLayout={onLayout}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            {ticks.map((t) => (
              <G key={t}>
                <Line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(t)}
                  y2={y(t)}
                  stroke={colors.border}
                  strokeWidth={1}
                />
                <SvgText
                  x={PAD.left - 6}
                  y={y(t) + 4}
                  fontSize={10}
                  fill={colors.textMuted}
                  textAnchor="end"
                >
                  {Math.round(t)}
                </SvgText>
              </G>
            ))}
            {thresholds.map((t) => (
              <G key={`th-${t.label}`}>
                <Line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(t.value)}
                  y2={y(t.value)}
                  stroke={t.color}
                  strokeDasharray="5 4"
                  strokeWidth={1}
                />
                <SvgText
                  x={width - PAD.right}
                  y={y(t.value) - 3}
                  fontSize={9}
                  fill={t.color}
                  textAnchor="end"
                >
                  {`${t.label} ≥ ${t.value}`}
                </SvgText>
              </G>
            ))}
            {labels.map((l, i) =>
              showLabel(i) ? (
                <SvgText
                  key={`x-${i}`}
                  x={x(i)}
                  y={height - 8}
                  fontSize={10}
                  fill={colors.textMuted}
                  textAnchor="middle"
                >
                  {l}
                </SvgText>
              ) : null,
            )}
            {selected != null ? (
              <Line
                x1={x(selected)}
                x2={x(selected)}
                y1={PAD.top}
                y2={PAD.top + plotH}
                stroke={colors.borderStrong}
                strokeWidth={1}
              />
            ) : null}
            {series.map((s) =>
              segments(s.values).map((seg, k) =>
                seg.length === 1 ? (
                  <Circle
                    key={`${s.id}-${k}`}
                    cx={x(seg[0]!.index)}
                    cy={y(seg[0]!.value)}
                    r={3.5}
                    fill={s.color}
                  />
                ) : (
                  <G key={`${s.id}-${k}`}>
                    <Path
                      d={seg
                        .map((p, j) => `${j === 0 ? 'M' : 'L'}${x(p.index)},${y(p.value)}`)
                        .join(' ')}
                      stroke={s.color}
                      strokeWidth={2.4}
                      fill="none"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    {seg.map((p) => (
                      <Circle
                        key={p.index}
                        cx={x(p.index)}
                        cy={y(p.value)}
                        r={2.6}
                        fill={s.color}
                      />
                    ))}
                  </G>
                ),
              ),
            )}
          </Svg>
        ) : null}
        {width > 0 && n > 0 ? (
          <View
            style={[
              StyleSheet.absoluteFill,
              { flexDirection: 'row', left: n <= 1 ? PAD.left : PAD.left - colW / 2 },
            ]}
          >
            {labels.map((l, i) => (
              <Pressable
                key={`hit-${i}`}
                style={{ width: colW, height }}
                onPress={() => setSelected((cur) => (cur === i ? null : i))}
                accessibilityRole="button"
                accessibilityLabel={`Kỳ ${l}`}
              />
            ))}
          </View>
        ) : null}
      </View>
      {selected != null && labels[selected] != null ? (
        <View style={styles.tooltip} testID="chart-tooltip">
          <AppText variant="label">{labels[selected]}</AppText>
          {series.map((s) => {
            const v = s.values[selected];
            return (
              <View key={s.id} style={styles.tooltipRow}>
                <View style={[styles.dot, { backgroundColor: s.color }]} />
                <AppText variant="caption" style={{ flex: 1 }} numberOfLines={1}>
                  {s.name}
                </AppText>
                <AppText variant="caption" color={colors.text} style={{ fontWeight: '600' }}>
                  {v == null ? 'Không có quan sát' : `${v} ${unit}`}
                </AppText>
              </View>
            );
          })}
        </View>
      ) : null}
      {series.length > 1 ? (
        <View style={styles.legend}>
          {series.map((s) => (
            <View key={s.id} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: s.color }]} />
              <AppText variant="caption">{s.name}</AppText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tooltip: {
    marginTop: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    gap: 4,
  },
  tooltipRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
