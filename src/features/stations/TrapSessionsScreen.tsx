/**
 * Lịch sử phiên bẫy (GET /stations/{id}/trap-sessions) + bắt đầu/đóng phiên (station:write).
 * Thời điểm do máy chủ ghi (không gửi startedAt/endedAt) — không tự sửa ranh giới phiên.
 * "Số cuối phiên" là số của quan sát cuối cùng (finalCount) — không phải số lớn nhất.
 */
import { useMutation } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ChevronRight, CirclePlay, CircleStop } from 'lucide-react-native';
import { Alert, FlatList, RefreshControl, View } from 'react-native';

import { screenStyles } from '@/components/layout/AppScreen';
import { EmptyState, ErrorState, InlineError, LoadingState } from '@/components/feedback/states';
import { SeverityBadge } from '@/components/ui/badges';
import { AppButton, AppCard, AppText, Badge, InfoRow, Row } from '@/components/ui/primitives';
import { useAuth } from '@/features/auth/AuthProvider';
import { useInvalidate, useStation, useTrapSessions } from '@/hooks/queries';
import { stationApi } from '@/services/api/endpoints';
import { colors, spacing } from '@/theme/tokens';
import { formatDateTime } from '@/utils/date';

export default function TrapSessionsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useAuth();
  const station = useStation(id);
  const sessions = useTrapSessions(id);
  const invalidate = useInvalidate();
  const after = () =>
    invalidate('trap-sessions', 'stations', 'monitoring', 'dashboard', 'activities');
  const start = useMutation({
    mutationFn: () => stationApi.startTrapSession(id!, { note: 'Bắt đầu từ ứng dụng di động' }),
    onSuccess: after,
  });
  const close = useMutation({
    mutationFn: (sid: string) => stationApi.closeTrapSession(sid, {}),
    onSuccess: after,
  });
  const active = station.data?.currentSession ?? null;

  return (
    <>
      <Stack.Screen options={{ title: `Phiên bẫy ${station.data?.station.code ?? ''}` }} />
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {sessions.isPending ? (
          <LoadingState />
        ) : sessions.error && !sessions.data ? (
          <ErrorState error={sessions.error} onRetry={() => void sessions.refetch()} />
        ) : (
          <FlatList
            data={sessions.data ?? []}
            keyExtractor={(s) => s.session.id}
            contentContainerStyle={screenStyles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={sessions.isRefetching}
                onRefresh={() => {
                  void sessions.refetch();
                  void station.refetch();
                }}
                tintColor={colors.primary}
              />
            }
            ListHeaderComponent={
              can('station:write') ? (
                <AppCard style={{ gap: spacing.sm }}>
                  <AppText variant="caption">
                    Thay tấm bẫy nên ghi bằng nhật ký “Thay bẫy dính” (đóng phiên cũ và mở phiên mới
                    trong cùng giao dịch). Các nút dưới đây thao tác trực tiếp trên phiên.
                  </AppText>
                  <Row>
                    <AppButton
                      title="Bắt đầu phiên mới"
                      icon={CirclePlay}
                      style={{ flex: 1 }}
                      loading={start.isPending}
                      onPress={() =>
                        Alert.alert(
                          'Bắt đầu phiên bẫy mới?',
                          active
                            ? `Phiên ${active.code} đang hoạt động sẽ được máy chủ đóng tại thời điểm hiện tại.`
                            : 'Máy chủ ghi thời điểm bắt đầu là thời điểm hiện tại.',
                          [
                            { text: 'Hủy', style: 'cancel' },
                            { text: 'Bắt đầu', onPress: () => start.mutate() },
                          ],
                        )
                      }
                      testID="session-start"
                    />
                    {active ? (
                      <AppButton
                        title="Đóng phiên"
                        icon={CircleStop}
                        variant="outline"
                        style={{ flex: 1 }}
                        loading={close.isPending}
                        onPress={() =>
                          Alert.alert(
                            `Đóng phiên ${active.code}?`,
                            'Trạm sẽ không có phiên đang hoạt động cho tới khi bắt đầu phiên mới.',
                            [
                              { text: 'Hủy', style: 'cancel' },
                              {
                                text: 'Đóng phiên',
                                style: 'destructive',
                                onPress: () => close.mutate(active.id),
                              },
                            ],
                          )
                        }
                        testID="session-close"
                      />
                    ) : undefined}
                  </Row>
                  <InlineError error={start.error ?? close.error} />
                </AppCard>
              ) : undefined
            }
            ListEmptyComponent={<EmptyState title="Chưa có phiên bẫy" />}
            renderItem={({ item }) => (
              <AppCard
                onPress={() =>
                  router.push({
                    pathname: '/monitoring/session/[id]',
                    params: { id: item.session.id, stationId: id },
                  })
                }
                testID={`session-${item.session.code}`}
              >
                <Row style={{ justifyContent: 'space-between' }}>
                  <AppText variant="subheading" style={{ flex: 1 }} numberOfLines={1}>
                    {item.session.code}
                  </AppText>
                  <Badge
                    label={item.session.status === 'ACTIVE' ? 'Đang hoạt động' : 'Đã đóng'}
                    tone={item.session.status === 'ACTIVE' ? 'success' : 'neutral'}
                  />
                </Row>
                {item.session.origin === 'DEMO_HISTORICAL' ? (
                  <Badge
                    label="Phiên lịch sử DEMO (máy chủ tạo)"
                    tone="watch"
                    style={{ marginTop: 4 }}
                  />
                ) : null}
                <InfoRow label="Bắt đầu" value={formatDateTime(item.session.startedAt)} />
                <InfoRow
                  label="Kết thúc"
                  value={item.session.endedAt ? formatDateTime(item.session.endedAt) : '—'}
                />
                <InfoRow label="Số quan sát" value={`${item.recordCount}`} />
                <InfoRow
                  label="Số rầy ở quan sát cuối"
                  value={item.recordCount > 0 ? `${item.finalCount} con` : 'Chưa có dữ liệu'}
                />
                <Row style={{ justifyContent: 'space-between' }}>
                  {item.recordCount > 0 ? (
                    <SeverityBadge level={item.peakLevel} />
                  ) : (
                    <AppText variant="caption">Chưa có dữ liệu</AppText>
                  )}
                  <ChevronRight size={18} color={colors.textMuted} />
                </Row>
              </AppCard>
            )}
          />
        )}
      </View>
    </>
  );
}
