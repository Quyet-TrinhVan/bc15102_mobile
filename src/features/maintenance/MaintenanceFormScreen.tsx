import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Save } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { AppScreen } from '@/components/layout/AppScreen';
import { NoPermission } from '@/components/feedback/PermissionGuard';
import { InlineError } from '@/components/feedback/states';
import { AppDateTimeField, AppSelect, AppTextInput } from '@/components/ui/forms';
import { AppButton, AppCard, AppText } from '@/components/ui/primitives';
import { MAINTENANCE_RESULT_META, MAINTENANCE_TYPE_META } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { useInvalidate, useStations } from '@/hooks/queries';
import { stationApi } from '@/services/api/endpoints';
import { maintenanceSchema, type MaintenanceForm } from '@/schemas/maintenance';
import type { MaintenanceResult, MaintenanceType } from '@/types/api';
import { normalizeObservation, observationError } from '@/utils/date';

export default function MaintenanceFormScreen() {
  const params = useLocalSearchParams<{ stationId?: string }>();
  const { can, user } = useAuth();
  const stations = useStations();
  const invalidate = useInvalidate();
  const [performedAt, setPerformedAt] = useState(() => normalizeObservation(new Date()));
  const inFlight = useRef(false);
  const form = useForm<MaintenanceForm>({
    resolver: zodResolver(maintenanceSchema),
    defaultValues: {
      stationId: params.stationId ?? '',
      type: 'INSPECTION',
      title: '',
      description: '',
      performedBy: user?.fullName ?? '',
      result: 'OK',
    },
  });
  const save = useMutation({
    mutationFn: (v: MaintenanceForm) =>
      stationApi.addMaintenance({ ...v, performedAt: performedAt.toISOString() }),
    onSuccess: async (m) => {
      await invalidate('maintenance', 'activities');
      router.replace(`/stations/${m.stationId}/maintenance`);
    },
    onSettled: () => (inFlight.current = false),
  });
  if (!can('maintenance:write')) return <NoPermission action="ghi nhận bảo trì thiết bị" />;
  const timeErr = observationError(performedAt);
  return (
    <AppScreen
      keyboard
      footer={
        <AppButton
          title="Lưu bản ghi bảo trì"
          icon={Save}
          loading={save.isPending}
          disabled={!!timeErr}
          onPress={() =>
            void form.handleSubmit((v) => {
              if (inFlight.current) return;
              inFlight.current = true;
              save.mutate(v);
            })()
          }
          testID="maintenance-save"
        />
      }
    >
      <AppCard>
        <Controller
          control={form.control}
          name="stationId"
          render={({ field, fieldState }) => (
            <AppSelect
              label="Trạm"
              required
              value={field.value || null}
              onChange={(v) => field.onChange(v ?? '')}
              options={(stations.data ?? []).map((s) => ({
                value: s.station.id,
                label: `${s.station.code} · ${s.station.name}`,
              }))}
              error={fieldState.error?.message}
              testID="maintenance-form-station"
            />
          )}
        />
        <Controller
          control={form.control}
          name="type"
          render={({ field }) => (
            <AppSelect<MaintenanceType>
              label="Loại bảo trì"
              value={field.value}
              onChange={(v) => v && field.onChange(v)}
              options={(Object.keys(MAINTENANCE_TYPE_META) as MaintenanceType[]).map((t) => ({
                value: t,
                label: MAINTENANCE_TYPE_META[t],
              }))}
            />
          )}
        />
        <Controller
          control={form.control}
          name="title"
          render={({ field, fieldState }) => (
            <AppTextInput
              label="Tiêu đề"
              required
              value={field.value}
              onChangeText={field.onChange}
              error={fieldState.error?.message}
              placeholder="Ví dụ: Vệ sinh ống kính camera"
              testID="maintenance-title"
            />
          )}
        />
        <Controller
          control={form.control}
          name="description"
          render={({ field }) => (
            <AppTextInput
              label="Mô tả"
              value={field.value}
              onChangeText={field.onChange}
              multiline
            />
          )}
        />
        <AppDateTimeField
          label="Thời điểm thực hiện (giờ Việt Nam)"
          value={performedAt}
          onChange={(d) => setPerformedAt(normalizeObservation(d))}
          maximumDate={new Date()}
          error={timeErr}
        />
        <Controller
          control={form.control}
          name="performedBy"
          render={({ field, fieldState }) => (
            <AppTextInput
              label="Người thực hiện"
              required
              value={field.value}
              onChangeText={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
        <Controller
          control={form.control}
          name="result"
          render={({ field }) => (
            <AppSelect<MaintenanceResult>
              label="Kết quả"
              value={field.value}
              onChange={(v) => v && field.onChange(v)}
              options={(Object.keys(MAINTENANCE_RESULT_META) as MaintenanceResult[]).map((r) => ({
                value: r,
                label: MAINTENANCE_RESULT_META[r].label,
              }))}
            />
          )}
        />
        <AppText variant="caption">
          Bản ghi bảo trì không thay đổi trạng thái thiết bị (không có dữ liệu thiết bị thật).
        </AppText>
      </AppCard>
      <InlineError error={save.error} />
    </AppScreen>
  );
}
