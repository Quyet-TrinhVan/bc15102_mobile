import { useMutation } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ImagePlus, Pencil, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { ErrorState, InlineError, LoadingState } from '@/components/feedback/states';
import { SignedImage } from '@/components/ui/SignedImage';
import {
  AppButton,
  AppCard,
  AppText,
  Badge,
  InfoRow,
  Row,
  SectionHeader,
} from '@/components/ui/primitives';
import { JOURNAL_OUTCOME_META, JOURNAL_TYPE_META } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { pickFromLibrary } from '@/features/detections/imageInput';
import { useFarms, useInvalidate, useJournal, useStations } from '@/hooks/queries';
import { journalApi } from '@/services/api/endpoints';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatDateTime } from '@/utils/date';

export default function JournalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useAuth();
  const q = useJournal(id);
  const farms = useFarms();
  const stations = useStations();
  const invalidate = useInvalidate();
  const [attachMsg, setAttachMsg] = useState<string | null>(null);
  const after = () =>
    invalidate('journals', 'activities', 'alerts', 'trap-sessions', 'stations', 'monitoring');

  const remove = useMutation({
    mutationFn: () => journalApi.remove(id!),
    onSuccess: async () => {
      await after();
      router.back();
    },
  });
  const addAttachment = useMutation({
    mutationFn: async () => {
      setAttachMsg(null);
      const r = await pickFromLibrary();
      if (r.status !== 'selected') {
        if (r.status === 'invalid' || r.status === 'unavailable') setAttachMsg(r.message);
        return null;
      }
      return journalApi.addAttachment(id!, {
        uri: r.image.uri,
        name: r.image.fileName,
        mimeType: r.image.mimeType,
      });
    },
    onSuccess: (res) => (res ? after() : undefined),
  });
  const removeAttachment = useMutation({
    mutationFn: (aid: string) => journalApi.removeAttachment(id!, aid),
    onSuccess: after,
  });

  if (q.isPending) return <LoadingState />;
  if (q.error || !q.data)
    return (
      <AppScreen>
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </AppScreen>
    );
  const j = q.data;
  const farm = farms.data?.find((f) => f.farm.id === j.farmId)?.farm;
  const station = stations.data?.find((s) => s.station.id === j.stationId)?.station;
  const canWrite = can('journal:write');

  return (
    <>
      <Stack.Screen options={{ title: j.code }} />
      <AppScreen
        refreshing={q.isRefetching}
        onRefresh={() => void q.refetch()}
        testID="journal-detail"
      >
        <AppCard style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge label={JOURNAL_TYPE_META[j.type].label} tone={JOURNAL_TYPE_META[j.type].tone} />
            <Badge
              label={JOURNAL_OUTCOME_META[j.outcome].label}
              tone={JOURNAL_OUTCOME_META[j.outcome].tone}
            />
          </Row>
          <AppText variant="heading" style={{ marginTop: 4 }}>
            {j.title}
          </AppText>
          <InfoRow label="Thời điểm thực hiện" value={formatDateTime(j.performedAt)} />
          <InfoRow label="Người thực hiện" value={j.performedBy} />
          <InfoRow label="Vùng trồng" value={farm?.name ?? `#${j.farmId}`} />
          <InfoRow
            label="Trạm"
            value={
              station ? `${station.code} · ${station.name}` : j.stationId ? `#${j.stationId}` : '—'
            }
          />
          {j.trapSessionId ? <InfoRow label="Phiên bẫy mới" value={`#${j.trapSessionId}`} /> : null}
          {j.alertId ? (
            <Pressable
              onPress={() => router.push(`/alerts/${j.alertId}`)}
              accessibilityRole="button"
            >
              <InfoRow
                label="Cảnh báo liên kết"
                value={
                  <AppText variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>
                    Xem cảnh báo #{j.alertId}
                  </AppText>
                }
              />
            </Pressable>
          ) : null}
          <InfoRow label="Tạo lúc" value={formatDateTime(j.createdAt)} />
        </AppCard>
        {j.content ? (
          <AppCard>
            <SectionHeader title="Nội dung" />
            <AppText variant="body">{j.content}</AppText>
          </AppCard>
        ) : null}
        {j.resultNote ? (
          <AppCard>
            <SectionHeader title="Kết quả" />
            <AppText variant="body">{j.resultNote}</AppText>
          </AppCard>
        ) : null}
        <AppCard>
          <SectionHeader title={`Ảnh đính kèm (${j.attachments.length})`} />
          <View style={styles.grid}>
            {j.attachments.map((a) => (
              <View key={a.id} style={styles.attach}>
                <SignedImage
                  uri={a.url}
                  style={{ height: 120 }}
                  onExpired={() => void q.refetch()}
                />
                <Row style={{ padding: 6 }}>
                  <AppText variant="caption" numberOfLines={1} style={{ flex: 1, fontSize: 11 }}>
                    {a.name}
                  </AppText>
                  {canWrite ? (
                    <Pressable
                      onPress={() => removeAttachment.mutate(a.id)}
                      hitSlop={8}
                      accessibilityLabel="Xóa ảnh"
                      accessibilityRole="button"
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  ) : null}
                </Row>
              </View>
            ))}
          </View>
          {canWrite ? (
            <AppButton
              title="Thêm ảnh"
              icon={ImagePlus}
              variant="outline"
              loading={addAttachment.isPending}
              onPress={() => addAttachment.mutate()}
              style={{ marginTop: spacing.sm }}
              testID="journal-attach"
            />
          ) : null}
          {attachMsg ? (
            <AppText variant="caption" color={colors.danger}>
              {attachMsg}
            </AppText>
          ) : null}
          <InlineError
            error={addAttachment.error ?? removeAttachment.error}
            style={{ marginTop: spacing.sm }}
          />
        </AppCard>
        {canWrite ? (
          <AppButton
            title="Chỉnh sửa"
            icon={Pencil}
            variant="secondary"
            onPress={() => router.push({ pathname: '/journals/form', params: { id: j.id } })}
            testID="journal-edit"
          />
        ) : null}
        {can('journal:delete') ? (
          <AppButton
            title="Xóa nhật ký"
            icon={Trash2}
            variant="ghost"
            loading={remove.isPending}
            onPress={() =>
              Alert.alert(
                'Xóa nhật ký?',
                j.type === 'TRAP_REPLACEMENT'
                  ? 'Chỉ xóa được khi phiên bẫy mới chưa có ảnh; phiên trước sẽ hoạt động lại (do máy chủ kiểm tra).'
                  : 'Thao tác không thể hoàn tác.',
                [
                  { text: 'Hủy', style: 'cancel' },
                  { text: 'Xóa', style: 'destructive', onPress: () => remove.mutate() },
                ],
              )
            }
            testID="journal-delete"
          />
        ) : null}
        <InlineError error={remove.error} />
      </AppScreen>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  attach: {
    width: '48%',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
});
