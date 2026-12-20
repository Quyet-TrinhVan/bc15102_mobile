import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  ChartLine,
  Layers,
  NotebookPen,
  ScanSearch,
  Settings2,
  TriangleAlert,
  Wrench,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { ErrorState, LoadingState, StaleNotice } from '@/components/feedback/states';
import { AlertStatusBadge, DeviceStatusBadge, SeverityBadge } from '@/components/ui/badges';
import { SignedImage } from '@/components/ui/SignedImage';
import { AppCard, AppText, Badge, InfoRow, Row, SectionHeader } from '@/components/ui/primitives';
import { SYNC_STATUS_META } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { useAlerts, useMonitoringRecords, useStation } from '@/hooks/queries';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatDateTime } from '@/utils/date';
import { stationCurrentCount } from '@/utils/domain';
import { NO_DATA } from '@/utils/format';

export default function StationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useAuth();
  const q = useStation(id);
  const records = useMonitoringRecords({ stationId: id }, !!id);
  const alerts = useAlerts({ stationId: id });

  if (q.isPending) return <LoadingState />;
  if (!q.data)
    return (
      <AppScreen>
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </AppScreen>
    );
  const s = q.data;
  const count = stationCurrentCount(s);
  const latestRecords = (records.data ?? []).slice(0, 8);
  const refresh = () => {
    void q.refetch();
    void records.refetch();
    void alerts.refetch();
  };

  return (
    <>
      <Stack.Screen options={{ title: s.station.code }} />
      <AppScreen refreshing={q.isRefetching} onRefresh={refresh} testID="station-detail">
        {q.error ? <StaleNotice error={q.error} /> : null}
        <AppCard style={{ padding: 0, overflow: 'hidden' }}>
          <SignedImage
            uri={s.latestImage?.imageRef}
            style={styles.hero}
            contentFit="cover"
            onExpired={() => void q.refetch()}
            accessibilityLabel="Ảnh gần nhất"
          />
          <View style={{ padding: spacing.lg, gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <AppText variant="label" color={colors.primary}>
                {s.station.code}
              </AppText>
              <DeviceStatusBadge status={s.station.deviceStatus} />
            </Row>
            <AppText variant="heading">{s.station.name}</AppText>
            <AppText variant="caption">
              {[s.farm?.name, s.plot?.name].filter(Boolean).join(' · ')}
            </AppText>
            <View style={styles.countRow}>
              <View style={{ flex: 1 }}>
                <AppText variant="caption">Số rầy gần nhất (phiên hiện tại)</AppText>
                {count == null ? (
                  <AppText variant="subheading" testID="station-count">
                    {NO_DATA}
                  </AppText>
                ) : (
                  <AppText variant="title" testID="station-count">
                    {count} <AppText variant="caption">con/bẫy</AppText>
                  </AppText>
                )}
                {s.latestRecord ? (
                  <AppText variant="caption">
                    Quan sát lúc {formatDateTime(s.latestRecord.capturedAt)}
                  </AppText>
                ) : null}
              </View>
              {count != null ? <SeverityBadge level={s.riskLevel} /> : null}
            </View>
          </View>
        </AppCard>

        <View style={styles.actions}>
          {can('detection:run') ? (
            <Action
              icon={ScanSearch}
              label="Nhận diện ảnh"
              primary
              onPress={() =>
                router.navigate({ pathname: '/detect', params: { stationId: s.station.id } })
              }
              testID="action-detect"
            />
          ) : null}
          <Action
            icon={ChartLine}
            label="Giám sát"
            onPress={() =>
              router.push({
                pathname: '/monitoring',
                params: { stationId: s.station.id, farmId: s.station.farmId },
              })
            }
            testID="action-monitoring"
          />
          <Action icon={TriangleAlert} label="Cảnh báo" onPress={() => router.push('/alerts')} />
          {can('journal:write') ? (
            <Action
              icon={NotebookPen}
              label="Ghi nhật ký"
              onPress={() =>
                router.push({
                  pathname: '/journals/form',
                  params: { farmId: s.station.farmId, stationId: s.station.id },
                })
              }
              testID="action-journal"
            />
          ) : null}
          <Action
            icon={Settings2}
            label={can('station:write') ? 'Cấu hình' : 'Xem cấu hình'}
            onPress={() => router.push(`/stations/${s.station.id}/config`)}
            testID="action-config"
          />
          <Action
            icon={Layers}
            label="Phiên bẫy"
            onPress={() => router.push(`/stations/${s.station.id}/sessions`)}
            testID="action-sessions"
          />
          <Action
            icon={Wrench}
            label="Bảo trì"
            onPress={() => router.push(`/stations/${s.station.id}/maintenance`)}
            testID="action-maintenance"
          />
        </View>

        <AppCard>
          <SectionHeader title="Phiên bẫy hiện tại" />
          {s.currentSession ? (
            <>
              <InfoRow label="Mã phiên" value={s.currentSession.code} />
              <InfoRow label="Bắt đầu" value={formatDateTime(s.currentSession.startedAt)} />
              <InfoRow label="Loại bẫy" value={s.currentSession.trapType || '—'} />
              {!s.hasCurrentData ? (
                <AppText variant="caption" style={{ marginTop: 4 }}>
                  Phiên hiện tại chưa có dữ liệu (chưa có ảnh đã xác minh).
                </AppText>
              ) : null}
            </>
          ) : (
            <AppText variant="caption">Trạm chưa có phiên bẫy đang hoạt động.</AppText>
          )}
        </AppCard>

        <AppCard>
          <SectionHeader title="Thông tin trạm" />
          <InfoRow
            label="Trạng thái đồng bộ"
            value={SYNC_STATUS_META[s.station.syncStatus].label}
          />
          <InfoRow label="Ảnh gần nhất" value={formatDateTime(s.station.lastCaptureAt)} />
          <InfoRow label="Đồng bộ gần nhất" value={formatDateTime(s.station.lastSyncAt)} />
          <InfoRow
            label="Pin"
            value={
              s.station.batteryPercent == null
                ? 'Không có dữ liệu thiết bị'
                : `${s.station.batteryPercent}%`
            }
          />
          <InfoRow label="Tín hiệu" value={s.station.signalLabel ?? 'Không có dữ liệu thiết bị'} />
          <InfoRow label="Lắp đặt" value={formatDateTime(s.station.installedAt)} />
          {s.station.note ? <InfoRow label="Ghi chú" value={s.station.note} /> : null}
        </AppCard>

        <AppCard>
          <SectionHeader
            title="Lịch sử quan sát"
            action="Xem biểu đồ"
            onAction={() =>
              router.push({
                pathname: '/monitoring',
                params: { stationId: s.station.id, farmId: s.station.farmId },
              })
            }
          />
          {records.isPending ? <AppText variant="caption">Đang tải…</AppText> : null}
          {records.error ? (
            <ErrorState error={records.error} compact onRetry={() => void records.refetch()} />
          ) : null}
          {records.data && latestRecords.length === 0 ? (
            <AppText variant="caption">Chưa có quan sát đã xác minh.</AppText>
          ) : null}
          {latestRecords.map((r) => (
            <Pressable
              key={r.id}
              onPress={() => router.push(`/detections/${r.detectionId}`)}
              style={styles.recordRow}
              accessibilityRole="button"
            >
              <View style={{ flex: 1 }}>
                <AppText variant="body" style={{ fontWeight: '600' }}>
                  {r.trapCount} con/bẫy
                </AppText>
                <AppText variant="caption">
                  {formatDateTime(r.capturedAt)} · {r.sessionCode}
                </AppText>
              </View>
              {r.capturedAtSource === 'DEMO_OBSERVATION' ? (
                <Badge label="DEMO" tone="watch" />
              ) : null}
              <SeverityBadge level={r.riskLevel} short />
            </Pressable>
          ))}
        </AppCard>

        <AppCard>
          <SectionHeader title="Cảnh báo liên quan" />
          {(alerts.data ?? []).length === 0 ? (
            <AppText variant="caption">Không có cảnh báo.</AppText>
          ) : null}
          {(alerts.data ?? []).slice(0, 5).map((a) => (
            <Pressable
              key={a.id}
              onPress={() => router.push(`/alerts/${a.id}`)}
              style={styles.recordRow}
              accessibilityRole="button"
            >
              <View style={{ flex: 1 }}>
                <AppText variant="body" style={{ fontWeight: '600' }}>
                  {a.code}
                </AppText>
                <AppText variant="caption">
                  {formatDateTime(a.createdAt)} · {a.pestCount} con/bẫy
                </AppText>
              </View>
              <SeverityBadge level={a.level} short />
              <AlertStatusBadge status={a.status} />
            </Pressable>
          ))}
        </AppCard>
      </AppScreen>
    </>
  );
}

function Action({
  icon: Icon,
  label,
  onPress,
  primary,
  testID,
}: {
  icon: typeof ScanSearch;
  label: string;
  onPress: () => void;
  primary?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        primary && styles.actionPrimary,
        pressed && { opacity: 0.85 },
      ]}
      accessibilityRole="button"
      testID={testID}
    >
      <Icon size={22} color={primary ? '#fff' : colors.primary} />
      <AppText
        variant="caption"
        color={primary ? '#fff' : colors.text}
        style={{ fontWeight: '600', textAlign: 'center' }}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { height: 220 },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  action: {
    width: '31.8%',
    minHeight: 72,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: spacing.sm,
  },
  actionPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  recordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});
