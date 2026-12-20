import { router } from 'expo-router';
import { ChevronRight, Leaf } from 'lucide-react-native';
import { useDeferredValue, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { screenStyles } from '@/components/layout/AppScreen';
import { EmptyState, ErrorState, LoadingState, OfflineBanner } from '@/components/feedback/states';
import { SearchBar } from '@/components/ui/forms';
import { SeverityBadge } from '@/components/ui/badges';
import { AppCard, AppText, Badge, Row } from '@/components/ui/primitives';
import { useFarms } from '@/hooks/queries';
import type { FarmSummary } from '@/types/api';
import { colors, spacing } from '@/theme/tokens';
import { formatArea } from '@/utils/format';

export default function FarmsScreen() {
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim());
  const farms = useFarms(q || undefined);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <OfflineBanner />
      <View style={styles.top}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm vùng trồng"
          testID="farm-search"
        />
      </View>
      {farms.isPending ? (
        <LoadingState />
      ) : farms.error && !farms.data ? (
        <ErrorState error={farms.error} onRetry={() => void farms.refetch()} />
      ) : (
        <FlatList
          data={farms.data ?? []}
          keyExtractor={(f) => f.farm.id}
          contentContainerStyle={screenStyles.listContent}
          renderItem={({ item }) => <FarmCard f={item} />}
          ListEmptyComponent={
            <EmptyState
              icon={Leaf}
              title="Chưa có vùng trồng"
              description="Quản lý vùng trồng/lô thực hiện trên Web App."
            />
          }
          refreshControl={
            <RefreshControl
              refreshing={farms.isRefetching}
              onRefresh={() => void farms.refetch()}
              tintColor={colors.primary}
            />
          }
          testID="farm-list"
        />
      )}
    </View>
  );
}

function FarmCard({ f }: { f: FarmSummary }) {
  return (
    <AppCard onPress={() => router.push(`/farms/${f.farm.id}`)} testID={`farm-${f.farm.code}`}>
      <Row style={{ justifyContent: 'space-between' }}>
        <AppText variant="label" color={colors.primary}>
          {f.farm.code}
        </AppText>
        <SeverityBadge level={f.riskLevel} />
      </Row>
      <AppText variant="subheading" style={{ marginTop: 4 }}>
        {f.farm.name}
      </AppText>
      <AppText variant="caption">{f.farm.address}</AppText>
      <Row style={{ marginTop: spacing.sm, flexWrap: 'wrap' }}>
        <Badge label={`${f.plotCount} lô`} tone="primary" />
        <Badge label={`${f.stationCount} trạm`} tone="primary" />
        <Badge label={formatArea(f.farm.areaHa)} tone="neutral" />
        <Badge label={f.farm.crop || '—'} tone="success" />
        {f.openAlerts > 0 ? <Badge label={`${f.openAlerts} cảnh báo mở`} tone="danger" /> : null}
      </Row>
      <Row style={{ justifyContent: 'flex-end', marginTop: 4 }}>
        <ChevronRight size={18} color={colors.textMuted} />
      </Row>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  top: { padding: spacing.lg, paddingBottom: 0 },
});
