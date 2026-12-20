/**
 * Root layout: providers (SafeArea, TanStack Query, Auth) và điều hướng có bảo vệ.
 * - Chưa đăng nhập: chỉ truy cập (auth)/login.
 * - Đã đăng nhập: tabs + các màn hình chi tiết (stack, hỗ trợ vuốt quay lại iOS / nút Back Android).
 */
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrandSplash, UnreachableScreen } from '@/components/layout/BootScreens';
import { RouteError } from '@/components/feedback/RouteError';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { createQueryClient, wireReactNativeManagers } from '@/services/queryClient';
import { colors } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync();

export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <RouteError {...props} />;
}

export default function RootLayout() {
  const [client] = useState(createQueryClient);
  useEffect(() => wireReactNativeManagers(), []);
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={client}>
        <AuthProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

/** Mọi màn hình nghiệp vụ (ngoài tabs) — chỉ truy cập được khi đã đăng nhập. */
const PROTECTED_ROUTES: [string, string][] = [
  ['detections/index', 'Lịch sử nhận diện'],
  ['detections/[id]', 'Kết quả nhận diện'],
  ['farms/index', 'Vùng trồng'],
  ['farms/[id]', 'Chi tiết vùng trồng'],
  ['plots/[id]', 'Chi tiết lô trồng'],
  ['stations/[id]/index', 'Chi tiết trạm'],
  ['stations/[id]/config', 'Cấu hình trạm'],
  ['stations/[id]/sessions', 'Phiên bẫy'],
  ['stations/[id]/maintenance', 'Bảo trì thiết bị'],
  ['monitoring/index', 'Giám sát dịch hại'],
  ['monitoring/session/[id]', 'Chi tiết phiên bẫy'],
  ['alerts/[id]', 'Chi tiết cảnh báo'],
  ['journals/index', 'Nhật ký canh tác'],
  ['journals/[id]', 'Chi tiết nhật ký'],
  ['journals/form', 'Nhật ký'],
  ['maintenance/index', 'Bảo trì thiết bị'],
  ['maintenance/new', 'Ghi nhận bảo trì'],
  ['reports/index', 'Báo cáo'],
  ['reports/new', 'Tạo báo cáo'],
  ['reports/[id]', 'Chi tiết báo cáo'],
  ['notifications/index', 'Thông báo'],
  ['settings/index', 'Cài đặt'],
  ['settings/account', 'Tài khoản'],
];

function RootNavigator() {
  const { status } = useAuth();
  useEffect(() => {
    if (status !== 'restoring') SplashScreen.hide();
  }, [status]);

  if (status === 'restoring') return <BrandSplash />;
  if (status === 'unreachable') return <UnreachableScreen />;

  const signedIn = status === 'signedIn';
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text, fontWeight: '600' },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
      }}
    >
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Trở lại' }} />
        {PROTECTED_ROUTES.map(([name, title]) => (
          <Stack.Screen key={name} name={name} options={{ title }} />
        ))}
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)/login" options={{ headerShown: false, animation: 'fade' }} />
      </Stack.Protected>
    </Stack>
  );
}
