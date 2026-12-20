/**
 * Nhận diện AI — bước 1: chọn trạm, thời điểm quan sát, ảnh (camera / thư viện / ảnh mẫu) rồi gửi
 * POST /detections/analyze (multipart). YOLO chạy trên backend; ứng dụng không chạy model.
 *
 * Thời điểm quan sát:
 *  - Mặc định "Lúc gửi ảnh": KHÔNG gửi capturedAt → backend dùng giờ nhận (UPLOAD_TIME). Không giữ
 *    timestamp cũ khi màn hình mở lâu.
 *  - Người dùng chọn ngày/giờ: gửi đúng thời điểm đó (ISO 8601 UTC). Khi backend bật chế độ quan sát
 *    lịch sử DEMO (BE-10A.1), thời điểm trong quá khứ — kể cả trước phiên bẫy hiện tại — được ghi vào
 *    phiên lịch sử DEMO do backend tự tạo; ứng dụng không tạo phiên bẫy.
 */
import { useMutation } from '@tanstack/react-query';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Camera,
  CircleAlert,
  Clock,
  FlaskConical,
  History,
  Images,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { TabHeader } from '@/components/layout/TabHeader';
import { NoPermission } from '@/components/feedback/PermissionGuard';
import { InlineError } from '@/components/feedback/states';
import { AppDateTimeField, AppSelect } from '@/components/ui/forms';
import { SignedImage } from '@/components/ui/SignedImage';
import { AppButton, AppCard, AppText, Badge, InfoRow, Row } from '@/components/ui/primitives';
import { useAuth } from '@/features/auth/AuthProvider';
import { useInvalidate, useSettings, useStations } from '@/hooks/queries';
import { detectionApi, type AnalyzeInput } from '@/services/api/endpoints';
import { ApiError } from '@/services/api/errors';
import { colors, radius, shadow, spacing } from '@/theme/tokens';
import {
  daysAgo,
  formatDateTime,
  normalizeObservation,
  observationError,
  toApiInstant,
} from '@/utils/date';
import { formatBytes } from '@/utils/image';

import { pickFromLibrary, takePhoto, type PickOutcome, type SelectedImage } from './imageInput';
import { SAMPLE_NOTICE, SampleSheet } from './SampleSheet';

export default function DetectScreen() {
  const { can } = useAuth();
  const params = useLocalSearchParams<{ stationId?: string }>();
  const stations = useStations();
  const settings = useSettings();
  const invalidate = useInvalidate();

  const [stationId, setStationId] = useState<string | null>(params.stationId ?? null);
  const [useNow, setUseNow] = useState(true);
  const [observedAt, setObservedAt] = useState<Date>(() => normalizeObservation(new Date()));
  const [image, setImage] = useState<SelectedImage | null>(null);
  const [sampleOpen, setSampleOpen] = useState(false);
  const [pickMessage, setPickMessage] = useState<string | null>(null);
  const inFlight = useRef(false);

  // Trạm truyền qua route (ví dụ từ màn hình chi tiết trạm) ghi đè lựa chọn hiện tại.
  const [routeStation, setRouteStation] = useState(params.stationId);
  if (params.stationId !== routeStation) {
    setRouteStation(params.stationId);
    if (params.stationId) setStationId(params.stationId);
  }

  const station = useMemo(
    () => stations.data?.find((s) => s.station.id === stationId) ?? null,
    [stations.data, stationId],
  );
  const historicalEnabled = settings.data?.demoHistoricalObservations === true;
  const session = station?.currentSession ?? null;
  const beforeSession =
    !useNow && session ? observedAt.getTime() < Date.parse(session.startedAt) : false;
  const timeError = useNow ? null : observationError(observedAt);

  const analyze = useMutation({
    mutationFn: (input: AnalyzeInput) => detectionApi.analyze(input),
    onSuccess: (res) => {
      void invalidate('detections', 'station-images', 'stations', 'trap-sessions', 'activities');
      setImage(null);
      router.push({
        pathname: '/detections/[id]',
        params: {
          id: res.detection.id,
          duplicate: res.duplicate ? '1' : undefined,
          sessionCode: res.trapSession?.code,
          sessionOrigin: res.trapSession?.origin,
        },
      });
    },
  });

  if (!can('detection:run')) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <TabHeader title="Nhận diện AI" />
        <NoPermission action="chạy nhận diện AI" />
      </View>
    );
  }

  const handlePick = (outcome: PickOutcome) => {
    setPickMessage(null);
    switch (outcome.status) {
      case 'selected':
        setImage(outcome.image);
        break;
      case 'cancelled':
        break;
      case 'permission-denied':
        if (!outcome.canAskAgain) {
          Alert.alert(
            'Chưa cấp quyền camera',
            'Bạn đã từ chối quyền camera. Mở Cài đặt để cấp quyền cho AgriGuard AI.',
            [
              { text: 'Để sau', style: 'cancel' },
              { text: 'Mở Cài đặt', onPress: () => void Linking.openSettings() },
            ],
          );
        } else {
          setPickMessage('Cần quyền camera để chụp ảnh tấm bẫy.');
        }
        break;
      case 'unavailable':
      case 'invalid':
        setPickMessage(outcome.message);
        break;
    }
  };

  const submit = () => {
    if (inFlight.current || analyze.isPending) return; // chống gửi trùng
    if (!stationId || !image) return;
    if (timeError) return;
    const capturedAt = useNow ? undefined : toApiInstant(observedAt);
    const input: AnalyzeInput =
      image.kind === 'SAMPLE'
        ? { stationId, capturedAt, source: 'SAMPLE', sampleId: image.sample.key }
        : {
            stationId,
            capturedAt,
            source: 'UPLOAD',
            file: { uri: image.uri, name: image.fileName, mimeType: image.mimeType },
          };
    inFlight.current = true;
    analyze.mutate(input, { onSettled: () => (inFlight.current = false) });
  };

  const error = analyze.error;
  const timedOut =
    error instanceof ApiError && (error.kind === 'TIMEOUT' || error.kind === 'NETWORK');
  const canSubmit = !!stationId && !!image && !timeError && !analyze.isPending;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TabHeader
        title="Nhận diện AI"
        subtitle="YOLO26n trên máy chủ AgriGuard · đếm rầy chổng cánh"
        right={
          <Pressable
            onPress={() => router.push('/detections')}
            hitSlop={8}
            accessibilityRole="button"
            testID="open-history"
            style={styles.historyBtn}
          >
            <History size={18} color={colors.primary} />
            <AppText variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>
              Lịch sử
            </AppText>
          </Pressable>
        }
      />
      <AppScreen
        edges={[]}
        testID="detect-scroll"
        footer={
          <AppButton
            title={analyze.isPending ? 'AI đang phân tích ảnh…' : 'Phân tích bằng AI'}
            icon={Sparkles}
            size="lg"
            disabled={!canSubmit}
            loading={analyze.isPending}
            onPress={submit}
            testID="analyze-submit"
          />
        }
      >
        <AppCard>
          <StepTitle n={1} title="Trạm giám sát" />
          <AppSelect
            value={stationId}
            onChange={setStationId}
            placeholder={stations.isPending ? 'Đang tải danh sách trạm…' : 'Chọn trạm'}
            options={(stations.data ?? []).map((s) => ({
              value: s.station.id,
              label: `${s.station.code} · ${s.station.name}`,
              description: [s.farm?.name, s.plot?.name].filter(Boolean).join(' · '),
            }))}
            testID="detect-station"
          />
          {station ? (
            <View style={styles.sessionBox} testID="current-session">
              <AppText variant="label">Phiên bẫy hiện tại</AppText>
              {session ? (
                <>
                  <AppText variant="body" style={{ fontWeight: '600' }}>
                    {session.code}
                  </AppText>
                  <AppText variant="caption">Bắt đầu {formatDateTime(session.startedAt)}</AppText>
                </>
              ) : (
                <AppText variant="caption">Trạm chưa có phiên bẫy đang hoạt động.</AppText>
              )}
            </View>
          ) : null}
        </AppCard>

        <AppCard>
          <Row style={{ justifyContent: 'space-between' }}>
            <StepTitle n={2} title="Thời điểm quan sát" />
            {historicalEnabled ? (
              <Badge
                label="Chế độ DEMO"
                tone="watch"
                icon={FlaskConical}
                testID="demo-mode-badge"
              />
            ) : null}
          </Row>
          <View style={styles.segment}>
            <SegmentButton
              active={useNow}
              label="Lúc gửi ảnh"
              icon={Clock}
              onPress={() => setUseNow(true)}
              testID="time-now"
            />
            <SegmentButton
              active={!useNow}
              label="Chọn ngày giờ"
              icon={History}
              onPress={() => {
                if (useNow) setObservedAt(normalizeObservation(new Date()));
                setUseNow(false);
              }}
              testID="time-custom"
            />
          </View>
          {useNow ? (
            <AppText variant="caption">
              Máy chủ ghi thời điểm nhận ảnh làm thời điểm quan sát.
            </AppText>
          ) : (
            <>
              <AppDateTimeField
                label="Thời điểm quan sát (giờ Việt Nam)"
                value={observedAt}
                onChange={(d) => setObservedAt(normalizeObservation(d))}
                maximumDate={new Date()}
                error={timeError}
                testID="observed-at"
              />
              {daysAgo(observedAt) > 0 ? (
                <AppText variant="caption" testID="days-ago">
                  Quan sát {daysAgo(observedAt)} ngày trước.
                </AppText>
              ) : null}
              {historicalEnabled ? (
                <Hint tone="watch">
                  Máy chủ đang bật chế độ quan sát lịch sử DEMO: thời điểm trong quá khứ được chấp
                  nhận.
                  {beforeSession
                    ? ' Thời điểm này trước phiên bẫy hiện tại — máy chủ sẽ ghi vào phiên lịch sử DEMO (tự tạo, đã đóng) của ngày đó.'
                    : ''}
                </Hint>
              ) : beforeSession ? (
                <Hint tone="danger">
                  Thời điểm này trước phiên bẫy hiện tại và chế độ quan sát lịch sử DEMO đang tắt
                  trên máy chủ — ảnh sẽ bị từ chối.
                </Hint>
              ) : null}
            </>
          )}
        </AppCard>

        <AppCard>
          <StepTitle n={3} title="Ảnh tấm bẫy dính" />
          <View style={styles.sources}>
            <SourceButton
              icon={Camera}
              label="Chụp ảnh"
              onPress={() => void takePhoto().then(handlePick)}
              testID="source-camera"
            />
            <SourceButton
              icon={Images}
              label="Thư viện"
              onPress={() => void pickFromLibrary().then(handlePick)}
              testID="source-gallery"
            />
            <SourceButton
              icon={FlaskConical}
              label="Ảnh mẫu"
              onPress={() => setSampleOpen(true)}
              testID="source-sample"
            />
          </View>
          {pickMessage ? (
            <Hint tone="danger" testID="pick-message">
              {pickMessage}
            </Hint>
          ) : null}
          {image ? (
            <Preview image={image} onClear={() => setImage(null)} />
          ) : (
            <AppText variant="caption" style={{ marginTop: spacing.sm }}>
              Ảnh chỉ được gửi lên máy chủ khi bạn bấm “Phân tích bằng AI”.
            </AppText>
          )}
        </AppCard>

        {error ? (
          <View style={{ gap: spacing.sm }}>
            <InlineError error={error} />
            {error instanceof ApiError &&
            error.fieldMessage('capturedAt') &&
            error.fieldMessage('capturedAt') !== error.message ? (
              <Hint tone="danger">{error.fieldMessage('capturedAt')}</Hint>
            ) : null}
            {timedOut && stationId ? (
              <AppButton
                title="Kiểm tra kết quả nháp trên máy chủ"
                variant="outline"
                icon={RefreshCw}
                onPress={() =>
                  router.push({
                    pathname: '/detections',
                    params: { stationId, verification: 'PENDING' },
                  })
                }
                testID="check-pending"
              />
            ) : null}
          </View>
        ) : null}
      </AppScreen>

      <SampleSheet
        visible={sampleOpen}
        onClose={() => setSampleOpen(false)}
        selectedKey={image?.kind === 'SAMPLE' ? image.sample.key : undefined}
        onSelect={(sample) => {
          setPickMessage(null);
          setImage({ kind: 'SAMPLE', sample });
        }}
      />

      <Modal visible={analyze.isPending} transparent animationType="fade">
        <View style={styles.overlay} accessibilityLiveRegion="polite" testID="analyzing-overlay">
          <View style={styles.overlayCard}>
            <ActivityIndicator size="large" color={colors.primary} />
            <AppText variant="subheading" style={{ marginTop: spacing.md }}>
              AI đang phân tích ảnh
            </AppText>
            <AppText variant="caption" style={{ textAlign: 'center' }}>
              Mô hình YOLO đang đếm rầy chổng cánh trên tấm bẫy. Vui lòng giữ ứng dụng mở.
            </AppText>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function StepTitle({ n, title }: { n: number; title: string }) {
  return (
    <Row style={{ marginBottom: spacing.md }}>
      <View style={styles.step}>
        <AppText variant="caption" color="#fff" style={{ fontWeight: '700' }}>
          {n}
        </AppText>
      </View>
      <AppText variant="subheading">{title}</AppText>
    </Row>
  );
}

function SegmentButton({
  active,
  label,
  icon: Icon,
  onPress,
  testID,
}: {
  active: boolean;
  label: string;
  icon: typeof Clock;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.segmentBtn, active && styles.segmentBtnActive]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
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

function SourceButton({
  icon: Icon,
  label,
  onPress,
  testID,
}: {
  icon: typeof Camera;
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.source, pressed && { backgroundColor: colors.primarySoft }]}
      accessibilityRole="button"
      testID={testID}
    >
      <View style={styles.sourceIcon}>
        <Icon size={24} color={colors.primary} />
      </View>
      <AppText variant="caption" color={colors.text} style={{ fontWeight: '600' }}>
        {label}
      </AppText>
    </Pressable>
  );
}

function Hint({
  children,
  tone,
  testID,
}: {
  children: React.ReactNode;
  tone: 'watch' | 'danger' | 'info';
  testID?: string;
}) {
  const bg =
    tone === 'danger' ? colors.dangerSoft : tone === 'watch' ? colors.watchSoft : colors.infoSoft;
  const fg = tone === 'danger' ? '#991B1B' : tone === 'watch' ? '#854D0E' : '#155E75';
  return (
    <Row style={[styles.hint, { backgroundColor: bg }]} testID={testID}>
      <CircleAlert size={16} color={fg} />
      <AppText variant="caption" color={fg} style={{ flex: 1 }}>
        {children}
      </AppText>
    </Row>
  );
}

function Preview({ image, onClear }: { image: SelectedImage; onClear: () => void }) {
  const isSample = image.kind === 'SAMPLE';
  return (
    <View style={styles.preview} testID="image-preview">
      {isSample ? (
        <SignedImage uri={image.sample.imageRef} style={styles.previewImg} contentFit="contain" />
      ) : (
        <SignedImage uri={image.uri} style={styles.previewImg} contentFit="contain" />
      )}
      <Pressable
        onPress={onClear}
        style={styles.clear}
        accessibilityRole="button"
        accessibilityLabel="Bỏ ảnh đã chọn"
        testID="clear-image"
      >
        <X size={18} color="#fff" />
      </Pressable>
      <View style={{ padding: spacing.md, gap: 2 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Badge
            label={isSample ? 'Ảnh mẫu' : image.kind === 'CAMERA' ? 'Ảnh chụp' : 'Ảnh thư viện'}
            tone={isSample ? 'info' : 'primary'}
          />
          {!isSample && image.converted ? (
            <Badge label="Đã chuyển HEIC → JPEG" tone="watch" testID="converted-badge" />
          ) : null}
        </Row>
        {isSample ? (
          <>
            <InfoRow label="Tệp" value={image.sample.fileName} />
            <InfoRow
              label="Kích thước"
              value={`${image.sample.width}×${image.sample.height} · ${formatBytes(image.sample.sizeBytes)}`}
            />
            <AppText variant="caption" color={colors.info}>
              {SAMPLE_NOTICE}
            </AppText>
          </>
        ) : (
          <>
            <InfoRow label="Tệp" value={image.fileName} />
            <InfoRow label="Định dạng" value={image.format.toUpperCase()} />
            <InfoRow
              label="Kích thước"
              value={`${image.width ?? '?'}×${image.height ?? '?'} · ${formatBytes(image.sizeBytes)}`}
            />
            {image.converted ? (
              <AppText variant="caption">
                Ảnh gốc HEIC/HEIF đã được chuyển sang JPEG (chất lượng 95%) trên thiết bị vì máy chủ
                chỉ nhận JPEG/PNG.
              </AppText>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  step: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
  },
  segment: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentBtnActive: { backgroundColor: colors.primary },
  sources: { flexDirection: 'row', gap: spacing.sm },
  source: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  sourceIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    padding: spacing.md,
    borderRadius: radius.md,
    alignItems: 'flex-start',
    marginTop: spacing.sm,
  },
  preview: {
    marginTop: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  previewImg: { width: '100%', height: 260, backgroundColor: '#0F1E16' },
  clear: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  overlayCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: 4,
    ...shadow.raised,
  },
});
