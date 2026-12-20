import {
  Activity as ActivityIcon,
  Bug,
  NotebookPen,
  RefreshCw,
  ScanSearch,
  TriangleAlert,
  Wrench,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/primitives';
import { ACTIVITY_KIND_META } from '@/constants/meta';
import type { Activity, ActivityKind } from '@/types/api';
import { colors, spacing, toneColors } from '@/theme/tokens';
import { formatRelative } from '@/utils/date';

const ICON: Record<ActivityKind, LucideIcon> = {
  SYNC: RefreshCw,
  DETECTION: ScanSearch,
  ALERT: TriangleAlert,
  TRAP_REPLACEMENT: Bug,
  JOURNAL: NotebookPen,
  MAINTENANCE: Wrench,
  SYSTEM: ActivityIcon,
};

export function ActivityItem({ a }: { a: Activity }) {
  const meta = ACTIVITY_KIND_META[a.kind];
  const Icon = ICON[a.kind];
  const tone = toneColors[meta.tone];
  return (
    <View style={styles.row}>
      <View style={[styles.icon, { backgroundColor: tone.bg }]}>
        <Icon size={16} color={tone.fg} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="body" style={{ fontWeight: '600' }} numberOfLines={1}>
          {a.title}
        </AppText>
        {a.description ? (
          <AppText variant="caption" numberOfLines={2}>
            {a.description}
          </AppText>
        ) : null}
        <AppText variant="caption" style={{ fontSize: 11, color: colors.textMuted }}>
          {meta.label} · {a.actorName} · {formatRelative(a.createdAt)}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.sm },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
