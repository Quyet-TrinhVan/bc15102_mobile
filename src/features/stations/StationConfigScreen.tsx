/**
 * Cấu hình MONG MUỐN của trạm (GET/PUT /stations/{id}/configuration). Backend chỉ lưu cấu hình mong
 * muốn; chưa có đồng bộ với thiết bị ESP32 thật — ứng dụng không giả lập "thiết bị đã nhận cấu hình".
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Save } from 'lucide-react-native';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Switch, View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { ErrorState, InlineError, LoadingState } from '@/components/feedback/states';
import { AppSelect, AppTextInput } from '@/components/ui/forms';
import {
  AppButton,
  AppCard,
  AppText,
  Badge,
  InfoRow,
  Row,
  SectionHeader,
} from '@/components/ui/primitives';
import { CAPTURE_FREQUENCY_META, SYNC_STATUS_META } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { useInvalidate, useStation, useStationConfig } from '@/hooks/queries';
import { stationApi } from '@/services/api/endpoints';
import { parseCaptureTimes, stationConfigSchema, type StationConfigForm } from '@/schemas/station';
import type { CaptureFrequency } from '@/types/api';
import { colors, spacing } from '@/theme/tokens';
import { formatDateTime } from '@/utils/date';

export default function StationConfigScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useAuth();
  const station = useStation(id);
  const config = useStationConfig(id);
  const invalidate = useInvalidate();
  const editable = can('station:write');
  const form = useForm<StationConfigForm>({ resolver: zodResolver(stationConfigSchema) });

  useEffect(() => {
    if (config.data) {
      form.reset({
        deviceCode: config.data.deviceCode,
        firmwareVersion: config.data.firmwareVersion ?? '',
        installPosition: config.data.installPosition,
        poleHeightM:
          config.data.poleHeightM == null ? '' : String(config.data.poleHeightM).replace('.', ','),
        captureTimes: config.data.captureTimes.join(', '),
        captureFrequency: config.data.captureFrequency,
        flashEnabled: config.data.flashEnabled,
        syncMethod: config.data.syncMethod,
      });
    }
  }, [config.data, form]);

  const save = useMutation({
    mutationFn: (v: StationConfigForm) =>
      stationApi.updateConfiguration(id!, {
        deviceCode: v.deviceCode,
        firmwareVersion: v.firmwareVersion || null,
        installPosition: v.installPosition,
        poleHeightM: v.poleHeightM === '' ? null : Number(v.poleHeightM.replace(',', '.')),
        captureTimes: parseCaptureTimes(v.captureTimes),
        captureFrequency: v.captureFrequency,
        flashEnabled: v.flashEnabled,
        syncMethod: v.syncMethod,
      }),
    onSuccess: () => invalidate('station-config', 'stations'),
  });

  if (config.isPending) return <LoadingState />;
  if (config.error || !config.data)
    return (
      <AppScreen>
        <ErrorState error={config.error} onRetry={() => void config.refetch()} />
      </AppScreen>
    );
  const s = station.data?.station;

  return (
    <>
      <Stack.Screen options={{ title: `Cấu hình ${s?.code ?? ''}` }} />
      <AppScreen
        keyboard
        refreshing={config.isRefetching}
        onRefresh={() => void config.refetch()}
        footer={
          editable ? (
            <AppButton
              title="Lưu cấu hình mong muốn"
              icon={Save}
              loading={save.isPending}
              onPress={() => void form.handleSubmit((v) => save.mutate(v))()}
              testID="config-save"
            />
          ) : undefined
        }
      >
        <AppCard style={{ gap: spacing.sm }}>
          <SectionHeader title="Trạng thái đồng bộ thiết bị" />
          <Row style={{ flexWrap: 'wrap' }}>
            <Badge label="Cấu hình mong muốn (lưu trên máy chủ)" tone="primary" />
            {s ? (
              <Badge
                label={`Thiết bị: ${SYNC_STATUS_META[s.syncStatus].label}`}
                tone={SYNC_STATUS_META[s.syncStatus].tone}
              />
            ) : null}
          </Row>
          <AppText variant="caption">
            Cấu hình thực tế trên thiết bị và trạng thái đã nhận cấu hình chưa có (máy chủ chưa hỗ
            trợ đồng bộ với trạm ESP32). Ứng dụng không hiển thị “thiết bị đã nhận cấu hình” khi
            chưa có dữ liệu thật.
          </AppText>
          <InfoRow label="Cập nhật cấu hình" value={formatDateTime(config.data.updatedAt)} />
          <InfoRow label="Đồng bộ gần nhất" value={formatDateTime(s?.lastSyncAt)} />
        </AppCard>
        <AppCard>
          <SectionHeader title={editable ? 'Chỉnh sửa cấu hình' : 'Cấu hình (chỉ xem)'} />
          <Controller
            control={form.control}
            name="deviceCode"
            render={({ field, fieldState }) => (
              <AppTextInput
                label="Mã thiết bị"
                value={field.value}
                onChangeText={field.onChange}
                editable={editable}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={form.control}
            name="firmwareVersion"
            render={({ field, fieldState }) => (
              <AppTextInput
                label="Phiên bản firmware"
                value={field.value}
                onChangeText={field.onChange}
                editable={editable}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={form.control}
            name="installPosition"
            render={({ field, fieldState }) => (
              <AppTextInput
                label="Vị trí lắp đặt"
                value={field.value}
                onChangeText={field.onChange}
                editable={editable}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={form.control}
            name="poleHeightM"
            render={({ field, fieldState }) => (
              <AppTextInput
                label="Chiều cao cột (m)"
                value={field.value}
                onChangeText={field.onChange}
                keyboardType="decimal-pad"
                editable={editable}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={form.control}
            name="captureTimes"
            render={({ field, fieldState }) => (
              <AppTextInput
                label="Giờ chụp (HH:mm)"
                value={field.value}
                onChangeText={field.onChange}
                editable={editable}
                placeholder="06:00, 17:30"
                error={fieldState.error?.message}
                testID="config-times"
              />
            )}
          />
          <Controller
            control={form.control}
            name="captureFrequency"
            render={({ field }) => (
              <AppSelect<CaptureFrequency>
                label="Tần suất chụp"
                value={field.value}
                onChange={(v) => v && field.onChange(v)}
                disabled={!editable}
                options={(Object.keys(CAPTURE_FREQUENCY_META) as CaptureFrequency[]).map((k) => ({
                  value: k,
                  label: CAPTURE_FREQUENCY_META[k],
                }))}
              />
            )}
          />
          <Controller
            control={form.control}
            name="flashEnabled"
            render={({ field }) => (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  minHeight: 44,
                  marginBottom: spacing.md,
                }}
              >
                <AppText variant="body" style={{ flex: 1 }}>
                  Bật đèn flash khi chụp
                </AppText>
                <Switch
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!editable}
                  trackColor={{ true: colors.secondary, false: colors.border }}
                />
              </View>
            )}
          />
          <Controller
            control={form.control}
            name="syncMethod"
            render={({ field, fieldState }) => (
              <AppTextInput
                label="Phương thức đồng bộ"
                value={field.value}
                onChangeText={field.onChange}
                editable={editable}
                error={fieldState.error?.message}
              />
            )}
          />
          {save.isSuccess ? (
            <AppText variant="caption" color={colors.success}>
              Đã lưu cấu hình mong muốn lên máy chủ.
            </AppText>
          ) : null}
          <InlineError error={save.error} />
        </AppCard>
      </AppScreen>
    </>
  );
}
