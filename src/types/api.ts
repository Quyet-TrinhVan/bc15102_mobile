/**
 * Kiểu dữ liệu theo hợp đồng API thực tế của backend (OpenAPI /openapi.json, BE-10A.1).
 * Thành công: raw object / raw array, camelCase, enum UPPER_CASE. ID là chuỗi số.
 * Nguồn đối chiếu: bc15102_be/src/modules/** /schemas.py — xem docs/API_INVENTORY.md.
 */

export type RiskLevel = 'NORMAL' | 'WATCH' | 'WARNING' | 'CRITICAL';
export type RoleCode = 'ADMIN' | 'FARMER' | 'TECHNICIAN';
export type Permission =
  | 'farm:write'
  | 'farm:delete'
  | 'station:write'
  | 'station:sync'
  | 'maintenance:write'
  | 'detection:run'
  | 'detection:verify'
  | 'alert:manage'
  | 'alert:assign'
  | 'journal:write'
  | 'journal:delete'
  | 'report:export'
  | 'settings:thresholds'
  | 'settings:schedule';
export type DeviceStatus = 'ONLINE' | 'OFFLINE' | 'MAINTENANCE' | 'ERROR';
export type SyncStatus = 'SYNCED' | 'PENDING' | 'FAILED' | 'NEVER';
export type FarmStatus = 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'ADJUSTED' | 'REJECTED';
export type ImageSource = 'UPLOAD' | 'SAMPLE' | 'STATION';
export type CaptureTimeSource = 'CLIENT' | 'UPLOAD_TIME' | 'DEMO_OBSERVATION';
export type BoxSource = 'MODEL' | 'MANUAL';
export type TrapSessionStatus = 'ACTIVE' | 'CLOSED';
export type TrapSessionOrigin = 'FIELD' | 'DEMO_HISTORICAL';
export type AlertStatus = 'NEW' | 'ACKNOWLEDGED' | 'IN_PROGRESS' | 'RESOLVED';
export type AlertAction =
  | 'CREATED'
  | 'ACKNOWLEDGED'
  | 'ASSIGNED'
  | 'STATUS_CHANGED'
  | 'NOTE'
  | 'ATTACHMENT'
  | 'JOURNAL_LINKED'
  | 'UPDATED';
export type JournalType =
  | 'FIELD_INSPECTION'
  | 'PEST_INSPECTION'
  | 'TRAP_REPLACEMENT'
  | 'DEVICE_INSTALLATION'
  | 'DEVICE_MAINTENANCE'
  | 'PEST_CONTROL'
  | 'PESTICIDE_RECORD'
  | 'OTHER';
export type JournalOutcome = 'COMPLETED' | 'FOLLOW_UP' | 'NOT_COMPLETED';
export type MaintenanceType =
  'INSTALLATION' | 'CAMERA_CLEANING' | 'BATTERY' | 'FIRMWARE' | 'REPAIR' | 'INSPECTION';
export type MaintenanceResult = 'OK' | 'NEEDS_FOLLOW_UP';
export type CaptureFrequency = 'DAILY' | 'TWICE_DAILY' | 'EVERY_6H' | 'EVERY_12H';
export type ReportType =
  'OVERVIEW' | 'PEST_MONITORING' | 'STATION_ACTIVITY' | 'ALERTS' | 'JOURNALS';
export type NotificationKind = 'ALERT' | 'SYNC' | 'DETECTION' | 'JOURNAL' | 'SYSTEM';
export type ActivityKind =
  'SYNC' | 'DETECTION' | 'ALERT' | 'TRAP_REPLACEMENT' | 'JOURNAL' | 'MAINTENANCE' | 'SYSTEM';

export interface GeoPoint {
  lat: number;
  lng: number;
}

// ---------------------------------------------------------------- auth
export interface User {
  id: string;
  email: string;
  username: string;
  fullName: string;
  phone: string;
  roleCode: RoleCode;
  organization: string;
  title: string;
  status: string;
  avatarColor: string;
  farmIds: string[];
  createdAt: string;
  lastLoginAt: string | null;
}
export interface Role {
  id: string;
  code: RoleCode;
  name: string;
  description: string;
  permissions: Permission[];
}
export interface AuthSession {
  accessToken: string;
  expiresAt: string;
  remember: boolean;
  user: User;
  role: Role;
}
export interface LoginRequest {
  identifier: string;
  password: string;
  remember: boolean;
}

// ---------------------------------------------------------------- master data
export interface Farm {
  id: string;
  regionId: string;
  code: string;
  name: string;
  address: string;
  province: string;
  areaHa: number;
  crop: string;
  varieties: string[];
  ownerName: string;
  ownerPhone: string;
  status: FarmStatus;
  location: GeoPoint;
  imageRef: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}
export interface FarmSummary {
  farm: Farm;
  plotCount: number;
  stationCount: number;
  riskLevel: RiskLevel;
  openAlerts: number;
  latestTotalCount: number;
}
export interface Plot {
  id: string;
  farmId: string;
  code: string;
  name: string;
  areaHa: number;
  variety: string;
  plantingYear: number;
  treeCount: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}
export interface Station {
  id: string;
  code: string;
  name: string;
  farmId: string;
  plotId: string;
  deviceStatus: DeviceStatus;
  syncStatus: SyncStatus;
  location: GeoPoint;
  installedAt: string;
  lastCaptureAt: string | null;
  lastSyncAt: string | null;
  pendingImages: number;
  batteryPercent: number | null;
  signalLabel: string | null;
  currentTrapSessionId: string | null;
  note: string;
  createdAt: string;
  updatedAt: string;
}
export interface TrapSession {
  id: string;
  code: string;
  stationId: string;
  startedAt: string;
  endedAt: string | null;
  status: TrapSessionStatus;
  trapType: string;
  journalId: string | null;
  note: string;
  origin: TrapSessionOrigin;
}
export interface TrapSessionSummary {
  session: TrapSession;
  station: Station | null;
  recordCount: number;
  /** Số đếm của quan sát cuối cùng đã xác minh trong phiên (không phải số lớn nhất). */
  finalCount: number;
  peakLevel: RiskLevel;
  days: number;
}
export interface MonitoringRecord {
  id: string;
  stationId: string;
  farmId: string;
  plotId: string;
  trapSessionId: string;
  imageId: string;
  detectionId: string;
  capturedAt: string;
  capturedAtSource: CaptureTimeSource;
  syncedAt: string | null;
  uploadedAt: string;
  trapCount: number;
  newCount: number | null;
  riskLevel: RiskLevel;
  verification: VerificationStatus;
  verifiedAt: string | null;
  createdAt: string;
}
export interface CaptureImage {
  id: string;
  stationId: string;
  trapSessionId: string;
  source: ImageSource;
  imageRef: string;
  fileName: string;
  width: number;
  height: number;
  sizeBytes: number;
  contentType: string;
  capturedAt: string;
  capturedAtSource: CaptureTimeSource;
  syncedAt: string | null;
  uploadedAt: string;
  uploadedBy: string | null;
  createdAt: string;
  detectionId: string | null;
  verification: VerificationStatus | null;
}
export interface StationSnapshot {
  station: Station;
  farm: Farm | null;
  plot: Plot | null;
  currentSession: TrapSession | null;
  latestRecord: MonitoringRecord | null;
  latestImage: CaptureImage | null;
  latestCount: number;
  hasCurrentData: boolean;
  riskLevel: RiskLevel;
  syncedRecently: boolean;
}
export interface StationConfiguration {
  id: string;
  stationId: string;
  deviceCode: string;
  firmwareVersion: string | null;
  installPosition: string;
  poleHeightM: number | null;
  captureTimes: string[];
  captureFrequency: CaptureFrequency;
  flashEnabled: boolean;
  syncMethod: string;
  updatedAt: string;
}
export interface StationConfigurationUpdate {
  deviceCode: string;
  firmwareVersion: string | null;
  installPosition: string;
  poleHeightM: number | null;
  captureTimes: string[];
  captureFrequency: CaptureFrequency;
  flashEnabled: boolean;
  syncMethod: string;
}
export interface TrapSessionCreateRequest {
  startedAt?: string | null;
  trapType?: string;
  note?: string;
}
export interface TrapSessionCloseRequest {
  endedAt?: string | null;
  note?: string | null;
}

// ---------------------------------------------------------------- detection
export interface BoundingBox {
  id: string;
  /** Tọa độ chuẩn hóa 0..1 theo ảnh gốc đã xoay EXIF (width × height của CaptureImage). */
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  classId: number;
  confidence: number | null;
  source: BoxSource;
  rejected: boolean;
}
export interface BoundingBoxInput {
  id?: string | null;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string | null;
  confidence?: number | null;
  source: BoxSource;
  rejected: boolean;
}
export interface Detection {
  id: string;
  imageId: string;
  stationId: string;
  trapSessionId: string;
  modelName: string;
  modelVersion: string;
  modelSha256: string;
  mode: string;
  targetName: string;
  scientificName: string;
  boxes: BoundingBox[];
  /** Số đếm của mô hình (PENDING) hoặc số đã xác minh. */
  count: number;
  rawCount: number;
  verifiedCount: number | null;
  avgConfidence: number;
  processingMs: number;
  confidenceThreshold: number;
  iouThreshold: number;
  imageSize: number;
  inferenceDevice: string;
  verification: VerificationStatus;
  verifiedBy: string | null;
  verifiedAt: string | null;
  note: string;
  annotatedImageRef: string | null;
  processedAt: string;
  createdAt: string;
}
export interface AnalyzeImageResponse {
  image: CaptureImage;
  detection: Detection;
  duplicate: boolean;
  trapSession: TrapSession | null;
}
export interface DetectionItem {
  detection: Detection;
  image: CaptureImage;
  station: Station | null;
  record: MonitoringRecord | null;
}
export interface SampleImage {
  key: string;
  title: string;
  description: string;
  stationId: string | null;
  imageRef: string;
  fileName: string;
  width: number;
  height: number;
  sizeBytes: number;
  contentType: string;
  expectedCount: number | null;
}
export type ConfirmVerification = 'VERIFIED' | 'ADJUSTED' | 'REJECTED';
export interface SaveDetectionRequest {
  imageId: string;
  detectionId: string;
  boxes: BoundingBoxInput[];
  verification: ConfirmVerification;
  note: string;
}
export interface SaveDetectionResponse {
  record: MonitoringRecord | null;
  detection: Detection;
  alert: Alert | null;
  unchanged: boolean;
}

// ---------------------------------------------------------------- monitoring
export interface DashboardMetrics {
  regionCount: number;
  farmCount: number;
  plotCount: number;
  stationCount: number;
  syncedRecentlyCount: number;
  latestTotalCount: number;
  stationsWithData: number;
  stationsWithAlert: number;
  openAlerts: number;
  newAlerts: number;
  generatedAt: string;
}
/** Một kỳ của biểu đồ: key, label và giá trị theo id trạm (null = không có quan sát). */
export type TrendPoint = { key: string; label: string } & Record<string, string | number | null>;
export interface TrendSeries {
  id: string;
  code: string;
  name: string;
}
export interface TrendThreshold {
  level: RiskLevel;
  minCount: number;
  label: string;
}
export interface TrendData {
  points: TrendPoint[];
  series: TrendSeries[];
  thresholds: TrendThreshold[];
  thresholdsDemoDefault: boolean;
  note: string;
}
export interface MonitoringRow extends MonitoringRecord {
  stationCode: string;
  stationName: string;
  plotName: string;
  sessionCode: string;
  imageRef: string;
  avgConfidence: number;
}
export interface MonitoringStats {
  totalRecords: number;
  verifiedRecords: number;
  pendingRecords: number;
  currentTrapTotal: number;
  newInRange: number;
  sessionTotal: number;
  sessions: TrapSessionSummary[];
}
export interface Activity {
  id: string;
  kind: ActivityKind;
  title: string;
  description: string;
  stationId: string | null;
  farmId: string | null;
  link: string | null;
  actorName: string;
  createdAt: string;
}

// ---------------------------------------------------------------- alerts
export interface Attachment {
  id: string;
  name: string;
  url: string;
  dataUrl: string;
  contentType: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
}
export interface AlertHistoryEntry {
  id: string;
  at: string;
  byUserId: string | null;
  action: AlertAction;
  fromStatus: AlertStatus | null;
  toStatus: AlertStatus | null;
  message: string;
}
export interface Alert {
  id: string;
  code: string;
  level: RiskLevel;
  title: string;
  message: string;
  stationId: string;
  farmId: string;
  plotId: string;
  trapSessionId: string;
  recordId: string;
  detectionId: string;
  pestCount: number;
  thresholdLabel: string;
  thresholdMinCount: number;
  status: AlertStatus;
  assigneeId: string | null;
  acknowledgedAt: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
  attachments: Attachment[];
  history: AlertHistoryEntry[];
  journalIds: string[];
}
export interface AlertRow extends Alert {
  stationCode: string;
  stationName: string;
  farmName: string;
  plotName: string;
  assigneeName: string | null;
}
export interface AlertCounts {
  total: number;
  open: number;
  byStatus: Partial<Record<AlertStatus, number>>;
  byLevel: Partial<Record<RiskLevel, number>>;
}
export interface AlertDetail {
  alert: Alert;
  station: Station | null;
  farm: Farm | null;
  plot: Plot | null;
  record: MonitoringRecord | null;
  detection: Detection | null;
  image: CaptureImage | null;
  journals: Journal[];
  recentRecords: MonitoringRecord[];
}

// ---------------------------------------------------------------- journals / maintenance
export interface Journal {
  id: string;
  code: string;
  title: string;
  type: JournalType;
  farmId: string;
  plotId: string | null;
  stationId: string | null;
  performedAt: string;
  performedBy: string;
  createdBy: string;
  content: string;
  attachments: Attachment[];
  alertId: string | null;
  outcome: JournalOutcome;
  resultNote: string;
  trapSessionId: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface JournalRequest {
  title: string;
  type: JournalType;
  farmId: string;
  plotId: string | null;
  stationId: string | null;
  performedAt: string;
  performedBy: string;
  content: string;
  alertId: string | null;
  outcome: JournalOutcome;
  resultNote: string;
  attachments: [];
}
export interface MaintenanceRecord {
  id: string;
  stationId: string;
  type: MaintenanceType;
  title: string;
  description: string;
  performedAt: string;
  performedBy: string;
  result: MaintenanceResult;
  createdAt: string;
}
export interface MaintenanceRequest {
  stationId: string;
  type: MaintenanceType;
  title: string;
  description: string;
  performedAt: string;
  performedBy: string;
  result: MaintenanceResult;
}

// ---------------------------------------------------------------- reports
export interface ReportParams {
  type: ReportType;
  farmId: string | null;
  plotId: string | null;
  stationId: string | null;
  /** Ngày lịch YYYY-MM-DD (Asia/Ho_Chi_Minh). */
  from: string;
  to: string;
}
export interface ReportFile {
  fileName: string;
  contentType: string;
  downloadPath: string;
}
export interface Report {
  id: string;
  code: string;
  title: string;
  params: ReportParams;
  createdBy: string;
  createdAt: string;
  file: ReportFile | null;
}
export interface ReportColumn {
  key: string;
  label: string;
  align: 'left' | 'right' | 'center' | null;
}
export interface ReportKpi {
  label: string;
  value: string;
  hint: string | null;
}
export interface ReportData {
  report: Report;
  title: string;
  subtitle: string;
  params: ReportParams;
  scopeLabel: string;
  kpis: ReportKpi[];
  chart: {
    kind: 'line' | 'bar';
    xKey: string;
    series: { key: string; name: string }[];
    data: Record<string, string | number | null>[];
  } | null;
  table: { columns: ReportColumn[]; rows: Record<string, string | number | null>[] };
  insights: string[];
  disclaimer: string[];
  generatedAt: string;
}

// ---------------------------------------------------------------- settings / notifications
export interface AlertThresholdItem {
  level: RiskLevel;
  label: string;
  minCount: number;
  description: string;
}
export interface AppSettings {
  thresholds: AlertThresholdItem[];
  thresholdsDemoDefault: boolean;
  notifications: {
    inApp: boolean;
    emailSimulated: boolean;
    smsSimulated: boolean;
    minAlertLevel: RiskLevel;
    dailyDigest: boolean;
    digestTime: string;
  };
  schedule: {
    defaultCaptureTimes: string[];
    defaultFrequency: CaptureFrequency;
    trapReplacementDays: number;
    syncReminderHours: number;
  };
  updatedAt: string;
  updatedBy: string | null;
  demoHistoricalObservations: boolean;
}
export interface AppNotification {
  id: string;
  kind: NotificationKind;
  level: RiskLevel | null;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}
export interface UnreadCount {
  unread: number;
}
