/**
 * Chi tiết phiên bẫy: quan sát của phiên (/monitoring/records?trapSessionId) và thống kê.
 * Phân biệt "quan sát cuối" và "số lớn nhất quan sát được"; phiên chưa có quan sát = "Chưa có dữ liệu".
 */
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { ErrorState, LoadingState } from '@/components/feedback/states';
import { SeverityBadge } from '@/components/ui/badges';
import { AppCard, AppText, Badge, InfoRow, SectionHeader } from '@/components/ui/primitives';
import { useMonitoringRecords, useTrapSessions } from '@/hooks/queries';
import { colors, spacing } from '@/theme/tokens';
import { formatDateTime } from '@/utils/date';
import { NO_DATA } from '@/utils/format';

export default function TrapSessionDetailScreen() {
  const { id, stationId } = useLocalSearchParams<{ id: string; stationId?: string }>();
  const sessions = useTrapSessions(stationId);
  const records = useMonitoringRecords({ trapSessionId: id }, !!id);
  const summary = sessions.data?.find((s) => s.session.id === id);

  if (records.isPending) return <LoadingState />;
  if (records.error && !records.data)
    return (
      <AppScreen>
        <ErrorState error={records.error} onRetry={() => void records.refetch()} />
      </AppScreen>
    );
  const rows = [...(records.data ?? [])].sort(
    (a, b) => Date.parse(a.capturedAt) - Date.parse(b.capturedAt),
  );
  const last = rows[rows.length - 1];
  const peak = rows.reduce<number | null>(
    (m, r) => (m == null || r.trapCount > m ? r.trapCount : m),
    null,
  );
  const session = summary?.session;

  return (
    <>
      <Stack.Screen options={{ title: session?.code ?? 'Phiên bẫy' }} />
      <AppScreen
        refreshing={records.isRefetching}
        onRefresh={() => {
          void records.refetch();
          void sessions.refetch();
        }}
      >
        <AppCard>
          <SectionHeader title="Phiên bẫy" />
          {session ? (
            <>
              <InfoRow label="Mã phiên" value={session.code} />
              <InfoRow
                label="Trạng thái"
                value={session.status === 'ACTIVE' ? 'Đang hoạt động' : 'Đã đóng'}
              />
              <InfoRow label="Bắt đầu" value={formatDateTime(session.startedAt)} />
              <InfoRow
                label="Kết thúc"
                value={session.endedAt ? formatDateTime(session.endedAt) : '—'}
              />
              {session.origin === 'DEMO_HISTORICAL' ? (
                <Badge
                  label="Phiên lịch sử DEMO do máy chủ tạo — không phải phiên ghi nhận tại vườn"
                  tone="watch"
                  style={{ marginTop: 6 }}
                />
              ) : null}
              {session.note ? (
                <AppText variant="caption" style={{ marginTop: 6 }}>
                  {session.note}
                </AppText>
              ) : null}
            </>
          ) : (
            <AppText variant="caption">Phiên #{id}</AppText>
          )}
        </AppCard>
        <View style={styles.boxes}>
          <Stat label="Số quan sát" value={`${rows.length}`} />
          <Stat
            label="Quan sát cuối"
            value={last ? `${last.trapCount} con` : NO_DATA}
            testID="session-last"
          />
          <Stat
            label="Lớn nhất quan sát được"
            value={peak == null ? NO_DATA : `${peak} con`}
            testID="session-peak"
          />
        </View>
        <AppCard>
          <SectionHeader title="Quan sát trong phiên" />
          {rows.length === 0 ? (
            <AppText variant="caption">{NO_DATA} — phiên chưa có ảnh đã xác minh.</AppText>
          ) : null}
          {rows.map((r) => (
            <Pressable
              key={r.id}
              onPress={() => router.push(`/detections/${r.detectionId}`)}
              style={styles.row}
              accessibilityRole="button"
            >
              <View style={{ flex: 1 }}>
                <AppText variant="body" style={{ fontWeight: '600' }}>
                  {r.trapCount} con/bẫy
                  {r.newCount != null ? ` · +${r.newCount} mới` : ' · mới: không xác định'}
                </AppText>
                <AppText variant="caption">{formatDateTime(r.capturedAt)}</AppText>
              </View>
              <SeverityBadge level={r.riskLevel} short />
            </Pressable>
          ))}
        </AppCard>
      </AppScreen>
    </>
  );
}

function Stat({ label, value, testID }: { label: string; value: string; testID?: string }) {
  return (
    <View style={styles.stat} testID={testID}>
      <AppText variant="caption">{label}</AppText>
      <AppText variant="subheading">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', gap: spacing.sm },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: 2,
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
