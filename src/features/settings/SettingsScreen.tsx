/** Cài đặt: hiển thị cấu hình thật của backend. Chỉnh sửa ngưỡng/lịch (quyền settings:*) thực hiện trên Web App. */
import { AppScreen } from '@/components/layout/AppScreen';
import { ErrorState, LoadingState } from '@/components/feedback/states';
import { SeverityBadge } from '@/components/ui/badges';
import { AppCard, AppText, Badge, InfoRow, Row, SectionHeader } from '@/components/ui/primitives';
import { CAPTURE_FREQUENCY_META, RISK_META } from '@/constants/meta';
import { apiOrigin, env } from '@/config/env';
import { useAuth } from '@/features/auth/AuthProvider';
import { useSettings } from '@/hooks/queries';
import { formatDateTime } from '@/utils/date';

export default function SettingsScreen() {
  const { can } = useAuth();
  const q = useSettings();
  if (q.isPending) return <LoadingState />;
  if (q.error || !q.data)
    return (
      <AppScreen>
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </AppScreen>
    );
  const s = q.data;
  return (
    <AppScreen refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <AppCard>
        <SectionHeader title="Ngưỡng cảnh báo" />
        {s.thresholds.map((t) => (
          <Row key={t.level} style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
            <SeverityBadge level={t.level} />
            <AppText variant="body" style={{ fontWeight: '600' }}>
              ≥ {t.minCount} con/bẫy
            </AppText>
          </Row>
        ))}
        {s.thresholdsDemoDefault ? (
          <Badge label="Giá trị demo — chưa được chuyên gia xác nhận" tone="watch" />
        ) : null}
      </AppCard>
      <AppCard>
        <SectionHeader title="Lịch giám sát" />
        <InfoRow
          label="Giờ chụp mặc định"
          value={s.schedule.defaultCaptureTimes.join(', ') || '—'}
        />
        <InfoRow label="Tần suất" value={CAPTURE_FREQUENCY_META[s.schedule.defaultFrequency]} />
        <InfoRow label="Chu kỳ thay bẫy" value={`${s.schedule.trapReplacementDays} ngày`} />
        <InfoRow label="Nhắc đồng bộ sau" value={`${s.schedule.syncReminderHours} giờ`} />
      </AppCard>
      <AppCard>
        <SectionHeader title="Thông báo" />
        <InfoRow label="Trong ứng dụng" value={s.notifications.inApp ? 'Bật' : 'Tắt'} />
        <InfoRow
          label="Mức cảnh báo tối thiểu"
          value={RISK_META[s.notifications.minAlertLevel].label}
        />
        <InfoRow
          label="Bản tin hằng ngày"
          value={s.notifications.dailyDigest ? `Bật (${s.notifications.digestTime})` : 'Tắt'}
        />
        <AppText variant="caption">
          Ứng dụng di động không dùng push notification; thông báo xem trong mục Thông báo.
        </AppText>
      </AppCard>
      <AppCard>
        <SectionHeader title="Chế độ dữ liệu" />
        <InfoRow
          label="Quan sát lịch sử DEMO"
          value={s.demoHistoricalObservations ? 'Đang bật trên máy chủ' : 'Tắt'}
        />
        <InfoRow label="Cập nhật" value={formatDateTime(s.updatedAt)} />
      </AppCard>
      <AppCard>
        <SectionHeader title="Máy chủ" />
        <InfoRow label="API" value={env.apiBaseUrl} />
        <InfoRow
          label="Nguồn địa chỉ"
          value={
            env.apiBaseUrlSource === 'env'
              ? 'Khai báo (EXPO_PUBLIC_API_BASE_URL)'
              : env.apiBaseUrlSource === 'metro-host'
                ? 'Tự động — máy đang chạy Metro'
                : 'Mặc định (localhost)'
          }
        />
        <InfoRow label="Gốc máy chủ" value={apiOrigin()} />
        <InfoRow label="Phiên bản ứng dụng" value={env.appVersion} />
      </AppCard>
      {can('settings:thresholds') || can('settings:schedule') ? (
        <AppText variant="caption" style={{ textAlign: 'center' }}>
          Tài khoản có quyền cài đặt: chỉnh ngưỡng và lịch giám sát trên Web App.
        </AppText>
      ) : null}
    </AppScreen>
  );
}
