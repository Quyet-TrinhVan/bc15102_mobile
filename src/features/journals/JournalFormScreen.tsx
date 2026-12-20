/**
 * Tạo / sửa nhật ký canh tác (POST/PUT /journals) + ảnh đính kèm (multipart, sau khi nhật ký đã lưu).
 *
 * - TRAP_REPLACEMENT: backend đóng phiên ACTIVE và mở phiên mới trong cùng giao dịch; sau khi lưu không
 *   thể đổi loại/vùng/trạm/thời điểm (form khóa các trường này và gửi lại giá trị đã lưu).
 * - Ảnh tải lỗi KHÔNG tạo lại nhật ký: id nhật ký đã tạo được giữ, chỉ thử tải lại ảnh còn thiếu.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ImagePlus, Save, X } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { NoPermission } from '@/components/feedback/PermissionGuard';
import { ErrorState, InlineError, LoadingState } from '@/components/feedback/states';
import { AppDateTimeField, AppSelect, AppTextInput, FilterChips } from '@/components/ui/forms';
import { SignedImage } from '@/components/ui/SignedImage';
import { AppButton, AppCard, AppText, Badge, Row } from '@/components/ui/primitives';
import { JOURNAL_OUTCOME_META, JOURNAL_TYPE_META, JOURNAL_TYPES } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { pickFromLibrary, type LocalImage } from '@/features/detections/imageInput';
import { useFarms, useInvalidate, useJournal, usePlots, useStations } from '@/hooks/queries';
import { journalApi } from '@/services/api/endpoints';
import { ApiError } from '@/services/api/errors';
import { journalSchema, type JournalForm } from '@/schemas/journal';
import type { Journal, JournalOutcome, JournalType } from '@/types/api';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatDateTime, normalizeObservation } from '@/utils/date';
import { journalPerformedAt, trapReplacementTimeError } from '@/utils/journal';

export default function JournalFormScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    farmId?: string;
    stationId?: string;
    alertId?: string;
    type?: string;
  }>();
  const { can, user } = useAuth();
  const editing = useJournal(params.id);
  if (!can('journal:write')) return <NoPermission action="ghi nhật ký canh tác" />;
  if (params.id && editing.isPending) return <LoadingState />;
  if (params.id && (editing.error || !editing.data))
    return (
      <AppScreen>
        <ErrorState error={editing.error} onRetry={() => void editing.refetch()} />
      </AppScreen>
    );
  return (
    <JournalFormBody
      existing={editing.data ?? null}
      defaults={params}
      performedBy={user?.fullName ?? ''}
    />
  );
}

function JournalFormBody({
  existing,
  defaults,
  performedBy,
}: {
  existing: Journal | null;
  defaults: { farmId?: string; stationId?: string; alertId?: string; type?: string };
  performedBy: string;
}) {
  const invalidate = useInvalidate();
  const farms = useFarms();
  const [createdId, setCreatedId] = useState<string | null>(existing?.id ?? null);
  const [savedCode, setSavedCode] = useState<string | null>(existing?.code ?? null);
  const [pending, setPending] = useState<LocalImage[]>([]);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [pickMsg, setPickMsg] = useState<string | null>(null);
  const [useSubmitTime, setUseSubmitTime] = useState(!existing);
  const [chosenAt, setChosenAt] = useState<Date>(() =>
    existing ? new Date(existing.performedAt) : normalizeObservation(new Date()),
  );
  const inFlight = useRef(false);

  const lockedTrap = existing?.type === 'TRAP_REPLACEMENT';
  const form = useForm<JournalForm>({
    resolver: zodResolver(journalSchema),
    defaultValues: {
      title: existing?.title ?? '',
      type: existing?.type ?? (defaults.type as JournalType | undefined) ?? 'FIELD_INSPECTION',
      farmId: existing?.farmId ?? defaults.farmId ?? '',
      plotId: existing?.plotId ?? null,
      stationId: existing?.stationId ?? defaults.stationId ?? null,
      performedBy: existing?.performedBy ?? performedBy,
      content: existing?.content ?? '',
      alertId: existing?.alertId ?? defaults.alertId ?? null,
      outcome: existing?.outcome ?? 'COMPLETED',
      resultNote: existing?.resultNote ?? '',
    },
  });
  const farmId = useWatch({ control: form.control, name: 'farmId' });
  const type = useWatch({ control: form.control, name: 'type' });
  const stationId = useWatch({ control: form.control, name: 'stationId' });
  const alertId = useWatch({ control: form.control, name: 'alertId' });
  const plots = usePlots(farmId || undefined);
  const stations = useStations({ farmId: farmId || undefined });
  const station = useMemo(
    () => stations.data?.find((s) => s.station.id === stationId),
    [stations.data, stationId],
  );

  useEffect(() => {
    if (!farmId && !existing && farms.data?.length === 1)
      form.setValue('farmId', farms.data[0]!.farm.id);
  }, [farms.data, farmId, existing, form]);

  const isTrap = type === 'TRAP_REPLACEMENT';
  const timeHint =
    isTrap && !existing && !useSubmitTime
      ? trapReplacementTimeError(
          chosenAt.toISOString(),
          station?.currentSession,
          station?.latestImage,
        )
      : undefined;

  const uploadPending = async (journalId: string) => {
    const errors: string[] = [];
    const remaining: LocalImage[] = [];
    for (const img of pending) {
      try {
        await journalApi.addAttachment(journalId, {
          uri: img.uri,
          name: img.fileName,
          mimeType: img.mimeType,
        });
      } catch (e) {
        remaining.push(img);
        errors.push(`${img.fileName}: ${e instanceof ApiError ? e.message : 'tải lên thất bại'}`);
      }
    }
    setPending(remaining);
    setUploadErrors(errors);
    return errors.length === 0;
  };

  const save = useMutation({
    mutationFn: async (v: JournalForm) => {
      let journalId = createdId;
      if (!journalId || existing) {
        const body = {
          ...v,
          plotId: v.plotId || null,
          stationId: v.stationId || null,
          alertId: v.alertId || null,
          performedAt: journalPerformedAt({
            chosen: chosenAt,
            useSubmitTime: useSubmitTime && !existing,
            lockedPerformedAt: lockedTrap ? existing!.performedAt : undefined,
          }),
          attachments: [] as [],
        };
        const saved = existing
          ? await journalApi.update(existing.id, body)
          : await journalApi.create(body);
        setSavedCode(saved.code);
        journalId = saved.id;
        setCreatedId(saved.id);
      }
      const ok = await uploadPending(journalId);
      return { journalId, ok };
    },
    onSuccess: async ({ journalId, ok }) => {
      await invalidate(
        'journals',
        'activities',
        'alerts',
        'trap-sessions',
        'stations',
        'monitoring',
        'dashboard',
      );
      if (ok) router.replace(`/journals/${journalId}`);
    },
    onSettled: () => {
      inFlight.current = false;
    },
  });

  const submit = () =>
    form.handleSubmit((v) => {
      if (inFlight.current || save.isPending) return;
      inFlight.current = true;
      save.mutate(v);
    })();

  const fieldError = (name: string) =>
    save.error instanceof ApiError ? save.error.fieldMessage(name) : undefined;
  const afterCreateRetry = !!createdId && !existing;

  return (
    <>
      <Stack.Screen options={{ title: existing ? `Sửa ${existing.code}` : 'Ghi nhật ký' }} />
      <AppScreen
        keyboard
        footer={
          <AppButton
            title={afterCreateRetry ? 'Thử tải lại ảnh' : existing ? 'Lưu thay đổi' : 'Lưu nhật ký'}
            icon={Save}
            loading={save.isPending}
            onPress={() => void submit()}
            testID="journal-save"
          />
        }
      >
        {afterCreateRetry ? (
          <AppCard style={{ borderColor: colors.warning, borderWidth: 1 }}>
            <AppText variant="body" style={{ fontWeight: '600' }}>
              Nhật ký đã được lưu ({savedCode}).
            </AppText>
            <AppText variant="caption">
              Một số ảnh chưa tải lên được. Bấm “Thử tải lại ảnh” — nhật ký sẽ không bị tạo trùng.
            </AppText>
            {uploadErrors.map((e) => (
              <AppText key={e} variant="caption" color={colors.danger}>
                • {e}
              </AppText>
            ))}
            <AppButton
              title="Mở nhật ký đã lưu"
              variant="ghost"
              onPress={() => router.replace(`/journals/${createdId}`)}
            />
          </AppCard>
        ) : null}

        <AppCard>
          <Controller
            control={form.control}
            name="type"
            render={({ field }) => (
              <AppSelect<JournalType>
                label="Loại nhật ký"
                required
                value={field.value}
                disabled={lockedTrap || afterCreateRetry}
                onChange={(v) => v && field.onChange(v)}
                options={JOURNAL_TYPES.map((t) => ({
                  value: t,
                  label: JOURNAL_TYPE_META[t].label,
                }))}
                testID="journal-type"
              />
            )}
          />
          {isTrap ? (
            <View style={styles.trapNote}>
              <AppText variant="caption" color="#854D0E">
                Thay bẫy dính: máy chủ đóng phiên bẫy hiện tại và mở phiên mới tại thời điểm thực
                hiện. Phiên mới hiển thị “Chưa có dữ liệu” cho tới khi có ảnh đã xác minh.
                {lockedTrap
                  ? ' Nhật ký thay bẫy đã lưu không thể đổi loại, vùng, trạm hay thời điểm.'
                  : ''}
              </AppText>
            </View>
          ) : null}
          <Controller
            control={form.control}
            name="title"
            render={({ field, fieldState }) => (
              <AppTextInput
                label="Tiêu đề"
                required
                value={field.value}
                onChangeText={field.onChange}
                maxLength={300}
                error={fieldState.error?.message ?? fieldError('title')}
                placeholder="Ví dụ: Kiểm tra lộc non lô A"
                testID="journal-title"
              />
            )}
          />
          <Controller
            control={form.control}
            name="farmId"
            render={({ field, fieldState }) => (
              <AppSelect
                label="Vùng trồng"
                required
                value={field.value || null}
                disabled={lockedTrap || afterCreateRetry}
                onChange={(v) => {
                  field.onChange(v ?? '');
                  form.setValue('plotId', null);
                  form.setValue('stationId', null);
                }}
                options={(farms.data ?? []).map((f) => ({ value: f.farm.id, label: f.farm.name }))}
                error={fieldState.error?.message ?? fieldError('farmId')}
                testID="journal-farm"
              />
            )}
          />
          <Controller
            control={form.control}
            name="plotId"
            render={({ field }) => (
              <AppSelect
                label="Lô trồng"
                value={field.value}
                allowClear
                disabled={!farmId || lockedTrap || afterCreateRetry}
                onChange={field.onChange}
                options={(plots.data ?? []).map((p) => ({
                  value: p.id,
                  label: `${p.code} · ${p.name}`,
                }))}
                placeholder="Không chọn"
                error={fieldError('plotId')}
              />
            )}
          />
          <Controller
            control={form.control}
            name="stationId"
            render={({ field, fieldState }) => (
              <AppSelect
                label="Trạm giám sát"
                required={isTrap}
                value={field.value}
                allowClear={!isTrap}
                disabled={!farmId || lockedTrap || afterCreateRetry}
                onChange={field.onChange}
                options={(stations.data ?? []).map((s) => ({
                  value: s.station.id,
                  label: `${s.station.code} · ${s.station.name}`,
                }))}
                placeholder="Không chọn"
                error={fieldState.error?.message ?? fieldError('stationId')}
                testID="journal-station"
              />
            )}
          />
          {isTrap && station?.currentSession ? (
            <AppText variant="caption" style={{ marginTop: -6, marginBottom: spacing.md }}>
              Phiên hiện tại: {station.currentSession.code} (từ{' '}
              {formatDateTime(station.currentSession.startedAt)})
            </AppText>
          ) : null}
        </AppCard>

        <AppCard>
          <AppText variant="label" style={{ marginBottom: spacing.sm }}>
            Thời điểm thực hiện
          </AppText>
          {lockedTrap ? (
            <AppText variant="body">{formatDateTime(existing!.performedAt)} (đã khóa)</AppText>
          ) : (
            <>
              <FilterChips<'now' | 'pick'>
                value={useSubmitTime ? 'now' : 'pick'}
                onChange={(v) => setUseSubmitTime(v === 'now')}
                options={[
                  { value: 'now', label: 'Lúc bấm Lưu' },
                  { value: 'pick', label: 'Chọn thời điểm' },
                ]}
                testIDPrefix="journal-time"
              />
              {!useSubmitTime ? (
                <AppDateTimeField
                  label="Thời điểm (giờ Việt Nam)"
                  value={chosenAt}
                  onChange={setChosenAt}
                  maximumDate={new Date()}
                  error={timeHint ?? fieldError('performedAt')}
                  testID="journal-at"
                />
              ) : (
                <AppText variant="caption">
                  Ghi thời điểm chính xác khi bấm Lưu (không làm tròn).
                </AppText>
              )}
              {useSubmitTime && fieldError('performedAt') ? (
                <AppText variant="caption" color={colors.danger}>
                  {fieldError('performedAt')}
                </AppText>
              ) : null}
            </>
          )}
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
        </AppCard>

        <AppCard>
          <Controller
            control={form.control}
            name="content"
            render={({ field, fieldState }) => (
              <AppTextInput
                label="Nội dung"
                value={field.value}
                onChangeText={field.onChange}
                multiline
                error={fieldState.error?.message}
                testID="journal-content"
              />
            )}
          />
          <Controller
            control={form.control}
            name="outcome"
            render={({ field }) => (
              <AppSelect<JournalOutcome>
                label="Kết quả"
                value={field.value}
                onChange={(v) => v && field.onChange(v)}
                options={(Object.keys(JOURNAL_OUTCOME_META) as JournalOutcome[]).map((o) => ({
                  value: o,
                  label: JOURNAL_OUTCOME_META[o].label,
                }))}
              />
            )}
          />
          <Controller
            control={form.control}
            name="resultNote"
            render={({ field }) => (
              <AppTextInput
                label="Ghi chú kết quả"
                value={field.value}
                onChangeText={field.onChange}
                multiline
              />
            )}
          />
          {alertId ? <Badge label={`Liên kết cảnh báo #${alertId}`} tone="danger" /> : null}
        </AppCard>

        <AppCard>
          <AppText variant="label">
            Ảnh đính kèm {existing ? '(quản lý ảnh đã có ở màn hình chi tiết)' : ''}
          </AppText>
          <View style={styles.grid}>
            {pending.map((img) => (
              <View key={img.uri} style={styles.thumbWrap}>
                <SignedImage uri={img.uri} style={styles.thumb} />
                <Pressable
                  onPress={() => setPending((p) => p.filter((x) => x.uri !== img.uri))}
                  style={styles.remove}
                  accessibilityLabel="Bỏ ảnh"
                  accessibilityRole="button"
                >
                  <X size={14} color="#fff" />
                </Pressable>
              </View>
            ))}
          </View>
          <Row>
            <AppButton
              title="Thêm ảnh từ thư viện"
              icon={ImagePlus}
              variant="outline"
              style={{ flex: 1 }}
              onPress={() =>
                void pickFromLibrary().then((r) => {
                  setPickMsg(null);
                  if (r.status === 'selected') setPending((p) => [...p, r.image]);
                  else if (r.status === 'invalid' || r.status === 'unavailable')
                    setPickMsg(r.message);
                })
              }
              testID="journal-add-image"
            />
          </Row>
          {pickMsg ? (
            <AppText variant="caption" color={colors.danger}>
              {pickMsg}
            </AppText>
          ) : null}
          <AppText variant="caption" style={{ marginTop: 4 }}>
            Ảnh được tải lên (multipart) sau khi nhật ký được lưu.
          </AppText>
        </AppCard>
        <InlineError error={save.error} />
      </AppScreen>
    </>
  );
}

const styles = StyleSheet.create({
  trapNote: {
    backgroundColor: colors.watchSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.sm },
  thumbWrap: { width: 84, height: 84 },
  thumb: { width: 84, height: 84, borderRadius: radius.md },
  remove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
