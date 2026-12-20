/**
 * Giám sát dịch hại: /monitoring/trend (biểu đồ theo NGÀY QUAN SÁT, giờ VN), /monitoring/stats,
 * /monitoring/records. Kỳ không có quan sát = null (đường bị ngắt), không cộng dồn ảnh của cùng một
 * tấm bẫy, không cộng giữa các phiên bẫy — mọi tổng hợp do backend tính.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { ChartLine, ChevronRight } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LineChart, SERIES_COLORS } from '@/components/charts/LineChart';
import { AppScreen } from '@/components/layout/AppScreen';
import { EmptyState, ErrorState, Skeleton, StaleNotice } from '@/components/feedback/states';
import { SeverityBadge } from '@/components/ui/badges';
import { AppDateTimeField, AppSelect, FilterChips } from '@/components/ui/forms';
import { AppCard, AppText, Badge, Row, SectionHeader } from '@/components/ui/primitives';
import { RISK_META } from '@/constants/meta';
import {
  useFarms,
  useMonitoringRecords,
  useMonitoringStats,
  useStations,
  useTrend,
} from '@/hooks/queries';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatDateTime, fromVnParts, lastNDays, toVnDateKey, todayVN } from '@/utils/date';
import { maxObserved, observedCount, trendValues } from '@/utils/domain';

type Preset = '7' | '14' | '30' | 'custom';

const keyToDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return fromVnParts({ year: y!, month: m!, day: d!, hour: 12 });
};

export default function MonitoringScreen() {
  const params = useLocalSearchParams<{ stationId?: string; farmId?: string }>();
  const [farmId, setFarmId] = useState<string | null>(params.farmId ?? null);
  const [stationId, setStationId] = useState<string | null>(params.stationId ?? null);
  const [preset, setPreset] = useState<Preset>('14');
  const [custom, setCustom] = useState(() => lastNDays(30));
  const [metric, setMetric] = useState<'trap' | 'new'>('trap');

  const range = useMemo(
    () => (preset === 'custom' ? custom : lastNDays(Number(preset))),
    [preset, custom],
  );
  const farms = useFarms();
  const stations = useStations({ farmId: farmId ?? undefined });
  const filter = {
    farmId: farmId ?? undefined,
    stationId: stationId ?? undefined,
    from: range.from,
    to: range.to,
  };
  const trend = useTrend({
    farmId: filter.farmId,
    stationIds: stationId ? [stationId] : undefined,
    from: range.from,
    to: range.to,
    metric,
  });
  const stats = useMonitoringStats(filter);
  const records = useMonitoringRecords(filter);

  const series = useMemo(
    () =>
      (trend.data?.series ?? []).map((s, i) => ({
        id: s.id,
        name: `${s.code} · ${s.name}`,
        color: SERIES_COLORS[i % SERIES_COLORS.length]!,
        values: trend.data ? trendValues(trend.data, s.id) : [],
      })),
    [trend.data],
  );
  const hasData = series.some((s) => maxObserved(s.values) != null);
  const refresh = () => {
    void trend.refetch();
    void stats.refetch();
    void records.refetch();
  };

  return (
    <AppScreen
      refreshing={trend.isRefetching || stats.isRefetching}
      onRefresh={refresh}
      testID="monitoring-scroll"
    >
      <AppCard style={{ gap: spacing.xs }}>
        <Row>
          <View style={{ flex: 1 }}>
            <AppSelect
              value={farmId}
              onChange={(v) => {
                setFarmId(v);
                setStationId(null);
              }}
              allowClear
              placeholder="Mọi vùng trồng"
              options={(farms.data ?? []).map((f) => ({ value: f.farm.id, label: f.farm.name }))}
              testID="mon-farm"
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppSelect
              value={stationId}
              onChange={setStationId}
              allowClear
              placeholder="Mọi trạm"
              options={(stations.data ?? []).map((s) => ({
                value: s.station.id,
                label: `${s.station.code} · ${s.station.name}`,
              }))}
              testID="mon-station"
            />
          </View>
        </Row>
        <FilterChips<Preset>
          value={preset}
          onChange={setPreset}
          testIDPrefix="range"
          options={[
            { value: '7', label: '7 ngày' },
            { value: '14', label: '14 ngày' },
            { value: '30', label: '30 ngày' },
            { value: 'custom', label: 'Tùy chọn' },
          ]}
        />
        {preset === 'custom' ? (
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <AppDateTimeField
                label="Từ ngày"
                mode="date"
                value={keyToDate(custom.from)}
                maximumDate={keyToDate(custom.to)}
                onChange={(d) => setCustom((c) => ({ ...c, from: toVnDateKey(d) }))}
                testID="range-from"
              />
            </View>
            <View style={{ flex: 1 }}>
              <AppDateTimeField
                label="Đến ngày"
                mode="date"
                value={keyToDate(custom.to)}
                maximumDate={keyToDate(todayVN())}
                minimumDate={keyToDate(custom.from)}
                onChange={(d) => setCustom((c) => ({ ...c, to: toVnDateKey(d) }))}
                testID="range-to"
              />
            </View>
          </Row>
        ) : null}
        <AppText variant="caption">
          Khoảng{' '}
          {range.from === range.to
            ? range.from
            : `${range.from.split('-').reverse().join('/')} – ${range.to.split('-').reverse().join('/')}`}{' '}
          theo ngày quan sát (giờ Việt Nam).
        </AppText>
      </AppCard>

      <View style={styles.stats}>
        <StatBox
          label="Quan sát đã xác minh"
          value={stats.data?.verifiedRecords}
          loading={stats.isPending}
        />
        <StatBox
          label="Bản nháp chờ xác minh"
          value={stats.data?.pendingRecords}
          loading={stats.isPending}
        />
        <StatBox
          label="Rầy mới trong kỳ (ước lượng)"
          value={stats.data?.newInRange}
          loading={stats.isPending}
        />
        <StatBox
          label="Số phiên bẫy có quan sát"
          value={stats.data?.sessions.length}
          loading={stats.isPending}
        />
        <StatBox
          label="Tổng rầy theo phiên (cao nhất mỗi phiên)"
          value={stats.data?.sessionTotal}
          loading={stats.isPending}
        />
        <StatBox
          label="Rầy trên bẫy hiện tại (phiên đang hoạt động)"
          value={stats.data?.currentTrapTotal}
          loading={stats.isPending}
        />
      </View>
      {stats.error ? <StaleNotice error={stats.error} /> : null}

      <AppCard>
        <SectionHeader title="Diễn biến số rầy" />
        <FilterChips<'trap' | 'new'>
          value={metric}
          onChange={setMetric}
          testIDPrefix="metric"
          options={[
            { value: 'trap', label: 'Số rầy trên bẫy' },
            { value: 'new', label: 'Rầy mới (ước lượng)' },
          ]}
        />
        {trend.isPending ? (
          <Skeleton height={220} style={{ marginTop: spacing.md }} />
        ) : trend.error && !trend.data ? (
          <ErrorState error={trend.error} compact onRetry={() => void trend.refetch()} />
        ) : hasData ? (
          <View style={{ marginTop: spacing.md }}>
            <LineChart
              testID="monitoring-chart"
              labels={(trend.data?.points ?? []).map((p) => p.label)}
              series={series}
              unit={metric === 'trap' ? 'con/bẫy' : 'con'}
              thresholds={
                metric === 'trap'
                  ? (trend.data?.thresholds ?? []).map((t) => ({
                      value: t.minCount,
                      label: t.label,
                      color: RISK_META[t.level].color,
                    }))
                  : []
              }
            />
            <View style={{ marginTop: spacing.sm, gap: 4 }}>
              {series.map((s) => (
                <AppText key={s.id} variant="caption" testID={`series-summary-${s.id}`}>
                  {s.name}: {observedCount(s.values)}/{s.values.length} ngày có quan sát · cao nhất{' '}
                  {maxObserved(s.values) ?? '—'}
                </AppText>
              ))}
              <AppText variant="caption" style={{ fontSize: 11 }}>
                {trend.data?.note}
                {trend.data?.thresholdsDemoDefault
                  ? ' Ngưỡng là giá trị demo, chưa được chuyên gia xác nhận.'
                  : ''}
              </AppText>
            </View>
          </View>
        ) : (
          <EmptyState
            icon={ChartLine}
            title="Không có quan sát trong khoảng đã chọn"
            description="Ngày không có ảnh đã xác minh được để trống — không tính là 0."
          />
        )}
      </AppCard>

      {stats.data?.sessions.length ? (
        <AppCard>
          <SectionHeader title="Phiên bẫy trong kỳ" />
          {stats.data.sessions.map((s) => (
            <Pressable
              key={s.session.id}
              onPress={() =>
                router.push({
                  pathname: '/monitoring/session/[id]',
                  params: { id: s.session.id, stationId: s.session.stationId },
                })
              }
              style={styles.row}
              accessibilityRole="button"
            >
              <View style={{ flex: 1 }}>
                <AppText variant="body" style={{ fontWeight: '600' }} numberOfLines={1}>
                  {s.session.code}
                </AppText>
                <AppText variant="caption">
                  {s.station?.code ?? ''} · {s.recordCount} quan sát ·{' '}
                  {s.session.status === 'ACTIVE' ? 'đang hoạt động' : 'đã đóng'}
                </AppText>
              </View>
              {s.session.origin === 'DEMO_HISTORICAL' ? <Badge label="DEMO" tone="watch" /> : null}
              <ChevronRight size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </AppCard>
      ) : null}

      <AppCard>
        <SectionHeader title={`Lịch sử quan sát (${records.data?.length ?? 0})`} />
        {records.isPending ? <Skeleton height={60} /> : null}
        {records.error && !records.data ? (
          <ErrorState error={records.error} compact onRetry={() => void records.refetch()} />
        ) : null}
        {records.data && records.data.length === 0 ? (
          <AppText variant="caption">Không có quan sát đã xác minh trong kỳ.</AppText>
        ) : null}
        {(records.data ?? []).slice(0, 30).map((r) => (
          <Pressable
            key={r.id}
            onPress={() => router.push(`/detections/${r.detectionId}`)}
            style={styles.row}
            accessibilityRole="button"
            testID={`record-${r.id}`}
          >
            <View style={{ flex: 1 }}>
              <AppText variant="body" style={{ fontWeight: '600' }}>
                {r.trapCount} con/bẫy{r.newCount != null ? ` · +${r.newCount} mới` : ''}
              </AppText>
              <AppText variant="caption">
                {formatDateTime(r.capturedAt)} · {r.stationCode} · {r.sessionCode}
              </AppText>
            </View>
            {r.capturedAtSource === 'DEMO_OBSERVATION' ? <Badge label="DEMO" tone="watch" /> : null}
            <SeverityBadge level={r.riskLevel} short />
          </Pressable>
        ))}
        {(records.data?.length ?? 0) > 30 ? (
          <AppText variant="caption">
            Hiển thị 30 quan sát mới nhất. Thu hẹp khoảng ngày để xem thêm.
          </AppText>
        ) : null}
      </AppCard>
      <AppText variant="caption" style={{ textAlign: 'center', fontSize: 11 }}>
        Hôm nay: {todayVN().split('-').reverse().join('/')} · mọi ngày giờ theo giờ Việt Nam (UTC+7)
      </AppText>
    </AppScreen>
  );
}

function StatBox({
  label,
  value,
  loading,
}: {
  label: string;
  value: number | undefined;
  loading: boolean;
}) {
  return (
    <View style={styles.statBox}>
      <AppText variant="caption" numberOfLines={2}>
        {label}
      </AppText>
      {loading ? (
        <Skeleton height={24} width="40%" />
      ) : (
        <AppText variant="heading">{value ?? '—'}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  statBox: {
    width: '47.8%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});
