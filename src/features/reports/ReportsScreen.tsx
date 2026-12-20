import { router } from 'expo-router';
import { ChevronRight, FileSpreadsheet, Plus } from 'lucide-react-native';
import { FlatList, RefreshControl, View } from 'react-native';

import { screenStyles } from '@/components/layout/AppScreen';
import { EmptyState, ErrorState, LoadingState, OfflineBanner } from '@/components/feedback/states';
import { AppButton, AppCard, AppText, Badge, Row } from '@/components/ui/primitives';
import { REPORT_TYPE_META } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { useReports } from '@/hooks/queries';
import { colors } from '@/theme/tokens';
import { formatDate, formatDateTime } from '@/utils/date';

export default function ReportsScreen() {
  const { can } = useAuth();
  const q = useReports();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <OfflineBanner />
      {q.isPending ? (
        <LoadingState />
      ) : q.error && !q.data ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <FlatList
          data={q.data ?? []}
          keyExtractor={(r) => r.id}
          contentContainerStyle={screenStyles.listContent}
          ListHeaderComponent={
            can('report:export') ? (
              <AppButton
                title="Tạo báo cáo mới"
                icon={Plus}
                onPress={() => router.push('/reports/new')}
                testID="report-new"
              />
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              icon={FileSpreadsheet}
              title="Chưa có báo cáo"
              description="Báo cáo đã tạo (CSV) dùng chung với Web App."
            />
          }
          refreshControl={
            <RefreshControl
              refreshing={q.isRefetching}
              onRefresh={() => void q.refetch()}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <AppCard
              onPress={() => router.push(`/reports/${item.id}`)}
              testID={`report-${item.code}`}
            >
              <Row style={{ justifyContent: 'space-between' }}>
                <Badge label={REPORT_TYPE_META[item.params.type].label} tone="primary" />
                <AppText variant="caption">{item.code}</AppText>
              </Row>
              <AppText variant="subheading" style={{ marginTop: 6 }} numberOfLines={2}>
                {item.title}
              </AppText>
              <AppText variant="caption">
                {formatDate(item.params.from)} – {formatDate(item.params.to)}
              </AppText>
              <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
                <AppText variant="caption">
                  Tạo lúc {formatDateTime(item.createdAt)}
                  {item.file ? ' · CSV' : ''}
                </AppText>
                <ChevronRight size={18} color={colors.textMuted} />
              </Row>
            </AppCard>
          )}
          testID="report-list"
        />
      )}
    </View>
  );
}
