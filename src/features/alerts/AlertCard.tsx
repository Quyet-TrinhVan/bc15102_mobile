import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { View } from 'react-native';

import { AlertStatusBadge, SeverityBadge } from '@/components/ui/badges';
import { AppCard, AppText, Row } from '@/components/ui/primitives';
import { RISK_META } from '@/constants/meta';
import type { AlertRow } from '@/types/api';
import { colors, spacing } from '@/theme/tokens';
import { formatDateTime } from '@/utils/date';

export function AlertCard({ a }: { a: AlertRow }) {
  return (
    <AppCard
      onPress={() => router.push(`/alerts/${a.id}`)}
      testID={`alert-card-${a.code}`}
      accessibilityLabel={`Cảnh báo ${a.code} ${RISK_META[a.level].label}`}
      style={{ padding: spacing.md, borderLeftWidth: 4, borderLeftColor: RISK_META[a.level].color }}
    >
      <Row style={{ justifyContent: 'space-between' }}>
        <SeverityBadge level={a.level} />
        <AlertStatusBadge status={a.status} />
      </Row>
      <AppText variant="subheading" style={{ marginTop: spacing.sm }} numberOfLines={2}>
        {a.title}
      </AppText>
      <AppText variant="caption" numberOfLines={1}>
        {a.code} · {a.stationCode} {a.stationName}
      </AppText>
      <Row style={{ justifyContent: 'space-between', marginTop: spacing.sm }}>
        <View>
          <AppText variant="caption">
            Số rầy kích hoạt:{' '}
            <AppText variant="caption" color={colors.text} style={{ fontWeight: '700' }}>
              {a.pestCount} con/bẫy
            </AppText>
          </AppText>
          <AppText variant="caption" style={{ fontSize: 12 }}>
            Tạo lúc {formatDateTime(a.createdAt)}
            {a.assigneeName ? ` · Phụ trách: ${a.assigneeName}` : ''}
          </AppText>
        </View>
        <ChevronRight size={18} color={colors.textMuted} />
      </Row>
    </AppCard>
  );
}
