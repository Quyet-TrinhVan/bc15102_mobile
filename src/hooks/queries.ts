/**
 * Hook server-state (TanStack Query). Mọi key bắt đầu bằng accountId (cache isolation).
 * Không có dữ liệu giả khi API lỗi: màn hình hiển thị lỗi / dữ liệu tải trước đó (đánh dấu cũ).
 */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { useAccountId, useAuth } from '@/features/auth/AuthProvider';
import {
  alertApi,
  detectionApi,
  farmApi,
  journalApi,
  monitoringApi,
  notificationApi,
  reportApi,
  settingsApi,
  stationApi,
  userApi,
  type MonitoringFilter,
} from '@/services/api/endpoints';
import { moduleKey, qk, type Module } from '@/services/queryKeys';
import type { AlertStatus, JournalType, RiskLevel, VerificationStatus } from '@/types/api';

const useEnabled = () => useAuth().status === 'signedIn';

export function useInvalidate() {
  const client = useQueryClient();
  const account = useAccountId();
  return useCallback(
    (...modules: Module[]) =>
      Promise.all(
        modules.map((m) => client.invalidateQueries({ queryKey: moduleKey(account, m) })),
      ),
    [client, account],
  );
}

/** Sau xác nhận nhận diện: dashboard, trạm, giám sát, cảnh báo, thông báo, lịch sử nhận diện. */
export const AFTER_DETECTION: Module[] = [
  'dashboard',
  'stations',
  'trap-sessions',
  'station-images',
  'monitoring',
  'alerts',
  'notifications',
  'detections',
  'activities',
  'farms',
];

export function useDashboardMetrics(farmId?: string) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'dashboard', 'summary', { farmId }),
    queryFn: () => monitoringApi.summary(farmId),
    enabled: useEnabled(),
  });
}

export function useActivities(farmId?: string, limit = 8) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'activities', { farmId, limit }),
    queryFn: () => monitoringApi.activities({ farmId, limit }),
    enabled: useEnabled(),
  });
}

export function useFarms(search?: string) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'farms', 'list', { search }),
    queryFn: () => farmApi.list({ search }),
    enabled: useEnabled(),
  });
}

export function useFarm(id: string | undefined) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'farms', 'detail', id),
    queryFn: () => farmApi.get(id!),
    enabled: useEnabled() && !!id,
  });
}

export function usePlots(farmId?: string) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'plots', 'list', { farmId }),
    queryFn: () => farmApi.plots(farmId),
    enabled: useEnabled(),
  });
}

export function usePlot(id: string | undefined) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'plots', 'detail', id),
    queryFn: () => farmApi.plot(id!),
    enabled: useEnabled() && !!id,
  });
}

export function useStations(filter?: {
  search?: string;
  farmId?: string;
  plotId?: string;
  riskLevel?: RiskLevel;
}) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'stations', 'list', filter),
    queryFn: () => stationApi.list(filter),
    enabled: useEnabled(),
  });
}

export function useStation(id: string | undefined) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'stations', 'detail', id),
    queryFn: () => stationApi.get(id!),
    enabled: useEnabled() && !!id,
  });
}

export function useStationConfig(id: string | undefined) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'station-config', id),
    queryFn: () => stationApi.configuration(id!),
    enabled: useEnabled() && !!id,
  });
}

export function useTrapSessions(stationId: string | undefined) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'trap-sessions', stationId),
    queryFn: () => stationApi.trapSessions(stationId!),
    enabled: useEnabled() && !!stationId,
  });
}

export function useStationImages(stationId: string | undefined, limit = 12) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'station-images', stationId, { limit }),
    queryFn: () => stationApi.images(stationId!, { limit }),
    enabled: useEnabled() && !!stationId,
  });
}

export function useMaintenance(stationId: string | undefined) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'maintenance', stationId),
    queryFn: () => stationApi.maintenance(stationId!),
    enabled: useEnabled() && !!stationId,
  });
}

export function useSamples() {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'samples'),
    queryFn: () => detectionApi.samples(),
    enabled: useEnabled(),
    // URL ký có hạn (~15 phút): làm mới trước khi hết hạn.
    staleTime: 5 * 60_000,
  });
}

export function useDetections(filter: {
  farmId?: string;
  stationId?: string;
  verification?: VerificationStatus | 'ALL';
  from?: string;
  to?: string;
  limit?: number;
}) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'detections', 'list', filter),
    queryFn: () => detectionApi.list(filter),
    enabled: useEnabled(),
  });
}

export function useDetection(id: string | undefined) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'detections', 'detail', id),
    queryFn: () => detectionApi.get(id!),
    enabled: useEnabled() && !!id,
  });
}

export function useTrend(q: {
  farmId?: string;
  stationIds?: string[];
  from?: string;
  to?: string;
  metric?: 'trap' | 'new';
}) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'monitoring', 'trend', q),
    queryFn: () => monitoringApi.trend({ granularity: 'day', metric: q.metric ?? 'trap', ...q }),
    enabled: useEnabled(),
  });
}

export function useMonitoringRecords(filter: MonitoringFilter, enabled = true) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'monitoring', 'records', filter),
    queryFn: () => monitoringApi.records(filter),
    enabled: useEnabled() && enabled,
  });
}

export function useMonitoringStats(filter: MonitoringFilter) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'monitoring', 'stats', filter),
    queryFn: () => monitoringApi.stats(filter),
    enabled: useEnabled(),
  });
}

export function useAlerts(filter: {
  level?: RiskLevel;
  status?: AlertStatus;
  stationId?: string;
  farmId?: string;
  search?: string;
}) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'alerts', 'list', filter),
    queryFn: () => alertApi.list(filter),
    enabled: useEnabled(),
  });
}

export function useAlertCounts(farmId?: string) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'alerts', 'counts', { farmId }),
    queryFn: () => alertApi.counts(farmId),
    enabled: useEnabled(),
  });
}

export function useAlert(id: string | undefined) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'alerts', 'detail', id),
    queryFn: () => alertApi.get(id!),
    enabled: useEnabled() && !!id,
  });
}

export function useUsers(enabled = true) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'users'),
    queryFn: () => userApi.list(),
    enabled: useEnabled() && enabled,
    staleTime: 10 * 60_000,
  });
}

export function useJournals(filter: {
  type?: JournalType;
  stationId?: string;
  farmId?: string;
  search?: string;
  alertId?: string;
}) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'journals', 'list', filter),
    queryFn: () => journalApi.list(filter),
    enabled: useEnabled(),
  });
}

export function useJournal(id: string | undefined) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'journals', 'detail', id),
    queryFn: () => journalApi.get(id!),
    enabled: useEnabled() && !!id,
  });
}

export function useReports() {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'reports', 'list'),
    queryFn: () => reportApi.list(),
    enabled: useEnabled(),
  });
}

export function useReport(id: string | undefined) {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'reports', 'detail', id),
    queryFn: () => reportApi.get(id!),
    enabled: useEnabled() && !!id,
  });
}

export function useSettings() {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'settings'),
    queryFn: () => settingsApi.get(),
    enabled: useEnabled(),
  });
}

export function useNotifications() {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'notifications', 'list'),
    queryFn: () => notificationApi.list(),
    enabled: useEnabled(),
  });
}

export function useUnreadCount() {
  const a = useAccountId();
  return useQuery({
    queryKey: qk(a, 'notifications', 'unread'),
    queryFn: () => notificationApi.unreadCount(),
    enabled: useEnabled(),
    refetchInterval: 60_000,
  });
}
