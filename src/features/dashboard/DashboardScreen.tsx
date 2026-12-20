/**
 * Tổng quan: số liệu thật từ backend. Không cộng dồn số rầy phía client, không biến kỳ trống thành 0,
 * không tự tạo dữ liệu biểu đồ.
 */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  Bell,
  ChevronRight,
  Leaf,
  RadioTower,
  ScanSearch,
  ShieldCheck,
  TriangleAlert,
  Bug,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LineChart, SERIES_COLORS } from '@/components/charts/LineChart';
import { AppScreen } from '@/components/layout/AppScreen';
import { EmptyState, ErrorState, Skeleton, StaleNotice } from '@/components/feedback/states';
import { AppSelect } from '@/components/ui/forms';
import { AppCard, AppIconButton, AppText, Row, SectionHeader } from '@/components/ui/primitives';
import { RISK_META } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { AlertCard } from '@/features/alerts/AlertCard';
import { StationCard } from '@/features/stations/StationCard';
import {
  useActivities,
  useAlerts,
  useDashboardMetrics,
  useFarms,
  useStations,
  useTrend,
  useUnreadCount,
} from '@/hooks/queries';
import { colors, radius, shadow, spacing } from '@/theme/tokens';
import { formatDateTime, lastNDays } from '@/utils/date';
import { compareRisk, maxObserved, trendValues } from '@/utils/domain';
import { formatNumber } from '@/utils/format';

import { ActivityItem } from './ActivityItem';

const logo = require('../../../assets/logo.png');

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [farmId, setFarmId] = useState<string | null>(null);
  const fid = farmId ?? undefined;
  const range = useMemo(() => lastNDays(14), []);

  const farms = useFarms();
  const metrics = useDashboardMetrics(fid);
  const stations = useStations({ farmId: fid });
  const alerts = useAlerts({ farmId: fid });
  const trend = useTrend({ farmId: fid, from: range.from, to: range.to });
  const activities = useActivities(fid, 6);
  const unread = useUnreadCount();

  const refreshing = metrics.isRefetching || stations.isRefetching || trend.isRefetching;
  const refresh = () => {
    void metrics.refetch();
    void stations.refetch();
    void alerts.refetch();
    void trend.refetch();
    void activities.refetch();
    void unread.refetch();
    void farms.refetch();
  };

  const attention = useMemo(
    () =>
      [...(stations.data ?? [])]
        .filter((s) => s.hasCurrentData && s.riskLevel !== 'NORMAL')
        .sort((a, b) => compareRisk(b.riskLevel, a.riskLevel))
        .slice(0, 3),
    [stations.data],
  );
  const openAlerts = useMemo(
    () => (alerts.data ?? []).filter((a) => a.status !== 'RESOLVED').slice(0, 3),
    [alerts.data],
  );

  const m = metrics.data;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={spacing.sm}>
            <Image source={logo} style={styles.logo} contentFit="contain" />
            <View>
              <AppText variant="subheading" color="#fff">
                AgriGuard AI
              </AppText>
              <AppText variant="caption" color="#D7E8DC" testID="greeting">
                Xin chào, {user?.fullName ?? ''}
              </AppText>
            </View>
          </Row>
          <AppIconButton
            icon={Bell}
            label="Thông báo"
            color="#fff"
            badge={unread.data?.unread}
            onPress={() => router.push('/notifications')}
            testID="open-notifications"
          />
        </Row>
        <View style={{ marginTop: spacing.md }}>
          <AppSelect
            value={farmId}
            onChange={setFarmId}
            allowClear
            placeholder="Tất cả vùng trồng"
            label={undefined}
            options={(farms.data ?? []).map((f) => ({
              value: f.farm.id,
              label: f.farm.name,
              description: f.farm.address,
            }))}
            testID="farm-selector"
          />
        </View>
      </View>

      <AppScreen edges={[]} refreshing={refreshing} onRefresh={refresh} testID="dashboard-scroll">
        {metrics.error && !m ? (
          <ErrorState error={metrics.error} onRetry={() => void metrics.refetch()} />
        ) : null}
        {metrics.error && m ? <StaleNotice error={metrics.error} /> : null}

        <Pressable
          onPress={() => router.push('/detect')}
          style={({ pressed }) => [styles.cta, pressed && { opacity: 0.9 }]}
          accessibilityRole="button"
          testID="quick-detect"
        >
          <View style={styles.ctaIcon}>
            <ScanSearch size={28} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="subheading" color="#fff">
              Nhận diện rầy bằng AI
            </AppText>
            <AppText variant="caption" color="#D7E8DC">
              Chụp ảnh / chọn ảnh tấm bẫy dính → YOLO đếm rầy → xác minh
            </AppText>
          </View>
          <ChevronRight size={22} color="#fff" />
        </Pressable>

        <View style={styles.grid}>
          <Stat icon={Leaf} label="Vùng trồng" value={m?.farmCount} loading={metrics.isPending} />
          <Stat
            icon={RadioTower}
            label="Trạm giám sát"
            value={m?.stationCount}
            loading={metrics.isPending}
          />
          <Stat
            icon={ShieldCheck}
            label="Trạm có dữ liệu"
            value={m?.stationsWithData}
            loading={metrics.isPending}
            hint="phiên bẫy hiện tại"
          />
          <Stat
            icon={TriangleAlert}
            label="Cảnh báo đang mở"
            value={m?.openAlerts}
            loading={metrics.isPending}
            tone={m && m.openAlerts > 0 ? colors.danger : undefined}
            hint={m ? `${m.newAlerts} mới` : undefined}
          />
          <Stat
            icon={Bug}
            label="Rầy trên bẫy hiện tại"
            value={m && m.stationsWithData > 0 ? m.latestTotalCount : null}
            loading={metrics.isPending}
            hint={m && m.stationsWithData > 0 ? 'tổng ảnh mới nhất mỗi trạm' : 'chưa có quan sát'}
            testID="stat-latest-total"
          />
          <Stat
            icon={RadioTower}
            label="Trạm cần chú ý"
            value={m?.stationsWithAlert}
            loading={metrics.isPending}
            hint="đang có cảnh báo"
          />
        </View>
        {m ? (
          <AppText variant="caption" style={{ fontSize: 11, marginTop: -spacing.sm }}>
            Cập nhật lúc {formatDateTime(m.generatedAt)}
          </AppText>
        ) : null}

        <AppCard>
          <SectionHeader
            title="Diễn biến rầy 14 ngày"
            action="Giám sát"
            onAction={() => router.push('/monitoring')}
          />
          {trend.isPending ? (
            <Skeleton height={200} />
          ) : trend.error ? (
            <ErrorState error={trend.error} onRetry={() => void trend.refetch()} compact />
          ) : trend.data &&
            trend.data.series.length > 0 &&
            trend.data.series.some((s) => maxObserved(trendValues(trend.data!, s.id)) != null) ? (
            <>
              <LineChart
                testID="dashboard-chart"
                labels={trend.data.points.map((p) => p.label)}
                series={trend.data.series.map((s, i) => ({
                  id: s.id,
                  name: `${s.code} · ${s.name}`,
                  color: SERIES_COLORS[i % SERIES_COLORS.length]!,
                  values: trendValues(trend.data!, s.id),
                }))}
                thresholds={trend.data.thresholds.map((t) => ({
                  value: t.minCount,
                  label: t.label,
                  color: RISK_META[t.level].color,
                }))}
              />
              <AppText variant="caption" style={{ fontSize: 11, marginTop: spacing.sm }}>
                {trend.data.note}
                {trend.data.thresholdsDemoDefault
                  ? ' Ngưỡng: giá trị demo, chưa được chuyên gia xác nhận.'
                  : ''}
              </AppText>
            </>
          ) : (
            <EmptyState
              title="Chưa có quan sát trong 14 ngày"
              description="Các ngày không có ảnh đã xác minh được để trống, không tính là 0."
            />
          )}
        </AppCard>

        <View>
          <SectionHeader
            title="Trạm cần chú ý"
            action="Tất cả trạm"
            onAction={() => router.push('/stations')}
          />
          {stations.isPending ? (
            <Skeleton height={120} />
          ) : attention.length ? (
            <View style={{ gap: spacing.md }}>
              {attention.map((s) => (
                <StationCard key={s.station.id} s={s} onExpired={() => void stations.refetch()} />
              ))}
            </View>
          ) : (
            <AppCard>
              <AppText variant="caption">
                Không có trạm nào vượt ngưỡng theo dõi trong phiên bẫy hiện tại.
              </AppText>
            </AppCard>
          )}
        </View>

        <View>
          <SectionHeader
            title="Cảnh báo gần đây"
            action="Xem tất cả"
            onAction={() => router.push('/alerts')}
          />
          {alerts.isPending ? (
            <Skeleton height={100} />
          ) : openAlerts.length ? (
            <View style={{ gap: spacing.md }}>
              {openAlerts.map((a) => (
                <AlertCard key={a.id} a={a} />
              ))}
            </View>
          ) : (
            <AppCard>
              <AppText variant="caption">Không có cảnh báo đang mở.</AppText>
            </AppCard>
          )}
        </View>

        <AppCard>
          <SectionHeader title="Hoạt động gần đây" />
          {activities.isPending ? (
            <Skeleton height={80} />
          ) : activities.data?.length ? (
            activities.data.map((a) => <ActivityItem key={a.id} a={a} />)
          ) : (
            <AppText variant="caption">Chưa có hoạt động.</AppText>
          )}
        </AppCard>
      </AppScreen>
    </View>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  hint,
  loading,
  tone,
  testID,
}: {
  icon: LucideIcon;
  label: string;
  value: number | null | undefined;
  hint?: string;
  loading?: boolean;
  tone?: string;
  testID?: string;
}) {
  return (
    <View style={styles.stat} testID={testID}>
      <Row gap={6}>
        <Icon size={16} color={tone ?? colors.primary} />
        <AppText variant="caption" numberOfLines={1} style={{ flex: 1 }}>
          {label}
        </AppText>
      </Row>
      {loading ? (
        <Skeleton height={26} width="50%" style={{ marginTop: 6 }} />
      ) : (
        <AppText variant="title" color={tone ?? colors.text} style={{ marginTop: 2 }}>
          {value == null ? '—' : formatNumber(value)}
        </AppText>
      )}
      {hint ? (
        <AppText variant="caption" style={{ fontSize: 11 }} numberOfLines={1}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  logo: { width: 38, height: 38, borderRadius: 10 },
  cta: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadow.raised,
  },
  ctaIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  stat: {
    width: '47.8%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.card,
  },
});
