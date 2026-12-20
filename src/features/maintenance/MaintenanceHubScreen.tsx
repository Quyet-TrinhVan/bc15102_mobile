import { useState } from 'react';

import { AppScreen } from '@/components/layout/AppScreen';
import { AppSelect } from '@/components/ui/forms';
import { AppText } from '@/components/ui/primitives';
import { useStations } from '@/hooks/queries';

import { MaintenanceList } from './MaintenanceList';

export default function MaintenanceHubScreen() {
  const stations = useStations();
  const [stationId, setStationId] = useState<string | null>(null);
  const sid = stationId ?? stations.data?.[0]?.station.id ?? null;
  return (
    <AppScreen>
      <AppSelect
        label="Trạm giám sát"
        value={sid}
        onChange={setStationId}
        options={(stations.data ?? []).map((s) => ({
          value: s.station.id,
          label: `${s.station.code} · ${s.station.name}`,
        }))}
        placeholder={stations.isPending ? 'Đang tải…' : 'Chọn trạm'}
        testID="maintenance-station"
      />
      {sid ? (
        <MaintenanceList stationId={sid} />
      ) : (
        <AppText variant="caption">Chưa có trạm.</AppText>
      )}
    </AppScreen>
  );
}
