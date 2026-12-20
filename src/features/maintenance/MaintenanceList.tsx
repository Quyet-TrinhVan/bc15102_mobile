import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Plus, Trash2, Wrench } from 'lucide-react-native';
import { Alert, Pressable, View } from 'react-native';

import { EmptyState, ErrorState, InlineError, LoadingState } from '@/components/feedback/states';
import { AppButton, AppCard, AppText, Badge, Row } from '@/components/ui/primitives';
import { MAINTENANCE_RESULT_META, MAINTENANCE_TYPE_META } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { useInvalidate, useMaintenance } from '@/hooks/queries';
import { stationApi } from '@/services/api/endpoints';
import { colors, spacing } from '@/theme/tokens';
import { formatDateTime } from '@/utils/date';

/** Lịch sử bảo trì của một trạm. Bản ghi bảo trì không phải dữ liệu thiết bị (không suy ra trạng thái online). */
export function MaintenanceList({ stationId }: { stationId: string }) {
  const { can } = useAuth();
  const q = useMaintenance(stationId);
  const invalidate = useInvalidate();
  const remove = useMutation({
    mutationFn: (id: string) => stationApi.deleteMaintenance(id),
    onSuccess: () => invalidate('maintenance', 'activities'),
  });
  if (q.isPending) return <LoadingState />;
  if (q.error && !q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  return (
    <View style={{ gap: spacing.md }}>
      {can('maintenance:write') ? (
        <AppButton
          title="Ghi nhận bảo trì"
          icon={Plus}
          onPress={() => router.push({ pathname: '/maintenance/new', params: { stationId } })}
          testID="maintenance-new"
        />
      ) : (
        <AppText variant="caption">Tài khoản của bạn chỉ có quyền xem lịch sử bảo trì.</AppText>
      )}
      <InlineError error={remove.error} />
      {(q.data ?? []).length === 0 ? (
        <EmptyState icon={Wrench} title="Chưa có bản ghi bảo trì" />
      ) : null}
      {(q.data ?? []).map((m) => (
        <AppCard key={m.id} testID={`maintenance-${m.id}`}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge label={MAINTENANCE_TYPE_META[m.type]} tone="info" />
            <Badge
              label={MAINTENANCE_RESULT_META[m.result].label}
              tone={MAINTENANCE_RESULT_META[m.result].tone}
            />
          </Row>
          <AppText variant="subheading" style={{ marginTop: 6 }}>
            {m.title}
          </AppText>
          {m.description ? <AppText variant="body">{m.description}</AppText> : null}
          <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
            <AppText variant="caption">
              {formatDateTime(m.performedAt)} · {m.performedBy}
            </AppText>
            {can('maintenance:write') ? (
              <Pressable
                onPress={() =>
                  Alert.alert('Xóa bản ghi bảo trì?', m.title, [
                    { text: 'Hủy', style: 'cancel' },
                    { text: 'Xóa', style: 'destructive', onPress: () => remove.mutate(m.id) },
                  ])
                }
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Xóa bản ghi bảo trì"
              >
                <Trash2 size={18} color={colors.danger} />
              </Pressable>
            ) : null}
          </Row>
        </AppCard>
      ))}
    </View>
  );
}
