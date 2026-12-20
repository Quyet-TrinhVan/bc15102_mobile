import { Stack, useLocalSearchParams } from 'expo-router';

import { AppScreen } from '@/components/layout/AppScreen';
import { ErrorState, LoadingState } from '@/components/feedback/states';
import { AppCard, AppText, InfoRow, SectionHeader } from '@/components/ui/primitives';
import { StationCard } from '@/features/stations/StationCard';
import { usePlot, useStations } from '@/hooks/queries';
import { formatDateTime } from '@/utils/date';
import { formatArea, formatNumber } from '@/utils/format';

export default function PlotDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const plot = usePlot(id);
  const stations = useStations({ plotId: id });
  if (plot.isPending) return <LoadingState />;
  if (plot.error || !plot.data)
    return (
      <AppScreen>
        <ErrorState error={plot.error} onRetry={() => void plot.refetch()} />
      </AppScreen>
    );
  const p = plot.data;
  return (
    <>
      <Stack.Screen options={{ title: p.name }} />
      <AppScreen
        refreshing={plot.isRefetching}
        onRefresh={() => {
          void plot.refetch();
          void stations.refetch();
        }}
      >
        <AppCard>
          <AppText variant="label">{p.code}</AppText>
          <AppText variant="heading">{p.name}</AppText>
          <InfoRow label="Diện tích" value={formatArea(p.areaHa)} />
          <InfoRow label="Giống" value={p.variety || '—'} />
          <InfoRow label="Năm trồng" value={`${p.plantingYear}`} />
          <InfoRow label="Số cây" value={formatNumber(p.treeCount)} />
          {p.note ? <InfoRow label="Ghi chú" value={p.note} /> : null}
          <InfoRow label="Cập nhật" value={formatDateTime(p.updatedAt)} />
        </AppCard>
        <SectionHeader title={`Trạm trong lô (${stations.data?.length ?? 0})`} />
        {(stations.data ?? []).map((s) => (
          <StationCard key={s.station.id} s={s} onExpired={() => void stations.refetch()} />
        ))}
      </AppScreen>
    </>
  );
}
