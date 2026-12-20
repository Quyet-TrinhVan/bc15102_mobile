/** Tạo báo cáo: chọn loại/phạm vi/khoảng ngày → xem trước (POST /reports/preview) → tạo (POST /reports, CSV). */
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Eye, FileCheck } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { NoPermission } from '@/components/feedback/PermissionGuard';
import { InlineError } from '@/components/feedback/states';
import { AppDateTimeField, AppSelect } from '@/components/ui/forms';
import { AppButton, AppCard, AppText, Row } from '@/components/ui/primitives';
import { REPORT_TYPE_META, REPORT_TYPES } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { useFarms, useInvalidate, useStations } from '@/hooks/queries';
import { reportApi } from '@/services/api/endpoints';
import type { ReportParams, ReportType } from '@/types/api';
import { spacing } from '@/theme/tokens';
import { fromVnParts, lastNDays, todayVN, toVnDateKey } from '@/utils/date';

import { ReportView } from './ReportView';

const keyToDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return fromVnParts({ year: y!, month: m!, day: d!, hour: 12 });
};

export default function ReportFormScreen() {
  const { can } = useAuth();
  const farms = useFarms();
  const [type, setType] = useState<ReportType>('PEST_MONITORING');
  const [farmId, setFarmId] = useState<string | null>(null);
  const [stationId, setStationId] = useState<string | null>(null);
  const [range, setRange] = useState(() => lastNDays(30));
  const stations = useStations({ farmId: farmId ?? undefined });
  const invalidate = useInvalidate();
  const inFlight = useRef(false);
  const params: ReportParams = {
    type,
    farmId,
    plotId: null,
    stationId,
    from: range.from,
    to: range.to,
  };

  const preview = useMutation({ mutationFn: () => reportApi.preview(params) });
  const generate = useMutation({
    mutationFn: () => reportApi.generate(params),
    onSuccess: async (data) => {
      await invalidate('reports');
      router.replace(`/reports/${data.report.id}`);
    },
    onSettled: () => (inFlight.current = false),
  });

  if (!can('report:export')) return <NoPermission action="tạo báo cáo" />;
  const rangeError = range.from > range.to ? 'Ngày bắt đầu phải trước ngày kết thúc.' : null;

  return (
    <AppScreen
      footer={
        <Row>
          <AppButton
            title="Xem trước"
            icon={Eye}
            variant="outline"
            style={{ flex: 1 }}
            disabled={!!rangeError}
            loading={preview.isPending}
            onPress={() => preview.mutate()}
            testID="report-preview"
          />
          <AppButton
            title="Tạo báo cáo"
            icon={FileCheck}
            style={{ flex: 1 }}
            disabled={!!rangeError}
            loading={generate.isPending}
            onPress={() => {
              if (inFlight.current) return;
              inFlight.current = true;
              generate.mutate();
            }}
            testID="report-generate"
          />
        </Row>
      }
    >
      <AppCard>
        <AppSelect<ReportType>
          label="Loại báo cáo"
          value={type}
          onChange={(v) => v && setType(v)}
          options={REPORT_TYPES.map((t) => ({
            value: t,
            label: REPORT_TYPE_META[t].label,
            description: REPORT_TYPE_META[t].description,
          }))}
          testID="report-type"
        />
        <AppSelect
          value={farmId}
          onChange={(v) => {
            setFarmId(v);
            setStationId(null);
          }}
          allowClear
          label="Vùng trồng"
          placeholder="Tất cả vùng trồng"
          options={(farms.data ?? []).map((f) => ({ value: f.farm.id, label: f.farm.name }))}
        />
        <AppSelect
          value={stationId}
          onChange={setStationId}
          allowClear
          label="Trạm"
          placeholder="Tất cả trạm"
          options={(stations.data ?? []).map((s) => ({
            value: s.station.id,
            label: `${s.station.code} · ${s.station.name}`,
          }))}
        />
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <AppDateTimeField
              label="Từ ngày"
              mode="date"
              value={keyToDate(range.from)}
              maximumDate={keyToDate(todayVN())}
              onChange={(d) => setRange((r) => ({ ...r, from: toVnDateKey(d) }))}
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppDateTimeField
              label="Đến ngày"
              mode="date"
              value={keyToDate(range.to)}
              maximumDate={keyToDate(todayVN())}
              onChange={(d) => setRange((r) => ({ ...r, to: toVnDateKey(d) }))}
              error={rangeError}
            />
          </View>
        </Row>
        <AppText variant="caption">
          {REPORT_TYPE_META[type].description} Báo cáo xuất định dạng CSV (UTF-8).
        </AppText>
      </AppCard>
      <InlineError error={preview.error ?? generate.error} />
      {preview.data ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="label">Xem trước (chưa lưu)</AppText>
          <ReportView data={preview.data} />
        </View>
      ) : null}
    </AppScreen>
  );
}
