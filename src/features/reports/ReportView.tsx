/** Hiển thị dữ liệu báo cáo do backend dựng (KPI, bảng, nhận xét, lưu ý) — không tự tính lại số liệu. */
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppCard, AppText, SectionHeader } from '@/components/ui/primitives';
import type { ReportData } from '@/types/api';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatDate, formatDateTime } from '@/utils/date';

export function ReportView({ data, maxRows = 50 }: { data: ReportData; maxRows?: number }) {
  const rows = data.table.rows.slice(0, maxRows);
  return (
    <View style={{ gap: spacing.lg }} testID="report-view">
      <AppCard style={{ gap: 4 }}>
        <AppText variant="heading">{data.title}</AppText>
        <AppText variant="caption">{data.subtitle}</AppText>
        <AppText variant="caption">
          Phạm vi: {data.scopeLabel} · {formatDate(data.params.from)} – {formatDate(data.params.to)}
        </AppText>
        <AppText variant="caption" style={{ fontSize: 11 }}>
          Dựng lúc {formatDateTime(data.generatedAt)}
        </AppText>
      </AppCard>
      {data.kpis.length ? (
        <View style={styles.kpis}>
          {data.kpis.map((k) => (
            <View key={k.label} style={styles.kpi}>
              <AppText variant="caption" numberOfLines={2}>
                {k.label}
              </AppText>
              <AppText variant="heading">{k.value}</AppText>
              {k.hint ? (
                <AppText variant="caption" style={{ fontSize: 11 }}>
                  {k.hint}
                </AppText>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
      <AppCard style={{ padding: spacing.md }}>
        <SectionHeader title={`Bảng dữ liệu (${data.table.rows.length} dòng)`} />
        {data.table.rows.length === 0 ? (
          <AppText variant="caption">Không có dữ liệu trong khoảng thời gian đã chọn.</AppText>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View>
              <View style={[styles.tr, styles.th]}>
                {data.table.columns.map((c) => (
                  <AppText
                    key={c.key}
                    variant="label"
                    style={[styles.td, c.align === 'right' && { textAlign: 'right' }]}
                    numberOfLines={2}
                  >
                    {c.label}
                  </AppText>
                ))}
              </View>
              {rows.map((r, i) => (
                <View
                  key={i}
                  style={[styles.tr, i % 2 === 1 && { backgroundColor: colors.surfaceMuted }]}
                >
                  {data.table.columns.map((c) => (
                    <AppText
                      key={c.key}
                      variant="caption"
                      color={colors.text}
                      style={[styles.td, c.align === 'right' && { textAlign: 'right' }]}
                      numberOfLines={3}
                    >
                      {r[c.key] == null || r[c.key] === '' ? '—' : String(r[c.key])}
                    </AppText>
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
        )}
        {data.table.rows.length > maxRows ? (
          <AppText variant="caption" style={{ marginTop: 6 }}>
            Hiển thị {maxRows} dòng đầu; tệp CSV chứa đầy đủ.
          </AppText>
        ) : null}
      </AppCard>
      {data.insights.length ? (
        <AppCard>
          <SectionHeader title="Nhận xét" />
          {data.insights.map((t) => (
            <AppText key={t} variant="body">
              • {t}
            </AppText>
          ))}
        </AppCard>
      ) : null}
      {data.disclaimer.length ? (
        <View style={styles.disclaimer}>
          {data.disclaimer.map((t) => (
            <AppText key={t} variant="caption">
              {t}
            </AppText>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  kpi: {
    width: '47.8%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: 2,
  },
  tr: { flexDirection: 'row' },
  th: { borderBottomWidth: 1, borderBottomColor: colors.border },
  td: { width: 120, paddingVertical: 8, paddingHorizontal: 6 },
  disclaimer: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
});
