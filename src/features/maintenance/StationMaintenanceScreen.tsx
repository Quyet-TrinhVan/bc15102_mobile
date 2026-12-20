import { Stack, useLocalSearchParams } from 'expo-router';

import { AppScreen } from '@/components/layout/AppScreen';
import { useMaintenance, useStation } from '@/hooks/queries';

import { MaintenanceList } from './MaintenanceList';

export default function StationMaintenanceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const station = useStation(id);
  const q = useMaintenance(id);
  return (
    <>
      <Stack.Screen options={{ title: `Bảo trì ${station.data?.station.code ?? ''}` }} />
      <AppScreen refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
        {id ? <MaintenanceList stationId={id} /> : null}
      </AppScreen>
    </>
  );
}
