/**
 * Typed services ánh xạ 1-1 sang endpoint THỰC TẾ của backend (OpenAPI, xem docs/API_INVENTORY.md).
 * Không có endpoint suy đoán; thao tác backend không hỗ trợ không có hàm ở đây.
 */
import { env } from '@/config/env';
import type {
  Activity,
  Alert,
  AlertCounts,
  AlertDetail,
  AlertRow,
  AlertStatus,
  AnalyzeImageResponse,
  AppNotification,
  AppSettings,
  Attachment,
  AuthSession,
  CaptureImage,
  DashboardMetrics,
  DetectionItem,
  FarmSummary,
  Journal,
  JournalRequest,
  JournalType,
  LoginRequest,
  MaintenanceRecord,
  MaintenanceRequest,
  MonitoringRow,
  MonitoringStats,
  Plot,
  Report,
  ReportData,
  ReportParams,
  RiskLevel,
  SampleImage,
  SaveDetectionRequest,
  SaveDetectionResponse,
  StationConfiguration,
  StationConfigurationUpdate,
  StationSnapshot,
  TrapSession,
  TrapSessionCloseRequest,
  TrapSessionCreateRequest,
  TrapSessionSummary,
  TrendData,
  UnreadCount,
  User,
  VerificationStatus,
  DeviceStatus,
} from '@/types/api';

import { api, httpUpload } from './client';

/** Tệp cục bộ để gửi multipart (URI native — không dùng Blob/File của trình duyệt). */
export interface UploadFile {
  uri: string;
  name: string;
  mimeType: 'image/jpeg' | 'image/png';
}

/** FormData part cho tệp native: React Native đọc { uri, name, type } và stream nội dung từ đĩa. */
export function appendFile(form: FormData, field: string, file: UploadFile): void {
  form.append(field, { uri: file.uri, name: file.name, type: file.mimeType } as unknown as Blob);
}

export type AnalyzeInput =
  | { stationId: string; capturedAt?: string; source: 'UPLOAD'; file: UploadFile }
  | { stationId: string; capturedAt?: string; source: 'SAMPLE'; sampleId: string };

/** Trường văn bản của POST /detections/analyze (không gồm tệp). */
export function analyzeFields(input: AnalyzeInput): Record<string, string> {
  const fields: Record<string, string> = { stationId: input.stationId };
  if (input.capturedAt) fields.capturedAt = input.capturedAt;
  fields.source = input.source;
  if (input.source === 'SAMPLE') fields.sampleId = input.sampleId;
  return fields;
}

/** Multipart của POST /detections/analyze: stationId, capturedAt?, source, file | sampleId. */
export function buildAnalyzeForm(input: AnalyzeInput): FormData {
  const form = new FormData();
  form.append('stationId', input.stationId);
  if (input.capturedAt) form.append('capturedAt', input.capturedAt);
  form.append('source', input.source);
  if (input.source === 'UPLOAD') appendFile(form, 'file', input.file);
  else form.append('sampleId', input.sampleId);
  return form;
}

export interface DateRange {
  from?: string;
  to?: string;
}

export interface MonitoringFilter extends DateRange {
  farmId?: string;
  plotId?: string;
  stationId?: string;
  trapSessionId?: string;
  verification?: VerificationStatus;
  riskLevel?: RiskLevel;
}

export const authApi = {
  login: (payload: LoginRequest) =>
    api.post<AuthSession>('/auth/login', payload, { anonymous: true }),
  me: () => api.get<Omit<AuthSession, 'accessToken'> & { accessToken?: string }>('/auth/me'),
  logout: () => api.post<void>('/auth/logout', undefined, { timeoutMs: 8_000 }),
};

export const userApi = {
  list: () => api.get<User[]>('/users'),
};

export const farmApi = {
  list: (filter?: { search?: string }) =>
    api.get<FarmSummary[]>('/farms', { search: filter?.search }),
  get: (id: string) => api.get<FarmSummary>(`/farms/${id}`),
  plots: (farmId?: string) => api.get<Plot[]>('/plots', { farmId }),
  plot: (id: string) => api.get<Plot>(`/plots/${id}`),
};

export const stationApi = {
  list: (filter?: {
    search?: string;
    farmId?: string;
    plotId?: string;
    deviceStatus?: DeviceStatus;
    riskLevel?: RiskLevel;
  }) => api.get<StationSnapshot[]>('/stations', { ...filter }),
  get: (id: string) => api.get<StationSnapshot>(`/stations/${id}`),
  configuration: (id: string) => api.get<StationConfiguration>(`/stations/${id}/configuration`),
  updateConfiguration: (id: string, input: StationConfigurationUpdate) =>
    api.put<StationConfiguration>(`/stations/${id}/configuration`, input),
  trapSessions: (id: string) => api.get<TrapSessionSummary[]>(`/stations/${id}/trap-sessions`),
  startTrapSession: (id: string, input: TrapSessionCreateRequest) =>
    api.post<TrapSession>(`/stations/${id}/trap-sessions`, input),
  closeTrapSession: (sessionId: string, input: TrapSessionCloseRequest) =>
    api.post<TrapSession>(`/trap-sessions/${sessionId}/close`, input),
  images: (id: string, filter?: DateRange & { trapSessionId?: string; limit?: number }) =>
    api.get<CaptureImage[]>(`/stations/${id}/images`, { ...filter }),
  maintenance: (id: string) => api.get<MaintenanceRecord[]>(`/stations/${id}/maintenance`),
  addMaintenance: (input: MaintenanceRequest) =>
    api.post<MaintenanceRecord>(`/stations/${input.stationId}/maintenance`, input),
  deleteMaintenance: (recordId: string) => api.del(`/maintenance/${recordId}`),
};

export const detectionApi = {
  samples: () => api.get<SampleImage[]>('/detections/samples'),
  analyze: (input: AnalyzeInput, signal?: AbortSignal) =>
    input.source === 'UPLOAD'
      ? httpUpload<AnalyzeImageResponse>('/detections/analyze', {
          uri: input.file.uri,
          mimeType: input.file.mimeType,
          fieldName: 'file',
          parameters: analyzeFields(input),
          timeoutMs: env.inferenceTimeoutMs,
        })
      : api.post<AnalyzeImageResponse>('/detections/analyze', buildAnalyzeForm(input), {
          signal,
          timeoutMs: env.inferenceTimeoutMs,
        }),
  confirm: (payload: SaveDetectionRequest) =>
    api.post<SaveDetectionResponse>(`/detections/${payload.detectionId}/confirm`, payload),
  discard: (id: string) => api.del(`/detections/${id}`),
  get: (id: string) => api.get<DetectionItem>(`/detections/${id}`),
  list: (
    filter?: DateRange & {
      farmId?: string;
      stationId?: string;
      trapSessionId?: string;
      verification?: VerificationStatus | 'ALL';
      limit?: number;
    },
  ) =>
    api.get<DetectionItem[]>('/detections', {
      ...filter,
      // backend: verification bỏ trống = VERIFIED+ADJUSTED+REJECTED (không gồm PENDING); "ALL" giống vậy.
      verification: filter?.verification === 'ALL' ? undefined : filter?.verification,
    }),
};

export const monitoringApi = {
  summary: (farmId?: string) => api.get<DashboardMetrics>('/monitoring/summary', { farmId }),
  trend: (
    q: DateRange & {
      granularity?: 'day' | 'week' | 'month';
      metric?: 'trap' | 'new';
      farmId?: string;
      plotId?: string;
      stationIds?: string[];
    },
  ) => api.get<TrendData>('/monitoring/trend', { ...q }),
  records: (filter: MonitoringFilter) =>
    api.get<MonitoringRow[]>('/monitoring/records', { ...filter }),
  stats: (filter: MonitoringFilter) => api.get<MonitoringStats>('/monitoring/stats', { ...filter }),
  activities: (params?: { farmId?: string; limit?: number }) =>
    api.get<Activity[]>('/activities', { ...params }),
};

export const alertApi = {
  list: (
    filter?: DateRange & {
      search?: string;
      farmId?: string;
      stationId?: string;
      level?: RiskLevel;
      status?: AlertStatus;
      assigneeId?: string;
    },
  ) => api.get<AlertRow[]>('/alerts', { ...filter }),
  counts: (farmId?: string) => api.get<AlertCounts>('/alerts/counts', { farmId }),
  get: (id: string) => api.get<AlertDetail>(`/alerts/${id}`),
  acknowledge: (id: string) => api.post<Alert>(`/alerts/${id}/acknowledge`),
  assign: (id: string, userId: string) => api.post<Alert>(`/alerts/${id}/assign`, { userId }),
  updateStatus: (id: string, status: AlertStatus, note?: string) =>
    api.post<Alert>(`/alerts/${id}/status`, { status, note: note?.trim() ? note.trim() : null }),
  addNote: (id: string, note: string) => api.post<Alert>(`/alerts/${id}/notes`, { note }),
  addAttachment: (id: string, file: UploadFile) =>
    httpUpload<Alert>(`/alerts/${id}/attachments`, { uri: file.uri, mimeType: file.mimeType }),
};

export const journalApi = {
  list: (
    filter?: DateRange & {
      search?: string;
      farmId?: string;
      stationId?: string;
      type?: JournalType;
      alertId?: string;
    },
  ) => api.get<Journal[]>('/journals', { ...filter }),
  get: (id: string) => api.get<Journal>(`/journals/${id}`),
  // Ảnh đính kèm được quản lý riêng (multipart, JRN-06/07): payload luôn gửi attachments: [].
  create: (input: JournalRequest) => api.post<Journal>('/journals', input),
  update: (id: string, input: JournalRequest) => api.put<Journal>(`/journals/${id}`, input),
  remove: (id: string) => api.del(`/journals/${id}`),
  addAttachment: (id: string, file: UploadFile) =>
    httpUpload<Attachment>(`/journals/${id}/attachments`, {
      uri: file.uri,
      mimeType: file.mimeType,
    }),
  removeAttachment: (id: string, attachmentId: string) =>
    api.del(`/journals/${id}/attachments/${attachmentId}`),
};

export const reportApi = {
  list: () => api.get<Report[]>('/reports'),
  preview: (params: ReportParams) => api.post<ReportData>('/reports/preview', params),
  generate: (params: ReportParams) => api.post<ReportData>('/reports', params),
  get: (id: string) => api.get<ReportData>(`/reports/${id}`),
  remove: (id: string) => api.del(`/reports/${id}`),
  download: (id: string) => api.binary(`/reports/${id}/download`),
};

export const settingsApi = {
  get: () => api.get<AppSettings>('/settings'),
};

export const notificationApi = {
  list: () => api.get<AppNotification[]>('/notifications'),
  unreadCount: () => api.get<UnreadCount>('/notifications/unread-count'),
  markRead: (id: string) => api.post<void>(`/notifications/${id}/read`),
  markAllRead: () => api.post<void>('/notifications/read-all'),
};
