import { TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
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
import { FilterChips } from '@/components/ui/forms';
import { ALERT_STATUS_META, RISK_META } from '@/constants/meta';
import { useAlertCounts, useAlerts } from '@/hooks/queries';
import type { AlertStatus, RiskLevel } from '@/types/api';
import { colors } from '@/theme/tokens';

import { AlertCard } from './AlertCard';

type StatusFilter = 'ALL' | AlertStatus;
type LevelFilter = 'ALL' | RiskLevel;

export default function AlertsScreen() {
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [level, setLevel] = useState<LevelFilter>('ALL');
  const alerts = useAlerts({
    status: status === 'ALL' ? undefined : status,
    level: level === 'ALL' ? undefined : level,
  });
  const counts = useAlertCounts();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TabHeader
        title="Cảnh báo"
        subtitle={
          counts.data ? `${counts.data.open} đang mở · ${counts.data.total} tổng` : undefined
        }
      >
        <FilterChips<StatusFilter>
          value={status}
          onChange={setStatus}
          testIDPrefix="alert-status"
          options={[
            { value: 'ALL', label: 'Mọi trạng thái' },
            ...(Object.keys(ALERT_STATUS_META) as AlertStatus[]).map((s) => ({
              value: s,
              label: `${ALERT_STATUS_META[s].label}${counts.data?.byStatus[s] != null ? ` (${counts.data.byStatus[s]})` : ''}`,
            })),
          ]}
        />
        <FilterChips<LevelFilter>
          value={level}
          onChange={setLevel}
          testIDPrefix="alert-level"
          options={[
            { value: 'ALL', label: 'Mọi mức độ' },
            ...(['WATCH', 'WARNING', 'CRITICAL'] as RiskLevel[]).map((l) => ({
              value: l,
              label: RISK_META[l].label,
            })),
          ]}
        />
      </TabHeader>
      <OfflineBanner />
      {alerts.isPending ? (
        <LoadingState />
      ) : alerts.error && !alerts.data ? (
        <ErrorState error={alerts.error} onRetry={() => void alerts.refetch()} />
      ) : (
        <FlatList
          data={alerts.data ?? []}
          keyExtractor={(a) => a.id}
          contentContainerStyle={screenStyles.listContent}
          renderItem={({ item }) => <AlertCard a={item} />}
          ListHeaderComponent={alerts.error ? <StaleNotice error={alerts.error} /> : undefined}
          ListEmptyComponent={
            <EmptyState
              icon={TriangleAlert}
              title="Không có cảnh báo"
              description="Cảnh báo chỉ được máy chủ tạo khi một quan sát đã xác minh vượt ngưỡng."
            />
          }
          refreshControl={
            <RefreshControl
              refreshing={alerts.isRefetching}
              onRefresh={() => {
                void alerts.refetch();
                void counts.refetch();
              }}
              tintColor={colors.primary}
            />
          }
          testID="alert-list"
        />
      )}
    </View>
  );
}
