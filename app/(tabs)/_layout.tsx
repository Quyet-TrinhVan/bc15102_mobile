/**
 * Thanh tab dưới: Tổng quan · Trạm · Nhận diện (giữa, nhấn mạnh) · Cảnh báo · Khác.
 */
import { Tabs } from 'expo-router/tabs';
import { Ellipsis, House, RadioTower, ScanSearch, TriangleAlert } from 'lucide-react-native';
import { Platform, StyleSheet, View } from 'react-native';

import { useAlertCounts } from '@/hooks/queries';
import { colors, shadow } from '@/theme/tokens';

export default function TabsLayout() {
  const counts = useAlertCounts();
  const open = counts.data?.open ?? 0;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: Platform.OS === 'ios' ? 88 : 68,
          paddingTop: 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Tổng quan',
          tabBarIcon: ({ color }) => <House size={24} color={color} />,
          tabBarButtonTestID: 'tab-dashboard',
        }}
      />
      <Tabs.Screen
        name="stations"
        options={{
          title: 'Trạm',
          tabBarIcon: ({ color }) => <RadioTower size={24} color={color} />,
          tabBarButtonTestID: 'tab-stations',
        }}
      />
      <Tabs.Screen
        name="detect"
        options={{
          title: 'Nhận diện',
          tabBarButtonTestID: 'tab-detect',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.center, focused && styles.centerFocused]}>
              <ScanSearch size={28} color="#fff" />
            </View>
          ),
          tabBarLabelStyle: { fontSize: 11, fontWeight: '700', color: colors.primary },
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: 'Cảnh báo',
          tabBarIcon: ({ color }) => <TriangleAlert size={24} color={color} />,
          tabBarBadge: open > 0 ? open : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger, fontSize: 10 },
          tabBarButtonTestID: 'tab-alerts',
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'Khác',
          tabBarIcon: ({ color }) => <Ellipsis size={24} color={color} />,
          tabBarButtonTestID: 'tab-more',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  center: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
    borderWidth: 4,
    borderColor: colors.surface,
    ...shadow.raised,
  },
  centerFocused: { backgroundColor: colors.primaryDark },
});
