import { useMutation } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Download, Share2, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { ErrorState, InlineError, LoadingState } from '@/components/feedback/states';
import { AppButton, AppCard, AppText, InfoRow, Row } from '@/components/ui/primitives';
import { useAuth } from '@/features/auth/AuthProvider';
import { useInvalidate, useReport } from '@/hooks/queries';
import { reportApi } from '@/services/api/endpoints';
import { downloadReportCsv, shareFile, type DownloadedReport } from '@/services/files/reportFiles';
import { colors, spacing } from '@/theme/tokens';
import { formatBytes } from '@/utils/image';

import { ReportView } from './ReportView';

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useAuth();
  const q = useReport(id);
  const invalidate = useInvalidate();
  const [file, setFile] = useState<DownloadedReport | null>(null);
  const download = useMutation({
    mutationFn: () =>
      downloadReportCsv(
        id!,
        q.data?.report.file?.fileName ?? `bao-cao-${q.data?.report.code ?? id}.csv`,
      ),
    onSuccess: setFile,
  });
  const share = useMutation({
    mutationFn: (uri: string) => shareFile(uri, q.data?.title ?? 'Báo cáo AgriGuard'),
  });
  const remove = useMutation({
    mutationFn: () => reportApi.remove(id!),
    onSuccess: async () => {
      await invalidate('reports');
      router.back();
    },
  });

  if (q.isPending) return <LoadingState />;
  if (q.error || !q.data)
    return (
      <AppScreen>
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </AppScreen>
    );
  const r = q.data.report;

  return (
    <>
      <Stack.Screen options={{ title: r.code }} />
      <AppScreen
        refreshing={q.isRefetching}
        onRefresh={() => void q.refetch()}
        testID="report-detail"
      >
        <AppCard style={{ gap: spacing.sm }}>
          <InfoRow label="Tệp CSV" value={r.file?.fileName ?? 'Chưa có tệp'} />
          {file ? (
            <>
              <InfoRow label="Đã tải" value={`${file.fileName} · ${formatBytes(file.sizeBytes)}`} />
              <InfoRow
                label="Mã hóa"
                value={file.bom ? 'UTF-8 có BOM (mở được bằng Excel)' : 'UTF-8'}
              />
            </>
          ) : null}
          <Row>
            <AppButton
              title={file ? 'Tải lại' : 'Tải CSV'}
              icon={Download}
              variant={file ? 'outline' : 'primary'}
              style={{ flex: 1 }}
              disabled={!r.file}
              loading={download.isPending}
              onPress={() => download.mutate()}
              testID="report-download"
            />
            <AppButton
              title="Chia sẻ / Lưu"
              icon={Share2}
              style={{ flex: 1 }}
              disabled={!file}
              loading={share.isPending}
              onPress={() => file && share.mutate(file.uri)}
              testID="report-share"
            />
          </Row>
          <AppText variant="caption">
            Tệp được tải bằng phiên đăng nhập hiện tại và lưu tạm trên thiết bị; dùng “Chia sẻ /
            Lưu” để lưu vào Tệp hoặc gửi qua ứng dụng khác.
          </AppText>
          <InlineError error={download.error ?? share.error} />
        </AppCard>
        <ReportView data={q.data} />
        {can('report:export') ? (
          <AppButton
            title="Xóa báo cáo"
            icon={Trash2}
            variant="ghost"
            loading={remove.isPending}
            onPress={() =>
              Alert.alert(
                'Xóa báo cáo?',
                `${r.code} sẽ bị xóa cho mọi người dùng (Web và Mobile).`,
                [
                  { text: 'Hủy', style: 'cancel' },
                  { text: 'Xóa', style: 'destructive', onPress: () => remove.mutate() },
                ],
              )
            }
          />
        ) : null}
        <InlineError error={remove.error} />
        <AppText variant="caption" color={colors.textMuted} style={{ textAlign: 'center' }}>
          Báo cáo do máy chủ dựng; ứng dụng không tạo PDF/XLSX.
        </AppText>
      </AppScreen>
    </>
  );
}
