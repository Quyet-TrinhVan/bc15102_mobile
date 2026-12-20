/**
 * TanStack Query cho React Native: làm mới khi app trở lại foreground (AppState) và khi có mạng
 * trở lại (NetInfo). Không retry mutation; query chỉ retry lỗi mạng/5xx tạm thời, không retry 4xx.
 */
import NetInfo from '@react-native-community/netinfo';
import { QueryClient, focusManager, onlineManager } from '@tanstack/react-query';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { ApiError } from './api/errors';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 10 * 60_000,
        retry: (failureCount, error) => {
          if (error instanceof ApiError) {
            if (['NETWORK', 'TIMEOUT', 'UNAVAILABLE', 'SERVER'].includes(error.kind)) {
              return failureCount < 1;
            }
            return false;
          }
          return failureCount < 1;
        },
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
      },
      mutations: { retry: false },
    },
  });
}

let wired = false;
/** Gắn AppState/NetInfo vào focusManager/onlineManager (một lần). */
export function wireReactNativeManagers(): () => void {
  if (wired) return () => undefined;
  wired = true;
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      setOnline(state.isConnected !== false);
    }),
  );
  const sub = AppState.addEventListener('change', (status: AppStateStatus) => {
    if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
  });
  return () => {
    sub.remove();
    wired = false;
  };
}
