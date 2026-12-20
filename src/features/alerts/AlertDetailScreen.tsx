/**
 * Chi tiết + xử lý cảnh báo theo quyền backend:
 *  alert:manage → tiếp nhận, đổi trạng thái, ghi chú, đính kèm ảnh; alert:assign → giao người phụ trách.
 * Quy tắc chuyển trạng thái do backend quyết định (gợi ý giao diện cùng quy tắc); RESOLVED bắt buộc ghi chú.
 * Ứng dụng không đưa ra chỉ dẫn dùng thuốc BVTV.
 */
import { useMutation } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  CheckCheck,
  ImagePlus,
  MessageSquarePlus,
  Paperclip,
  UserRoundCheck,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { ErrorState, InlineError, LoadingState } from '@/components/feedback/states';
import { AlertStatusBadge, SeverityBadge } from '@/components/ui/badges';
import { AppSelect, AppTextInput, BottomSheet } from '@/components/ui/forms';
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
import { ALERT_STATUS_META, RISK_META } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { pickFromLibrary } from '@/features/detections/imageInput';
import { useAlert, useInvalidate, useUsers } from '@/hooks/queries';
import { alertApi } from '@/services/api/endpoints';
import type { AlertStatus } from '@/types/api';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatDateTime } from '@/utils/date';
import { allowedAlertTargets, requiresNote } from '@/utils/domain';

export default function AlertDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useAuth();
  const q = useAlert(id);
  const users = useUsers(can('alert:assign'));
  const invalidate = useInvalidate();
  const [statusOpen, setStatusOpen] = useState(false);
  const [target, setTarget] = useState<AlertStatus | null>(null);
  const [statusNote, setStatusNote] = useState('');
  const [note, setNote] = useState('');
  const [attachMsg, setAttachMsg] = useState<string | null>(null);

  const after = async () => {
    await invalidate('alerts', 'dashboard', 'notifications', 'activities', 'stations', 'farms');
  };
  const ack = useMutation({ mutationFn: () => alertApi.acknowledge(id!), onSuccess: after });
  const assign = useMutation({
    mutationFn: (userId: string) => alertApi.assign(id!, userId),
    onSuccess: after,
  });
  const changeStatus = useMutation({
    mutationFn: () => alertApi.updateStatus(id!, target!, statusNote),
    onSuccess: async () => {
      setStatusOpen(false);
      setStatusNote('');
      setTarget(null);
      await after();
    },
  });
  const addNote = useMutation({
    mutationFn: () => alertApi.addNote(id!, note.trim()),
    onSuccess: async () => {
      setNote('');
      await after();
    },
  });
  const attach = useMutation({
    mutationFn: async () => {
      setAttachMsg(null);
      const r = await pickFromLibrary();
      if (r.status !== 'selected') {
        if (r.status === 'invalid' || r.status === 'unavailable') setAttachMsg(r.message);
        return null;
      }
      return alertApi.addAttachment(id!, {
        uri: r.image.uri,
        name: r.image.fileName,
        mimeType: r.image.mimeType,
      });
    },
    onSuccess: async (res) => {
      if (res) await after();
    },
  });

  const targets = useMemo(() => (q.data ? allowedAlertTargets(q.data.alert.status) : []), [q.data]);
  if (q.isPending) return <LoadingState />;
  if (q.error || !q.data)
    return (
      <AppScreen>
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </AppScreen>
    );

  const { alert, station, farm, plot, record, image, journals, recentRecords } = q.data;
  const manage = can('alert:manage');
  const busy =
    ack.isPending ||
    assign.isPending ||
    changeStatus.isPending ||
    addNote.isPending ||
    attach.isPending;
  const userName = (uid: string | null) =>
    users.data?.find((u) => u.id === uid)?.fullName ?? uid ?? '—';

  return (
    <>
      <Stack.Screen options={{ title: alert.code }} />
      <AppScreen
        refreshing={q.isRefetching}
        onRefresh={() => void q.refetch()}
        keyboard
        testID="alert-detail"
      >
        <AppCard
          style={{
            borderLeftWidth: 5,
            borderLeftColor: RISK_META[alert.level].color,
            gap: spacing.sm,
          }}
        >
          <Row style={{ justifyContent: 'space-between' }}>
            <SeverityBadge level={alert.level} />
            <AlertStatusBadge status={alert.status} />
          </Row>
          <AppText variant="heading">{alert.title}</AppText>
          <AppText variant="body">{alert.message}</AppText>
          <InfoRow label="Mã cảnh báo" value={alert.code} />
          <InfoRow label="Số rầy kích hoạt" value={`${alert.pestCount} con/bẫy`} />
          <InfoRow
            label="Ngưỡng"
            value={`${alert.thresholdLabel} (≥ ${alert.thresholdMinCount})`}
          />
          <InfoRow label="Trạm" value={station ? `${station.code} · ${station.name}` : '—'} />
          <InfoRow
            label="Vùng / lô"
            value={[farm?.name, plot?.name].filter(Boolean).join(' · ') || '—'}
          />
          <InfoRow label="Tạo lúc" value={formatDateTime(alert.createdAt)} />
          <InfoRow
            label="Người phụ trách"
            value={alert.assigneeId ? userName(alert.assigneeId) : 'Chưa giao'}
          />
          {alert.resolutionNote ? (
            <InfoRow label="Kết quả xử lý" value={alert.resolutionNote} />
          ) : null}
        </AppCard>

        {manage ? (
          <AppCard style={{ gap: spacing.sm }}>
            <SectionHeader title="Xử lý cảnh báo" />
            {alert.status === 'NEW' ? (
              <AppButton
                title="Tiếp nhận cảnh báo"
                icon={CheckCheck}
                loading={ack.isPending}
                disabled={busy}
                onPress={() => ack.mutate()}
                testID="alert-ack"
              />
            ) : null}
            {targets.length ? (
              <AppButton
                title="Đổi trạng thái"
                variant="secondary"
                disabled={busy}
                onPress={() => {
                  setTarget(targets[0] ?? null);
                  setStatusOpen(true);
                }}
                testID="alert-status-open"
              />
            ) : null}
            {can('alert:assign') ? (
              <AppSelect
                label="Giao người phụ trách"
                value={alert.assigneeId}
                onChange={(v) => v && assign.mutate(v)}
                disabled={busy || users.isPending}
                options={(users.data ?? []).map((u) => ({
                  value: u.id,
                  label: u.fullName,
                  description: u.title,
                }))}
                placeholder={users.isPending ? 'Đang tải…' : 'Chọn người phụ trách'}
                testID="alert-assign"
              />
            ) : null}
            <InlineError error={ack.error ?? assign.error} />
          </AppCard>
        ) : (
          <AppCard>
            <AppText variant="caption">Tài khoản của bạn chỉ có quyền xem cảnh báo.</AppText>
          </AppCard>
        )}

        {record || image ? (
          <AppCard style={{ gap: spacing.sm }}>
            <SectionHeader
              title="Quan sát kích hoạt"
              action={alert.detectionId ? 'Xem kết quả AI' : undefined}
              onAction={() => router.push(`/detections/${alert.detectionId}`)}
            />
            {image ? (
              <SignedImage
                uri={image.imageRef}
                style={styles.image}
                contentFit="contain"
                onExpired={() => void q.refetch()}
              />
            ) : null}
            {record ? (
              <>
                <InfoRow label="Thời điểm quan sát" value={formatDateTime(record.capturedAt)} />
                <InfoRow label="Số rầy trên bẫy (quan sát này)" value={`${record.trapCount} con`} />
                <InfoRow
                  label="Mức độ tại quan sát"
                  value={<SeverityBadge level={record.riskLevel} />}
                />
              </>
            ) : null}
            {recentRecords.length ? (
              <>
                <AppText variant="label" style={{ marginTop: spacing.sm }}>
                  Quan sát gần đây của trạm (mới nhất:{' '}
                  {recentRecords[recentRecords.length - 1]!.trapCount} con)
                </AppText>
                {recentRecords
                  .slice(-5)
                  .reverse()
                  .map((r) => (
                    <Row key={r.id} style={{ justifyContent: 'space-between' }}>
                      <AppText variant="caption">{formatDateTime(r.capturedAt)}</AppText>
                      <Row gap={6}>
                        <AppText variant="caption" color={colors.text}>
                          {r.trapCount} con
                        </AppText>
                        <SeverityBadge level={r.riskLevel} short />
                      </Row>
                    </Row>
                  ))}
              </>
            ) : null}
          </AppCard>
        ) : null}

        {manage ? (
          <AppCard>
            <SectionHeader title="Ghi chú & đính kèm" />
            <AppTextInput
              label="Thêm ghi chú"
              value={note}
              onChangeText={setNote}
              multiline
              maxLength={2000}
              placeholder="Ví dụ: đã kiểm tra thực địa lô A"
              testID="alert-note"
            />
            <Row>
              <AppButton
                title="Lưu ghi chú"
                icon={MessageSquarePlus}
                style={{ flex: 1 }}
                disabled={!note.trim() || busy}
                loading={addNote.isPending}
                onPress={() => addNote.mutate()}
                testID="alert-note-submit"
              />
              <AppButton
                title="Đính kèm ảnh"
                icon={ImagePlus}
                variant="outline"
                style={{ flex: 1 }}
                disabled={busy}
                loading={attach.isPending}
                onPress={() => attach.mutate()}
                testID="alert-attach"
              />
            </Row>
            {attachMsg ? (
              <AppText variant="caption" color={colors.danger}>
                {attachMsg}
              </AppText>
            ) : null}
            <InlineError error={addNote.error ?? attach.error} style={{ marginTop: spacing.sm }} />
          </AppCard>
        ) : null}

        {alert.attachments.length ? (
          <AppCard>
            <SectionHeader title={`Ảnh đính kèm (${alert.attachments.length})`} />
            <View style={styles.attachGrid}>
              {alert.attachments.map((a) => (
                <View key={a.id} style={styles.attach}>
                  <SignedImage
                    uri={a.url}
                    style={styles.attachImg}
                    onExpired={() => void q.refetch()}
                  />
                  <Row gap={4} style={{ padding: 6 }}>
                    <Paperclip size={12} color={colors.textMuted} />
                    <AppText variant="caption" numberOfLines={1} style={{ flex: 1, fontSize: 11 }}>
                      {a.name}
                    </AppText>
                  </Row>
                </View>
              ))}
            </View>
          </AppCard>
        ) : null}

        <AppCard>
          <SectionHeader title="Lịch sử xử lý" />
          {alert.history.length === 0 ? (
            <AppText variant="caption">Chưa có sự kiện.</AppText>
          ) : null}
          {[...alert.history].reverse().map((h) => (
            <View key={h.id} style={styles.event} testID="alert-event">
              <View style={styles.eventDot} />
              <View style={{ flex: 1 }}>
                <AppText variant="body" style={{ fontWeight: '600' }}>
                  {h.message ||
                    (h.toStatus ? `Chuyển sang ${ALERT_STATUS_META[h.toStatus].label}` : h.action)}
                </AppText>
                <AppText variant="caption">
                  {formatDateTime(h.at)} · {userName(h.byUserId)}
                  {h.fromStatus && h.toStatus
                    ? ` · ${ALERT_STATUS_META[h.fromStatus].label} → ${ALERT_STATUS_META[h.toStatus].label}`
                    : ''}
                </AppText>
              </View>
            </View>
          ))}
        </AppCard>

        {journals.length ? (
          <AppCard>
            <SectionHeader title="Nhật ký liên kết" />
            {journals.map((j) => (
              <Pressable
                key={j.id}
                onPress={() => router.push(`/journals/${j.id}`)}
                style={{ paddingVertical: 8 }}
                accessibilityRole="button"
              >
                <AppText variant="body" style={{ fontWeight: '600' }}>
                  {j.code} · {j.title}
                </AppText>
                <AppText variant="caption">{formatDateTime(j.performedAt)}</AppText>
              </Pressable>
            ))}
          </AppCard>
        ) : null}
        {can('journal:write') && farm ? (
          <AppButton
            title="Ghi nhật ký cho cảnh báo này"
            icon={UserRoundCheck}
            variant="outline"
            onPress={() =>
              router.push({
                pathname: '/journals/form',
                params: { farmId: farm.id, stationId: alert.stationId, alertId: alert.id },
              })
            }
            testID="alert-journal"
          />
        ) : null}
        <Badge label="Nội dung cảnh báo không bao gồm chỉ dẫn dùng thuốc BVTV." tone="neutral" />
      </AppScreen>

      <BottomSheet
        visible={statusOpen}
        onClose={() => setStatusOpen(false)}
        title="Đổi trạng thái cảnh báo"
        footer={
          <AppButton
            title="Cập nhật trạng thái"
            loading={changeStatus.isPending}
            disabled={!target || (requiresNote(target) && !statusNote.trim())}
            onPress={() => changeStatus.mutate()}
            testID="alert-status-submit"
          />
        }
      >
        <AppSelect
          label="Trạng thái mới"
          value={target}
          onChange={setTarget}
          options={targets.map((t) => ({ value: t, label: ALERT_STATUS_META[t].label }))}
          testID="alert-status-target"
        />
        <AppTextInput
          label={
            target && requiresNote(target) ? 'Kết quả xử lý (bắt buộc)' : 'Ghi chú (không bắt buộc)'
          }
          required={!!target && requiresNote(target)}
          value={statusNote}
          onChangeText={setStatusNote}
          multiline
          maxLength={2000}
          testID="alert-status-note"
        />
        <InlineError error={changeStatus.error} />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  image: { height: 240, borderRadius: radius.md, backgroundColor: '#0F1E16' },
  attachGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  attach: {
    width: '48%',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  attachImg: { height: 110 },
  event: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.sm },
  eventDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.secondary,
    marginTop: 6,
  },
});
