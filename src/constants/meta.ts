/** Nhãn tiếng Việt và tone hiển thị cho enum của backend (đồng bộ với Web App constants.ts). */
import type {
  ActivityKind,
  AlertStatus,
  CaptureFrequency,
  CaptureTimeSource,
  DeviceStatus,
  ImageSource,
  JournalOutcome,
  JournalType,
  MaintenanceResult,
  MaintenanceType,
  Permission,
  ReportType,
  RiskLevel,
  RoleCode,
  SyncStatus,
  VerificationStatus,
} from '@/types/api';
import type { Tone } from '@/theme/tokens';

// 3 mức cảnh báo (quyết định PO 27/12/2026). RISK_META vẫn giữ WARNING để hiển thị dữ liệu cũ.
export const RISK_LEVELS: RiskLevel[] = ['NORMAL', 'WATCH', 'CRITICAL'];

/** Mức độ dịch hại: luôn có nhãn + biểu tượng, không chỉ màu. */
export const RISK_META: Record<
  RiskLevel,
  { label: string; short: string; color: string; tone: Tone; order: number; icon: string }
> = {
  NORMAL: {
    label: 'Bình thường',
    short: 'Bình thường',
    color: '#16A34A',
    tone: 'success',
    order: 0,
    icon: 'shield-check',
  },
  WATCH: {
    label: 'Cần theo dõi',
    short: 'Theo dõi',
    color: '#CA8A04',
    tone: 'watch',
    order: 1,
    icon: 'eye',
  },
  WARNING: {
    label: 'Cảnh báo',
    short: 'Cảnh báo',
    color: '#EA580C',
    tone: 'warning',
    order: 2,
    icon: 'alert-triangle',
  },
  CRITICAL: {
    label: 'Cảnh báo cao',
    short: 'Nghiêm trọng',
    color: '#DC2626',
    tone: 'danger',
    order: 3,
    icon: 'siren',
  },
};

export const ALERT_STATUS_META: Record<AlertStatus, { label: string; tone: Tone }> = {
  NEW: { label: 'Mới', tone: 'danger' },
  ACKNOWLEDGED: { label: 'Đã tiếp nhận', tone: 'info' },
  IN_PROGRESS: { label: 'Đang xử lý', tone: 'warning' },
  RESOLVED: { label: 'Đã xử lý', tone: 'success' },
};
export const ALERT_FLOW: AlertStatus[] = ['NEW', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED'];

export const DEVICE_STATUS_META: Record<DeviceStatus, { label: string; tone: Tone }> = {
  ONLINE: { label: 'Hoạt động', tone: 'success' },
  OFFLINE: { label: 'Mất kết nối', tone: 'neutral' },
  MAINTENANCE: { label: 'Đang bảo trì', tone: 'warning' },
  ERROR: { label: 'Lỗi thiết bị', tone: 'danger' },
};

export const SYNC_STATUS_META: Record<SyncStatus, { label: string; tone: Tone }> = {
  SYNCED: { label: 'Đã đồng bộ', tone: 'success' },
  PENDING: { label: 'Chờ đồng bộ', tone: 'warning' },
  FAILED: { label: 'Đồng bộ lỗi', tone: 'danger' },
  NEVER: { label: 'Chưa đồng bộ', tone: 'neutral' },
};

export const VERIFICATION_META: Record<VerificationStatus, { label: string; tone: Tone }> = {
  PENDING: { label: 'Chờ xác minh', tone: 'warning' },
  VERIFIED: { label: 'Đã xác minh', tone: 'success' },
  ADJUSTED: { label: 'Đã hiệu chỉnh', tone: 'info' },
  REJECTED: { label: 'Không hợp lệ', tone: 'danger' },
};

export const IMAGE_SOURCE_META: Record<ImageSource, string> = {
  UPLOAD: 'Ảnh tải lên',
  SAMPLE: 'Ảnh mẫu',
  STATION: 'Ảnh từ trạm',
};

export const CAPTURE_TIME_SOURCE_META: Record<CaptureTimeSource, string> = {
  CLIENT: 'Thời điểm chụp do thiết bị gửi',
  UPLOAD_TIME: 'Thời điểm máy chủ nhận ảnh',
  DEMO_OBSERVATION: 'Thời điểm quan sát do người dùng chọn (DEMO)',
};

export const JOURNAL_TYPE_META: Record<JournalType, { label: string; tone: Tone }> = {
  FIELD_INSPECTION: { label: 'Kiểm tra vườn', tone: 'primary' },
  PEST_INSPECTION: { label: 'Kiểm tra dịch hại', tone: 'warning' },
  TRAP_REPLACEMENT: { label: 'Thay bẫy dính', tone: 'watch' },
  DEVICE_INSTALLATION: { label: 'Lắp đặt thiết bị', tone: 'info' },
  DEVICE_MAINTENANCE: { label: 'Bảo trì thiết bị', tone: 'info' },
  PEST_CONTROL: { label: 'Hoạt động phòng trừ', tone: 'success' },
  PESTICIDE_RECORD: { label: 'Ghi nhận sử dụng thuốc BVTV', tone: 'danger' },
  OTHER: { label: 'Ghi chú khác', tone: 'neutral' },
};
export const JOURNAL_TYPES = Object.keys(JOURNAL_TYPE_META) as JournalType[];

export const JOURNAL_OUTCOME_META: Record<JournalOutcome, { label: string; tone: Tone }> = {
  COMPLETED: { label: 'Hoàn thành', tone: 'success' },
  FOLLOW_UP: { label: 'Cần theo dõi tiếp', tone: 'warning' },
  NOT_COMPLETED: { label: 'Chưa hoàn thành', tone: 'neutral' },
};

export const MAINTENANCE_TYPE_META: Record<MaintenanceType, string> = {
  INSTALLATION: 'Lắp đặt',
  CAMERA_CLEANING: 'Vệ sinh camera',
  BATTERY: 'Pin & nguồn',
  FIRMWARE: 'Cập nhật firmware',
  REPAIR: 'Sửa chữa',
  INSPECTION: 'Kiểm tra định kỳ',
};
export const MAINTENANCE_RESULT_META: Record<MaintenanceResult, { label: string; tone: Tone }> = {
  OK: { label: 'Đạt', tone: 'success' },
  NEEDS_FOLLOW_UP: { label: 'Cần theo dõi', tone: 'warning' },
};

export const CAPTURE_FREQUENCY_META: Record<CaptureFrequency, string> = {
  DAILY: '1 lần/ngày',
  TWICE_DAILY: '2 lần/ngày',
  EVERY_12H: 'Mỗi 12 giờ',
  EVERY_6H: 'Mỗi 6 giờ',
};

export const ACTIVITY_KIND_META: Record<ActivityKind, { label: string; tone: Tone }> = {
  SYNC: { label: 'Đồng bộ dữ liệu', tone: 'info' },
  DETECTION: { label: 'Nhận diện AI', tone: 'primary' },
  ALERT: { label: 'Cảnh báo', tone: 'danger' },
  TRAP_REPLACEMENT: { label: 'Thay bẫy', tone: 'watch' },
  JOURNAL: { label: 'Nhật ký canh tác', tone: 'success' },
  MAINTENANCE: { label: 'Bảo trì', tone: 'neutral' },
  SYSTEM: { label: 'Hệ thống', tone: 'neutral' },
};

export const REPORT_TYPE_META: Record<ReportType, { label: string; description: string }> = {
  OVERVIEW: {
    label: 'Tổng quan vùng trồng',
    description: 'Tình hình chung: vườn, lô, trạm, mật độ rầy và cảnh báo trong kỳ.',
  },
  PEST_MONITORING: {
    label: 'Giám sát dịch hại',
    description: 'Diễn biến số lượng rầy theo ngày và theo phiên sử dụng bẫy.',
  },
  STATION_ACTIVITY: {
    label: 'Hoạt động trạm',
    description: 'Số ảnh, thay bẫy và bảo trì của từng trạm.',
  },
  ALERTS: {
    label: 'Cảnh báo',
    description: 'Thống kê cảnh báo theo mức độ, trạng thái và thời gian xử lý.',
  },
  JOURNALS: {
    label: 'Nhật ký canh tác',
    description: 'Tổng hợp các hoạt động canh tác, kiểm tra và phòng trừ đã ghi nhận.',
  },
};
export const REPORT_TYPES = Object.keys(REPORT_TYPE_META) as ReportType[];

export const ROLE_META: Record<RoleCode, { label: string; tone: Tone }> = {
  ADMIN: { label: 'Quản trị viên', tone: 'primary' },
  FARMER: { label: 'Chủ vườn', tone: 'success' },
  TECHNICIAN: { label: 'Cán bộ kỹ thuật', tone: 'info' },
};

export const PERMISSION_LABEL: Record<Permission, string> = {
  'farm:write': 'Thêm / sửa vườn, lô',
  'farm:delete': 'Xóa vườn, lô',
  'station:write': 'Thêm / sửa trạm, cấu hình, phiên bẫy',
  'station:sync': 'Đồng bộ dữ liệu trạm',
  'maintenance:write': 'Ghi nhận bảo trì thiết bị',
  'detection:run': 'Chạy nhận diện AI',
  'detection:verify': 'Xác minh / hiệu chỉnh kết quả AI',
  'alert:manage': 'Tiếp nhận, cập nhật cảnh báo',
  'alert:assign': 'Giao người phụ trách cảnh báo',
  'journal:write': 'Thêm / sửa nhật ký canh tác',
  'journal:delete': 'Xóa nhật ký canh tác',
  'report:export': 'Tạo, xuất báo cáo CSV',
  'settings:thresholds': 'Cấu hình ngưỡng cảnh báo',
  'settings:schedule': 'Cấu hình lịch giám sát',
};

export const TARGET_NAME = 'Rầy chổng cánh';
export const TARGET_SCIENTIFIC = 'Diaphorina citri';
