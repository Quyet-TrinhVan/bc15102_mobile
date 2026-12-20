/**
 * Lịch sử nhận diện (GET /detections). Backend: bỏ trống verification = VERIFIED+ADJUSTED+REJECTED;
 * bản nháp PENDING chỉ hiện khi lọc "Chờ xác minh" — có thể tiếp tục xác minh hoặc bỏ bản nháp.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, ScanSearch } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { screenStyles } from '@/components/layout/AppScreen';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  OfflineBanner,
  StaleNotice,
} from '@/components/feedback/states';
import { AppSelect, FilterChips } from '@/components/ui/forms';
import { SignedImage } from '@/components/ui/SignedImage';
import { VerificationBadge } from '@/components/ui/badges';
import { AppCard, AppText, Badge, Row } from '@/components/ui/primitives';
import { VERIFICATION_META } from '@/constants/meta';
import { useDetections, useFarms, useStations } from '@/hooks/queries';
import type { DetectionItem, VerificationStatus } from '@/types/api';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatDateTime, lastNDays } from '@/utils/date';
import { detectionCountView } from '@/utils/domain';

type VFilter = 'ALL' | VerificationStatus;
type RangeFilter = '7' | '30' | '90' | 'all';

export default function DetectionHistoryScreen() {
  const params = useLocalSearchParams<{ stationId?: string; verification?: string }>();
  const [verification, setVerification] = useState<VFilter>(
    (params.verification as VFilter) ?? 'ALL',
  );
  const [farmId, setFarmId] = useState<string | null>(null);
  const [stationId, setStationId] = useState<string | null>(params.stationId ?? null);
  const [range, setRange] = useState<RangeFilter>('30');
  const dates = useMemo(() => (range === 'all' ? {} : lastNDays(Number(range))), [range]);
  const farms = useFarms();
  const stations = useStations({ farmId: farmId ?? undefined });
  const list = useDetections({
    verification,
    farmId: farmId ?? undefined,
    stationId: stationId ?? undefined,
    ...dates,
    limit: 200,
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <OfflineBanner />
      <View style={styles.filters}>
        <FilterChips<VFilter>
          value={verification}
          onChange={setVerification}
          testIDPrefix="det-status"
          options={[
            { value: 'ALL', label: 'Đã xử lý' },
            ...(Object.keys(VERIFICATION_META) as VerificationStatus[]).map((v) => ({
              value: v,
              label: VERIFICATION_META[v].label,
            })),
          ]}
        />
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
              testID="det-station"
            />
          </View>
        </Row>
        <FilterChips<RangeFilter>
          value={range}
          onChange={setRange}
          options={[
            { value: '7', label: '7 ngày' },
            { value: '30', label: '30 ngày' },
            { value: '90', label: '90 ngày' },
            { value: 'all', label: 'Tất cả' },
          ]}
        />
      </View>
      {list.isPending ? (
        <LoadingState />
      ) : list.error && !list.data ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : (
        <FlatList
          data={list.data ?? []}
          keyExtractor={(d) => d.detection.id}
          contentContainerStyle={screenStyles.listContent}
          renderItem={({ item }) => (
            <DetectionRow item={item} onExpired={() => void list.refetch()} />
          )}
          ListHeaderComponent={list.error ? <StaleNotice error={list.error} /> : undefined}
          ListEmptyComponent={
            <EmptyState
              icon={ScanSearch}
              title="Chưa có kết quả nhận diện"
              description="Ngày lọc theo thời điểm quan sát (giờ Việt Nam)."
            />
          }
          refreshControl={
            <RefreshControl
              refreshing={list.isRefetching}
              onRefresh={() => void list.refetch()}
              tintColor={colors.primary}
            />
          }
          initialNumToRender={8}
          windowSize={7}
          testID="detection-list"
        />
      )}
    </View>
  );
}

function DetectionRow({ item, onExpired }: { item: DetectionItem; onExpired: () => void }) {
  const v = detectionCountView(item.detection);
  return (
    <AppCard
      onPress={() => router.push(`/detections/${item.detection.id}`)}
      style={{ padding: spacing.md }}
      testID={`detection-${item.detection.id}`}
    >
      <Row style={{ alignItems: 'flex-start' }} gap={spacing.md}>
        <SignedImage uri={item.image.imageRef} style={styles.thumb} onExpired={onExpired} />
        <View style={{ flex: 1, gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <VerificationBadge status={item.detection.verification} />
            {item.image.capturedAtSource === 'DEMO_OBSERVATION' ? (
              <Badge label="Lịch sử DEMO" tone="watch" />
            ) : null}
          </Row>
          <AppText variant="body" style={{ fontWeight: '600' }} numberOfLines={1}>
            {item.station
              ? `${item.station.code} · ${item.station.name}`
              : `Trạm #${item.image.stationId}`}
          </AppText>
          <AppText variant="caption">Quan sát: {formatDateTime(item.image.capturedAt)}</AppText>
          <AppText variant="caption" color={colors.text}>
            {v.kind === 'pending'
              ? `AI đếm ${v.modelCount} con · chưa xác minh`
              : v.kind === 'rejected'
                ? 'Ảnh không hợp lệ — không tính'
                : `Đã xác minh ${v.verifiedCount} con (AI: ${v.modelCount})`}
          </AppText>
          {item.image.source === 'SAMPLE' ? <Badge label="Ảnh mẫu" tone="info" /> : null}
        </View>
        <ChevronRight size={18} color={colors.textMuted} />
      </Row>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  filters: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  thumb: { width: 70, height: 92, borderRadius: radius.md },
});
