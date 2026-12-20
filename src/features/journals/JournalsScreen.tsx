import { router } from 'expo-router';
import { NotebookPen, Paperclip, Plus } from 'lucide-react-native';
import { useDeferredValue, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { screenStyles } from '@/components/layout/AppScreen';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  OfflineBanner,
  StaleNotice,
} from '@/components/feedback/states';
import { FilterChips, SearchBar } from '@/components/ui/forms';
import { AppButton, AppCard, AppText, Badge, Row } from '@/components/ui/primitives';
import { JOURNAL_OUTCOME_META, JOURNAL_TYPE_META, JOURNAL_TYPES } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { useJournals } from '@/hooks/queries';
import type { Journal, JournalType } from '@/types/api';
import { colors, spacing } from '@/theme/tokens';
import { formatDateTime } from '@/utils/date';

type TypeFilter = 'ALL' | JournalType;

export default function JournalsScreen() {
  const { can } = useAuth();
  const [type, setType] = useState<TypeFilter>('ALL');
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim());
  const list = useJournals({ type: type === 'ALL' ? undefined : type, search: q || undefined });
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <OfflineBanner />
      <View style={styles.top}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm nhật ký"
          testID="journal-search"
        />
        <FilterChips<TypeFilter>
          value={type}
          onChange={setType}
          options={[
            { value: 'ALL', label: 'Tất cả' },
            ...JOURNAL_TYPES.map((t) => ({ value: t, label: JOURNAL_TYPE_META[t].label })),
          ]}
        />
        {can('journal:write') ? (
          <AppButton
            title="Ghi nhật ký mới"
            icon={Plus}
            onPress={() => router.push('/journals/form')}
            testID="journal-new"
          />
        ) : null}
      </View>
      {list.isPending ? (
        <LoadingState />
      ) : list.error && !list.data ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : (
        <FlatList
          data={list.data ?? []}
          keyExtractor={(j) => j.id}
          contentContainerStyle={screenStyles.listContent}
          renderItem={({ item }) => <JournalCard j={item} />}
          ListHeaderComponent={list.error ? <StaleNotice error={list.error} /> : undefined}
          ListEmptyComponent={<EmptyState icon={NotebookPen} title="Chưa có nhật ký" />}
          refreshControl={
            <RefreshControl
              refreshing={list.isRefetching}
              onRefresh={() => void list.refetch()}
              tintColor={colors.primary}
            />
          }
          testID="journal-list"
        />
      )}
    </View>
  );
}

function JournalCard({ j }: { j: Journal }) {
  return (
    <AppCard onPress={() => router.push(`/journals/${j.id}`)} testID={`journal-${j.code}`}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Badge label={JOURNAL_TYPE_META[j.type].label} tone={JOURNAL_TYPE_META[j.type].tone} />
        <AppText variant="caption">{j.code}</AppText>
      </Row>
      <AppText variant="subheading" style={{ marginTop: 6 }} numberOfLines={2}>
        {j.title}
      </AppText>
      <AppText variant="caption">
        {formatDateTime(j.performedAt)} · {j.performedBy}
      </AppText>
      <Row style={{ marginTop: 6 }}>
        <Badge
          label={JOURNAL_OUTCOME_META[j.outcome].label}
          tone={JOURNAL_OUTCOME_META[j.outcome].tone}
        />
        {j.attachments.length ? (
          <Row gap={4}>
            <Paperclip size={13} color={colors.textMuted} />
            <AppText variant="caption">{j.attachments.length}</AppText>
          </Row>
        ) : null}
        {j.alertId ? <Badge label="Liên kết cảnh báo" tone="danger" /> : null}
      </Row>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  top: {
    padding: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});
