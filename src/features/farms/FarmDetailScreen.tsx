import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { ErrorState, LoadingState } from '@/components/feedback/states';
import { SeverityBadge } from '@/components/ui/badges';
import { AppCard, AppText, InfoRow, Row, SectionHeader } from '@/components/ui/primitives';
import { StationCard } from '@/features/stations/StationCard';
import { useFarm, usePlots, useStations } from '@/hooks/queries';
import { colors, spacing } from '@/theme/tokens';
import { formatDateTime } from '@/utils/date';
import { formatArea, formatNumber, NO_DATA } from '@/utils/format';

export default function FarmDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const farm = useFarm(id);
  const plots = usePlots(id);
  const stations = useStations({ farmId: id });
  if (farm.isPending) return <LoadingState />;
  if (farm.error || !farm.data)
    return (
      <AppScreen>
        <ErrorState error={farm.error} onRetry={() => void farm.refetch()} />
      </AppScreen>
    );
  const f = farm.data;
  const refresh = () => {
    void farm.refetch();
    void plots.refetch();
    void stations.refetch();
  };
  return (
    <>
      <Stack.Screen options={{ title: f.farm.name }} />
      <AppScreen refreshing={farm.isRefetching} onRefresh={refresh}>
        <AppCard>
          <Row style={{ justifyContent: 'space-between' }}>
            <AppText variant="label" color={colors.primary}>
              {f.farm.code}
            </AppText>
            <SeverityBadge level={f.riskLevel} />
          </Row>
          <AppText variant="heading" style={{ marginTop: 4 }}>
            {f.farm.name}
          </AppText>
          {f.farm.description ? (
            <AppText variant="caption" style={{ marginTop: 4 }}>
              {f.farm.description}
            </AppText>
          ) : null}
          <View style={{ marginTop: spacing.sm }}>
            <InfoRow label="Địa chỉ" value={f.farm.address || '—'} />
            <InfoRow label="Tỉnh" value={f.farm.province || '—'} />
            <InfoRow label="Diện tích" value={formatArea(f.farm.areaHa)} />
            <InfoRow
              label="Cây trồng"
              value={[f.farm.crop, ...f.farm.varieties].filter(Boolean).join(' · ') || '—'}
            />
            <InfoRow label="Chủ vườn" value={f.farm.ownerName || '—'} />
            <InfoRow label="Số lô / trạm" value={`${f.plotCount} lô · ${f.stationCount} trạm`} />
            <InfoRow label="Cảnh báo đang mở" value={`${f.openAlerts}`} />
            <InfoRow
              label="Rầy trên bẫy hiện tại"
              value={
                stations.data?.some((s) => s.hasCurrentData)
                  ? `${formatNumber(f.latestTotalCount)} con (tổng ảnh mới nhất mỗi trạm)`
                  : NO_DATA
              }
            />
            <InfoRow label="Cập nhật" value={formatDateTime(f.farm.updatedAt)} />
          </View>
        </AppCard>
        <AppCard>
          <SectionHeader title={`Lô trồng (${plots.data?.length ?? 0})`} />
          {(plots.data ?? []).map((p) => (
            <Pressable
              key={p.id}
              onPress={() => router.push(`/plots/${p.id}`)}
              style={{ paddingVertical: 10, flexDirection: 'row', alignItems: 'center' }}
              accessibilityRole="button"
              testID={`plot-${p.code}`}
            >
              <View style={{ flex: 1 }}>
                <AppText variant="body" style={{ fontWeight: '600' }}>
                  {p.code} · {p.name}
                </AppText>
                <AppText variant="caption">
                  {formatArea(p.areaHa)} · {p.variety || '—'} · trồng năm {p.plantingYear} ·{' '}
                  {formatNumber(p.treeCount)} cây
                </AppText>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </Pressable>
          ))}
          {plots.error ? (
            <ErrorState error={plots.error} compact onRetry={() => void plots.refetch()} />
          ) : null}
        </AppCard>
        <SectionHeader title={`Trạm giám sát (${stations.data?.length ?? 0})`} />
        {(stations.data ?? []).map((s) => (
          <StationCard key={s.station.id} s={s} onExpired={() => void stations.refetch()} />
        ))}
        <AppText variant="caption" style={{ textAlign: 'center' }}>
          Thêm/sửa/xóa vùng trồng, lô và trạm thực hiện trên Web App.
        </AppText>
      </AppScreen>
    </>
  );
}
