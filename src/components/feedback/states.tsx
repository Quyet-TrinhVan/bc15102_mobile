/** Trạng thái tải / lỗi / rỗng / ngoại tuyến. Lỗi hiển thị tiếng Việt + mã yêu cầu (nếu có), không stack trace. */
import NetInfo from '@react-native-community/netinfo';
import { Inbox, Lock, RefreshCw, ServerCrash, WifiOff, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, StyleSheet, View, type ViewStyle } from 'react-native';

import { ApiError, errorMessage } from '@/services/api/errors';
import { colors, radius, spacing } from '@/theme/tokens';

import { AppButton, AppText } from '../ui/primitives';

export function LoadingState({ label = 'Đang tải dữ liệu…' }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} size="large" />
      <AppText variant="caption" style={{ marginTop: spacing.md }}>
        {label}
      </AppText>
    </View>
  );
}

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <View style={styles.center} testID="empty-state">
      <View style={styles.iconCircle}>
        <Icon size={28} color={colors.primary} />
      </View>
      <AppText variant="subheading" style={styles.textCenter}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="caption" style={[styles.textCenter, { marginTop: spacing.xs }]}>
          {description}
        </AppText>
      ) : null}
      {action ? <View style={{ marginTop: spacing.lg }}>{action}</View> : null}
    </View>
  );
}

export function ErrorState({
  error,
  onRetry,
  compact,
}: {
  error: unknown;
  onRetry?: () => void;
  compact?: boolean;
}) {
  const api = error instanceof ApiError ? error : null;
  const forbidden = api?.kind === 'FORBIDDEN';
  const network = api?.kind === 'NETWORK' || api?.kind === 'TIMEOUT';
  const Icon = forbidden ? Lock : network ? WifiOff : ServerCrash;
  const title = forbidden
    ? 'Không có quyền truy cập'
    : network
      ? 'Không kết nối được máy chủ'
      : 'Không tải được dữ liệu';
  return (
    <View style={[styles.center, compact && { paddingVertical: spacing.lg }]} testID="error-state">
      <View style={[styles.iconCircle, { backgroundColor: colors.dangerSoft }]}>
        <Icon size={26} color={colors.danger} />
      </View>
      <AppText variant="subheading" style={styles.textCenter}>
        {title}
      </AppText>
      <AppText variant="caption" style={[styles.textCenter, { marginTop: spacing.xs }]}>
        {errorMessage(error)}
      </AppText>
      {api?.requestId ? (
        <AppText
          variant="caption"
          style={[styles.textCenter, { fontSize: 11, marginTop: 2 }]}
          selectable
        >
          Mã yêu cầu: {api.requestId}
        </AppText>
      ) : null}
      {onRetry && !forbidden ? (
        <AppButton
          title="Thử lại"
          icon={RefreshCw}
          variant="outline"
          onPress={onRetry}
          style={{ marginTop: spacing.lg }}
        />
      ) : null}
    </View>
  );
}

/** Thông báo lỗi trong form/khối (không thay thế toàn màn hình). */
export function InlineError({ error, style }: { error: unknown; style?: ViewStyle }) {
  if (!error) return null;
  const api = error instanceof ApiError ? error : null;
  return (
    <View style={[styles.inline, style]} accessibilityRole="alert" testID="inline-error">
      <AppText variant="caption" color={colors.danger}>
        {errorMessage(error)}
      </AppText>
      {api?.requestId ? (
        <AppText variant="caption" style={{ fontSize: 11 }} selectable>
          Mã yêu cầu: {api.requestId}
        </AppText>
      ) : null}
    </View>
  );
}

export function Skeleton({
  height = 16,
  width = '100%',
  style,
}: {
  height?: number;
  width?: number | `${number}%`;
  style?: ViewStyle;
}) {
  const [opacity] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View
      style={[
        { height, width, borderRadius: radius.sm, backgroundColor: colors.border, opacity },
        style,
      ]}
    />
  );
}

/** Banner ngoại tuyến: dữ liệu đang xem có thể là bản tải trước đó (không tạo dữ liệu giả). */
export function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  useEffect(() => NetInfo.addEventListener((s) => setOffline(s.isConnected === false)), []);
  if (!offline) return null;
  return (
    <View style={styles.offline} accessibilityRole="alert" testID="offline-banner">
      <WifiOff size={16} color="#fff" />
      <AppText variant="caption" color="#fff" style={{ flex: 1 }}>
        Mất kết nối mạng — đang hiển thị dữ liệu đã tải trước đó, có thể chưa cập nhật.
      </AppText>
    </View>
  );
}

/** Ghi chú dữ liệu cũ khi lần làm mới gần nhất thất bại nhưng còn dữ liệu đã tải. */
export function StaleNotice({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <View style={[styles.inline, { backgroundColor: colors.watchSoft }]}>
      <AppText variant="caption" color="#854D0E">
        Không làm mới được ({errorMessage(error)}). Đang hiển thị dữ liệu tải trước đó.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  textCenter: { textAlign: 'center' },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  inline: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
  },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.textSecondary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
});
