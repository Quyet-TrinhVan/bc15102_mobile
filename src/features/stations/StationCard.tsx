import { router } from 'expo-router';
import { Camera, ChevronRight, Clock } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { DeviceStatusBadge, SeverityBadge } from '@/components/ui/badges';
import { SignedImage } from '@/components/ui/SignedImage';
import { AppCard, AppText, Row } from '@/components/ui/primitives';
import type { StationSnapshot } from '@/types/api';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatRelative } from '@/utils/date';
import { stationCurrentCount } from '@/utils/domain';
import { NO_DATA } from '@/utils/format';

export function StationCard({ s, onExpired }: { s: StationSnapshot; onExpired?: () => void }) {
  const count = stationCurrentCount(s);
  return (
    <AppCard
      onPress={() => router.push(`/stations/${s.station.id}`)}
      accessibilityLabel={`Trạm ${s.station.code} ${s.station.name}`}
      testID={`station-card-${s.station.code}`}
      style={{ padding: spacing.md }}
    >
      <View style={styles.row}>
        <SignedImage
          uri={s.latestImage?.imageRef}
          style={styles.thumb}
          onExpired={onExpired}
          accessibilityLabel="Ảnh gần nhất của trạm"
        />
        <View style={{ flex: 1, gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <AppText variant="label" color={colors.primary}>
              {s.station.code}
            </AppText>
            <DeviceStatusBadge status={s.station.deviceStatus} />
          </Row>
          <AppText variant="subheading" numberOfLines={1}>
            {s.station.name}
          </AppText>
          <AppText variant="caption" numberOfLines={1}>
            {[s.farm?.name, s.plot?.name].filter(Boolean).join(' · ') || '—'}
          </AppText>
          <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
            {count == null ? (
              <AppText variant="caption" testID="station-no-data">
                {NO_DATA}
              </AppText>
            ) : (
              <Row gap={6}>
                <AppText variant="subheading">{count}</AppText>
                <AppText variant="caption">con/bẫy</AppText>
                <SeverityBadge level={s.riskLevel} short />
              </Row>
            )}
            <ChevronRight size={18} color={colors.textMuted} />
          </Row>
        </View>
      </View>
      <Row style={{ marginTop: spacing.sm }} gap={spacing.md}>
        <Row gap={4}>
          <Camera size={13} color={colors.textMuted} />
          <AppText variant="caption" style={{ fontSize: 12 }}>
            Ảnh: {s.station.lastCaptureAt ? formatRelative(s.station.lastCaptureAt) : 'chưa có'}
          </AppText>
        </Row>
        <Row gap={4}>
          <Clock size={13} color={colors.textMuted} />
          <AppText variant="caption" style={{ fontSize: 12 }} numberOfLines={1}>
            Phiên: {s.currentSession ? s.currentSession.code : 'không có phiên hoạt động'}
          </AppText>
        </Row>
      </Row>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  thumb: { width: 76, height: 96, borderRadius: radius.md },
});
