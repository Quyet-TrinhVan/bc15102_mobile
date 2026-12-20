/**
 * Kết quả nhận diện + xác minh thủ công (POST /detections/{id}/confirm, DELETE /detections/{id}).
 *
 * - PENDING là bản nháp: hiển thị "AI đếm" (chưa xác minh), không bao giờ như số đã xác minh.
 * - Khung MODEL: chỉ có thể đánh dấu loại bỏ/khôi phục; không sửa tọa độ/độ tin cậy/nhãn.
 * - Khung MANUAL: vẽ mới, vẽ lại, xóa; confidence = null; không dùng id của khung MODEL.
 * - Số chính thức (verifiedCount), trạng thái và cảnh báo luôn lấy từ phản hồi của backend.
 */
import { useMutation } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  CircleCheck,
  CircleX,
  Eraser,
  Layers,
  PenLine,
  RotateCcw,
  SquareDashed,
  Trash2,
  TriangleAlert,
  Undo2,
} from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { ErrorState, InlineError, LoadingState } from '@/components/feedback/states';
import { SeverityBadge, VerificationBadge } from '@/components/ui/badges';
import { AppTextInput, FilterChips } from '@/components/ui/forms';
import { SignedImage } from '@/components/ui/SignedImage';
import {
  AppButton,
  AppCard,
  AppText,
  Badge,
  Divider,
  InfoRow,
  Row,
  SectionHeader,
} from '@/components/ui/primitives';
import { CAPTURE_TIME_SOURCE_META, IMAGE_SOURCE_META, RISK_META } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { AFTER_DETECTION, useDetection, useInvalidate } from '@/hooks/queries';
import { detectionApi } from '@/services/api/endpoints';
import type { BoundingBox, ConfirmVerification, SaveDetectionResponse } from '@/types/api';
import { colors, radius, spacing } from '@/theme/tokens';
import {
  countAccepted,
  inferVerification,
  isLocalBox,
  newManualBox,
  removeManualBox,
  toBoxInputs,
  toggleModelRejected,
  updateManualBox,
  type NormRect,
} from '@/utils/boxes';
import { formatDateTime } from '@/utils/date';
import { detectionCountView } from '@/utils/domain';
import { formatPercent } from '@/utils/format';

import { BoxCanvas, boxColor, type CanvasMode } from './BoxCanvas';

type ViewMode = 'interactive' | 'annotated';

export default function DetectionResultScreen() {
  const params = useLocalSearchParams<{
    id: string;
    duplicate?: string;
    sessionCode?: string;
    sessionOrigin?: string;
  }>();
  const { can } = useAuth();
  const q = useDetection(params.id);
  const invalidate = useInvalidate();
  const { width } = useWindowDimensions();

  const [boxes, setBoxes] = useState<BoundingBox[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<CanvasMode>('select');
  const [redrawId, setRedrawId] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>('interactive');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState<SaveDetectionResponse | null>(null);
  const initializedFor = useRef<string | null>(null);
  const submitting = useRef(false);

  const item = q.data;
  const detection = item?.detection;
  const pending = detection?.verification === 'PENDING';
  const editable = pending && can('detection:verify') && !saved;

  // Khởi tạo khung chỉnh sửa từ dữ liệu máy chủ một lần cho mỗi kết quả (không ghi đè thao tác đang làm
  // khi query làm mới để lấy URL ảnh mới).
  useEffect(() => {
    if (detection && initializedFor.current !== detection.id) {
      initializedFor.current = detection.id;
      setBoxes(detection.boxes.map((b) => ({ ...b })));
      setNote(detection.note ?? '');
    }
  }, [detection]);

  const confirm = useMutation({
    mutationFn: (verification: ConfirmVerification) =>
      detectionApi.confirm({
        imageId: item!.image.id,
        detectionId: detection!.id,
        boxes: verification === 'REJECTED' ? [] : toBoxInputs(boxes),
        verification,
        note: note.trim(),
      }),
    onSuccess: async (res) => {
      setSaved(res);
      setMode('select');
      await invalidate(...AFTER_DETECTION);
      await q.refetch();
    },
    onSettled: () => {
      submitting.current = false;
    },
  });

  const discard = useMutation({
    mutationFn: () => detectionApi.discard(detection!.id),
    onSuccess: async () => {
      await invalidate('detections', 'station-images', 'activities', 'stations');
      router.back();
    },
  });

  const inferred = useMemo(() => inferVerification(boxes), [boxes]);
  const acceptedPreview = countAccepted(boxes);
  const canvasHeight = Math.min(520, Math.round((width - spacing.lg * 2) * 1.25));

  if (q.isPending) return <LoadingState label="Đang tải kết quả nhận diện…" />;
  if (q.error || !item || !detection) {
    return (
      <AppScreen>
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </AppScreen>
    );
  }

  const countView = detectionCountView(detection);
  const selected = boxes.find((b) => b.id === selectedId) ?? null;
  const historical = item.image.capturedAtSource === 'DEMO_OBSERVATION';

  const runConfirm = (v: ConfirmVerification) => {
    if (submitting.current || confirm.isPending) return; // chống gửi trùng
    submitting.current = true;
    confirm.mutate(v);
  };

  const onDrawn = (rect: NormRect) => {
    if (redrawId) {
      setBoxes((bs) => updateManualBox(bs, redrawId, rect));
      setSelectedId(redrawId);
      setRedrawId(null);
    } else {
      const b = newManualBox(rect);
      setBoxes((bs) => [...bs, b]);
      setSelectedId(b.id);
    }
    setMode('select');
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Kết quả nhận diện' }} />
      <AppScreen
        testID="result-scroll"
        scrollEnabled={!(editable && mode === 'draw')}
        footer={
          editable ? (
            <View style={{ gap: spacing.sm }}>
              <AppButton
                title={`Xác nhận ${inferred === 'ADJUSTED' ? '(đã hiệu chỉnh)' : ''} · ${acceptedPreview} con`}
                icon={CircleCheck}
                size="lg"
                loading={confirm.isPending}
                disabled={discard.isPending}
                onPress={() => runConfirm(inferred)}
                testID="confirm-detection"
              />
              <Row>
                <AppButton
                  title="Ảnh không hợp lệ"
                  icon={CircleX}
                  variant="outline"
                  style={{ flex: 1 }}
                  disabled={confirm.isPending || discard.isPending}
                  onPress={() =>
                    Alert.alert(
                      'Đánh dấu ảnh không hợp lệ?',
                      'Ảnh sẽ được ghi nhận là REJECTED và không dùng cho thống kê giám sát (không phải 0 con).',
                      [
                        { text: 'Hủy', style: 'cancel' },
                        {
                          text: 'Đánh dấu',
                          style: 'destructive',
                          onPress: () => runConfirm('REJECTED'),
                        },
                      ],
                    )
                  }
                  testID="reject-detection"
                />
                {can('detection:run') ? (
                  <AppButton
                    title="Bỏ bản nháp"
                    icon={Trash2}
                    variant="ghost"
                    style={{ flex: 1 }}
                    loading={discard.isPending}
                    disabled={confirm.isPending}
                    onPress={() =>
                      Alert.alert(
                        'Bỏ kết quả nháp?',
                        'Kết quả chưa xác minh và ảnh của nó sẽ bị xóa khỏi máy chủ.',
                        [
                          { text: 'Giữ lại', style: 'cancel' },
                          {
                            text: 'Bỏ bản nháp',
                            style: 'destructive',
                            onPress: () => discard.mutate(),
                          },
                        ],
                      )
                    }
                    testID="discard-detection"
                  />
                ) : null}
              </Row>
            </View>
          ) : undefined
        }
      >
        {params.duplicate === '1' ? (
          <Notice
            tone="info"
            text="Ảnh này đã được phân tích trước đó cho cùng trạm và thời điểm/phiên bẫy — hiển thị lại kết quả nháp đã có (không tạo bản ghi mới)."
          />
        ) : null}
        {params.sessionOrigin === 'DEMO_HISTORICAL' && params.sessionCode ? (
          <Notice
            tone="watch"
            text={`Quan sát lịch sử DEMO được ghi vào phiên ${params.sessionCode} (phiên lịch sử do máy chủ tạo, đã đóng).`}
          />
        ) : null}

        {saved ? <SavedResult saved={saved} /> : null}

        <AppCard style={{ padding: spacing.md, gap: spacing.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <VerificationBadge status={detection.verification} />
            <AppText variant="caption">{formatDateTime(detection.processedAt)}</AppText>
          </Row>
          <View style={styles.counts}>
            <CountBox
              label={countView.kind === 'pending' ? 'AI đếm (chưa xác minh)' : 'AI đếm'}
              value={`${countView.modelCount}`}
              testID="model-count"
            />
            {countView.kind === 'verified' ? (
              <CountBox
                label="Đã xác minh"
                value={`${countView.verifiedCount}`}
                strong
                testID="verified-count"
              />
            ) : countView.kind === 'rejected' ? (
              <CountBox
                label="Kết quả"
                value="Không hợp lệ"
                strong
                danger
                testID="verified-count"
              />
            ) : (
              <CountBox
                label="Xem trước khi xác nhận"
                value={`${acceptedPreview}`}
                testID="preview-count"
              />
            )}
          </View>
          {countView.kind === 'rejected' ? (
            <AppText variant="caption">
              Ảnh bị loại không được tính vào giám sát và không được hiểu là 0 con.
            </AppText>
          ) : null}

          {detection.annotatedImageRef ? (
            <FilterChips<ViewMode>
              value={view}
              onChange={(v) => {
                setView(v);
                setMode('select');
              }}
              testIDPrefix="view"
              options={[
                { value: 'interactive', label: 'Ảnh gốc + khung tương tác' },
                { value: 'annotated', label: 'Ảnh chú thích của máy chủ' },
              ]}
            />
          ) : null}

          {view === 'annotated' && detection.annotatedImageRef ? (
            <SignedImage
              uri={detection.annotatedImageRef}
              style={{ height: canvasHeight, borderRadius: radius.md, backgroundColor: '#0F1E16' }}
              contentFit="contain"
              onExpired={() => void q.refetch()}
              testID="annotated-image"
            />
          ) : (
            <BoxCanvas
              imageUri={item.image.imageRef}
              imageWidth={item.image.width}
              imageHeight={item.image.height}
              boxes={boxes}
              selectedId={selectedId}
              mode={editable ? mode : 'select'}
              onSelect={setSelectedId}
              onDrawn={onDrawn}
              onImageExpired={() => void q.refetch()}
              height={canvasHeight}
              testID="box-canvas"
            />
          )}

          {editable && view === 'interactive' ? (
            <View style={{ gap: spacing.sm }}>
              <Row>
                <ToolButton
                  active={mode === 'draw' && !redrawId}
                  icon={SquareDashed}
                  label={
                    mode === 'draw' && !redrawId ? 'Đang vẽ — kéo trên ảnh' : 'Thêm khung thủ công'
                  }
                  onPress={() => {
                    setRedrawId(null);
                    setMode((m) => (m === 'draw' ? 'select' : 'draw'));
                  }}
                  testID="tool-draw"
                />
              </Row>
              {selected ? (
                <View style={styles.selectedBar} testID="selected-box-bar">
                  <AppText variant="label">
                    Khung #{boxes.indexOf(selected) + 1} ·{' '}
                    {selected.source === 'MODEL' ? 'AI' : 'Thủ công'}
                    {selected.confidence != null ? ` · ${formatPercent(selected.confidence)}` : ''}
                  </AppText>
                  <Row style={{ flexWrap: 'wrap' }}>
                    {selected.source === 'MODEL' ? (
                      <ToolButton
                        icon={selected.rejected ? Undo2 : Eraser}
                        label={
                          selected.rejected ? 'Khôi phục khung' : 'Loại khung (không phải rầy)'
                        }
                        onPress={() => setBoxes((bs) => toggleModelRejected(bs, selected.id))}
                        testID="toggle-reject"
                      />
                    ) : isLocalBox(selected) ? (
                      <>
                        <ToolButton
                          icon={PenLine}
                          active={redrawId === selected.id}
                          label={redrawId === selected.id ? 'Kéo để vẽ lại' : 'Vẽ lại'}
                          onPress={() => {
                            setRedrawId(selected.id);
                            setMode('draw');
                          }}
                          testID="redraw-box"
                        />
                        <ToolButton
                          icon={Trash2}
                          label="Xóa khung"
                          onPress={() => {
                            setBoxes((bs) => removeManualBox(bs, selected.id));
                            setSelectedId(null);
                          }}
                          testID="delete-box"
                        />
                      </>
                    ) : null}
                  </Row>
                </View>
              ) : (
                <AppText variant="caption">
                  Chạm vào một khung để chọn. Khung vàng: AI · xanh dương: thủ công · đỏ nét đứt: đã
                  loại.
                </AppText>
              )}
              <Pressable
                onPress={() => {
                  setBoxes(detection.boxes.map((b) => ({ ...b })));
                  setSelectedId(null);
                  setMode('select');
                  setRedrawId(null);
                }}
                style={styles.reset}
                accessibilityRole="button"
                testID="reset-boxes"
              >
                <RotateCcw size={14} color={colors.textSecondary} />
                <AppText variant="caption">Hoàn tác mọi chỉnh sửa</AppText>
              </Pressable>
            </View>
          ) : null}
        </AppCard>

        <AppCard>
          <SectionHeader title={`Danh sách khung (${boxes.length})`} />
          {boxes.length === 0 ? (
            <AppText variant="caption">
              Mô hình không phát hiện rầy nào trên ảnh (0 phát hiện là kết quả hợp lệ).
            </AppText>
          ) : (
            boxes.map((b, i) => (
              <Pressable
                key={b.id}
                onPress={() => setSelectedId(b.id)}
                style={[
                  styles.boxRow,
                  b.id === selectedId && { backgroundColor: colors.primarySoft },
                ]}
                accessibilityRole="button"
                testID={`box-row-${i}`}
              >
                <View style={[styles.swatch, { borderColor: boxColor(b) }]} />
                <AppText variant="body" style={{ width: 34, fontWeight: '600' }}>
                  #{i + 1}
                </AppText>
                <Badge
                  label={b.source === 'MODEL' ? 'AI' : 'Thủ công'}
                  tone={b.source === 'MODEL' ? 'watch' : 'info'}
                />
                <AppText variant="caption" style={{ flex: 1 }}>
                  {b.confidence != null
                    ? `Độ tin cậy ${formatPercent(b.confidence)}`
                    : 'Không có độ tin cậy'}
                </AppText>
                <AppText
                  variant="caption"
                  color={b.rejected ? colors.danger : colors.success}
                  style={{ fontWeight: '600' }}
                >
                  {b.rejected ? 'Đã loại' : 'Được tính'}
                </AppText>
              </Pressable>
            ))
          )}
        </AppCard>

        {editable ? (
          <AppCard>
            <AppTextInput
              label="Ghi chú xác minh (không bắt buộc)"
              value={note}
              onChangeText={setNote}
              multiline
              maxLength={2000}
              placeholder="Ví dụ: loại 1 khung là mảnh lá khô"
              testID="verify-note"
            />
            {confirm.error ? <InlineError error={confirm.error} /> : null}
            {discard.error ? <InlineError error={discard.error} /> : null}
          </AppCard>
        ) : null}

        <AppCard>
          <SectionHeader title="Thông tin" />
          <InfoRow
            label="Trạm"
            value={
              item.station
                ? `${item.station.code} · ${item.station.name}`
                : `#${item.image.stationId}`
            }
          />
          <InfoRow label="Thời điểm quan sát" value={formatDateTime(item.image.capturedAt)} />
          <InfoRow
            label="Nguồn thời điểm"
            value={CAPTURE_TIME_SOURCE_META[item.image.capturedAtSource]}
          />
          <InfoRow label="Phiên bẫy" value={params.sessionCode ?? `#${item.image.trapSessionId}`} />
          <InfoRow label="Nguồn ảnh" value={IMAGE_SOURCE_META[item.image.source]} />
          <InfoRow
            label="Tệp"
            value={`${item.image.fileName} (${item.image.width}×${item.image.height})`}
          />
          <InfoRow label="Tải lên lúc" value={formatDateTime(item.image.uploadedAt)} />
          <Divider />
          <InfoRow label="Mô hình" value={`${detection.modelName}`} />
          <InfoRow
            label="Đối tượng"
            value={`${detection.targetName} (${detection.scientificName})`}
          />
          <InfoRow
            label="Ngưỡng tin cậy / IoU"
            value={`${detection.confidenceThreshold} / ${detection.iouThreshold}`}
          />
          <InfoRow label="Độ tin cậy trung bình" value={formatPercent(detection.avgConfidence)} />
          <InfoRow
            label="Thời gian xử lý"
            value={`${detection.processingMs} ms (${detection.inferenceDevice})`}
          />
          {detection.verifiedAt ? (
            <InfoRow label="Xác minh lúc" value={formatDateTime(detection.verifiedAt)} />
          ) : null}
          {detection.note ? <InfoRow label="Ghi chú" value={detection.note} /> : null}
          {historical || item.image.source === 'SAMPLE' ? (
            <View style={{ marginTop: spacing.sm, gap: 6 }}>
              {historical ? <Badge label="Quan sát lịch sử DEMO" tone="watch" /> : null}
              {item.image.source === 'SAMPLE' ? (
                <Badge label="Ảnh mẫu kiểm thử — không phải ảnh chụp tại trạm" tone="info" />
              ) : null}
            </View>
          ) : null}
        </AppCard>

        {item.record ? (
          <AppCard>
            <SectionHeader title="Quan sát giám sát" />
            <InfoRow label="Số rầy trên bẫy" value={`${item.record.trapCount} con`} />
            <InfoRow
              label="Rầy mới (ước lượng)"
              value={
                item.record.newCount == null ? 'Không xác định' : `${item.record.newCount} con`
              }
            />
            <InfoRow label="Mức độ" value={<SeverityBadge level={item.record.riskLevel} />} />
          </AppCard>
        ) : null}
      </AppScreen>
    </>
  );
}

function SavedResult({ saved }: { saved: SaveDetectionResponse }) {
  const d = saved.detection;
  return (
    <AppCard
      style={{ borderColor: colors.success, borderWidth: 1.5, gap: spacing.sm }}
      testID="saved-result"
    >
      <Row>
        <CircleCheck size={22} color={colors.success} />
        <AppText variant="subheading">
          {saved.unchanged ? 'Kết quả đã được lưu trước đó' : 'Đã lưu kết quả xác minh'}
        </AppText>
      </Row>
      <InfoRow label="Trạng thái (máy chủ)" value={<VerificationBadge status={d.verification} />} />
      <InfoRow
        label="Số rầy đã xác minh (máy chủ)"
        value={
          d.verification === 'REJECTED'
            ? 'Không tính (ảnh không hợp lệ)'
            : `${d.verifiedCount ?? '—'} con`
        }
      />
      {saved.record ? (
        <InfoRow label="Mức độ" value={<SeverityBadge level={saved.record.riskLevel} />} />
      ) : null}
      {saved.alert ? (
        <Pressable
          onPress={() => router.push(`/alerts/${saved.alert!.id}`)}
          style={styles.alertLink}
          accessibilityRole="button"
          testID="saved-alert-link"
        >
          <TriangleAlert size={18} color={RISK_META[saved.alert.level].color} />
          <AppText variant="caption" color={colors.text} style={{ flex: 1 }}>
            Cảnh báo {saved.alert.code} — {RISK_META[saved.alert.level].label} (
            {saved.alert.pestCount} con/bẫy). Chạm để xem.
          </AppText>
        </Pressable>
      ) : null}
      <Row>
        <AppButton
          title="Xem giám sát"
          icon={Layers}
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() =>
            router.push({ pathname: '/monitoring', params: { stationId: d.stationId } })
          }
          testID="go-monitoring"
        />
        <AppButton
          title="Ảnh khác"
          variant="outline"
          style={{ flex: 1 }}
          onPress={() =>
            router.navigate({ pathname: '/detect', params: { stationId: d.stationId } })
          }
          testID="detect-another"
        />
      </Row>
    </AppCard>
  );
}

function CountBox({
  label,
  value,
  strong,
  danger,
  testID,
}: {
  label: string;
  value: string;
  strong?: boolean;
  danger?: boolean;
  testID?: string;
}) {
  return (
    <View
      style={[
        styles.countBox,
        strong && { backgroundColor: danger ? colors.dangerSoft : colors.primarySoft },
      ]}
      testID={testID}
    >
      <AppText variant="caption">{label}</AppText>
      <AppText
        variant="title"
        color={danger ? colors.danger : strong ? colors.primary : colors.text}
      >
        {value}
      </AppText>
    </View>
  );
}

function ToolButton({
  icon: Icon,
  label,
  onPress,
  active,
  testID,
}: {
  icon: typeof Eraser;
  label: string;
  onPress: () => void;
  active?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.tool, active && styles.toolActive]}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      testID={testID}
    >
      <Icon size={16} color={active ? '#fff' : colors.primary} />
      <AppText
        variant="caption"
        color={active ? '#fff' : colors.primary}
        style={{ fontWeight: '600' }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

function Notice({ text, tone }: { text: string; tone: 'info' | 'watch' }) {
  return (
    <View
      style={[
        styles.notice,
        { backgroundColor: tone === 'info' ? colors.infoSoft : colors.watchSoft },
      ]}
    >
      <AppText variant="caption" color={tone === 'info' ? '#155E75' : '#854D0E'}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  counts: { flexDirection: 'row', gap: spacing.md },
  countBox: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  tool: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  toolActive: { backgroundColor: colors.primary },
  selectedBar: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  reset: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    padding: 4,
  },
  boxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: radius.sm,
  },
  swatch: { width: 14, height: 14, borderWidth: 2, borderRadius: 2 },
  notice: { padding: spacing.md, borderRadius: radius.md },
  alertLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.warningSoft,
    padding: spacing.md,
    borderRadius: radius.md,
  },
});
