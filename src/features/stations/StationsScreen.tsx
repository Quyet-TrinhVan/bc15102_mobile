import { RadioTower } from 'lucide-react-native';
import { useDeferredValue, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';

import { screenStyles } from '@/components/layout/AppScreen';
import { TabHeader } from '@/components/layout/TabHeader';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  OfflineBanner,
  StaleNotice,
} from '@/components/feedback/states';
import { AppSelect, FilterChips, SearchBar } from '@/components/ui/forms';
import { RISK_META } from '@/constants/meta';
import { useFarms, useStations } from '@/hooks/queries';
import type { RiskLevel } from '@/types/api';
import { colors } from '@/theme/tokens';

import { StationCard } from './StationCard';

type RiskFilter = 'ALL' | RiskLevel;

export default function StationsScreen() {
  const [search, setSearch] = useState('');
  const [farmId, setFarmId] = useState<string | null>(null);
  const [risk, setRisk] = useState<RiskFilter>('ALL');
  const q = useDeferredValue(search.trim());
  const farms = useFarms();
  const stations = useStations({
    search: q || undefined,
    farmId: farmId ?? undefined,
    riskLevel: risk === 'ALL' ? undefined : risk,
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TabHeader
        title="Trạm giám sát"
        subtitle={stations.data ? `${stations.data.length} trạm` : undefined}
      >
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm theo mã hoặc tên trạm"
          testID="station-search"
        />
        <AppSelect
          value={farmId}
          onChange={setFarmId}
          allowClear
          placeholder="Tất cả vùng trồng"
          options={(farms.data ?? []).map((f) => ({ value: f.farm.id, label: f.farm.name }))}
          testID="station-farm-filter"
        />
        <FilterChips<RiskFilter>
          value={risk}
          onChange={setRisk}
          testIDPrefix="risk"
          options={[
            { value: 'ALL', label: 'Tất cả mức' },
            ...(['NORMAL', 'WATCH', 'WARNING', 'CRITICAL'] as RiskLevel[]).map((l) => ({
              value: l,
              label: RISK_META[l].label,
            })),
          ]}
        />
      </TabHeader>
      <OfflineBanner />
      {stations.isPending ? (
        <LoadingState />
      ) : stations.error && !stations.data ? (
        <ErrorState error={stations.error} onRetry={() => void stations.refetch()} />
      ) : (
        <FlatList
          data={stations.data ?? []}
          keyExtractor={(s) => s.station.id}
          contentContainerStyle={screenStyles.listContent}
          renderItem={({ item }) => (
            <StationCard s={item} onExpired={() => void stations.refetch()} />
          )}
          ListHeaderComponent={stations.error ? <StaleNotice error={stations.error} /> : undefined}
          ListEmptyComponent={
            <EmptyState
              icon={RadioTower}
              title="Không có trạm phù hợp"
              description="Thử bỏ bớt bộ lọc hoặc kéo xuống để làm mới."
            />
          }
          refreshControl={
            <RefreshControl
              refreshing={stations.isRefetching}
              onRefresh={() => void stations.refetch()}
              tintColor={colors.primary}
            />
          }
          testID="station-list"
        />
      )}
    </View>
  );
}
