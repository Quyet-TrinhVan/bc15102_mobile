/**
 * Thông báo theo tài khoản (trạng thái đã đọc do backend lưu theo từng tài khoản — không có cờ cục bộ).
 * Không có push notification.
 */
import { useMutation } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { Bell, CheckCheck, ChevronRight } from 'lucide-react-native';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { screenStyles } from '@/components/layout/AppScreen';
import {
  EmptyState,
  ErrorState,
  InlineError,
  LoadingState,
  OfflineBanner,
  StaleNotice,
} from '@/components/feedback/states';
import { SeverityBadge } from '@/components/ui/badges';
import { AppButton, AppText, Row } from '@/components/ui/primitives';
import { useInvalidate, useNotifications, useUnreadCount } from '@/hooks/queries';
import { notificationApi } from '@/services/api/endpoints';
import type { AppNotification } from '@/types/api';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatRelative } from '@/utils/date';
import { mapLinkToRoute } from '@/utils/links';

export default function NotificationsScreen() {
  const list = useNotifications();
  const unread = useUnreadCount();
  const invalidate = useInvalidate();
  const markRead = useMutation({
    mutationFn: (id: string) => notificationApi.markRead(id),
    onSuccess: () => invalidate('notifications'),
  });
  const markAll = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => invalidate('notifications'),
  });

  const open = (n: AppNotification) => {
    if (!n.read) markRead.mutate(n.id);
    const route = mapLinkToRoute(n.link);
    if (route) router.push(route as Href);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <OfflineBanner />
      {list.isPending ? (
        <LoadingState />
      ) : list.error && !list.data ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : (
        <FlatList
          data={list.data ?? []}
          keyExtractor={(n) => n.id}
          contentContainerStyle={screenStyles.listContent}
          ListHeaderComponent={
            <View style={{ gap: spacing.sm }}>
              {list.error ? <StaleNotice error={list.error} /> : null}
              <Row style={{ justifyContent: 'space-between' }}>
                <AppText variant="caption" testID="unread-count">
                  {unread.data ? `${unread.data.unread} chưa đọc` : ' '}
                </AppText>
                <AppButton
                  title="Đánh dấu tất cả đã đọc"
                  icon={CheckCheck}
                  variant="ghost"
                  disabled={!unread.data?.unread}
                  loading={markAll.isPending}
                  onPress={() => markAll.mutate()}
                  testID="mark-all-read"
                />
              </Row>
              <InlineError error={markRead.error ?? markAll.error} />
            </View>
          }
          ListEmptyComponent={<EmptyState icon={Bell} title="Chưa có thông báo" />}
          refreshControl={
            <RefreshControl
              refreshing={list.isRefetching}
              onRefresh={() => {
                void list.refetch();
                void unread.refetch();
              }}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => open(item)}
              style={({ pressed }) => [
                styles.item,
                !item.read && styles.unread,
                pressed && { opacity: 0.85 },
              ]}
              accessibilityRole="button"
              testID={`notification-${item.id}`}
              accessibilityState={{ selected: !item.read }}
            >
              {!item.read ? (
                <View style={styles.dot} accessibilityLabel="Chưa đọc" />
              ) : (
                <View style={{ width: 8 }} />
              )}
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="body" style={{ fontWeight: item.read ? '400' : '700' }}>
                  {item.title}
                </AppText>
                <AppText variant="caption" numberOfLines={3}>
                  {item.message}
                </AppText>
                <Row>
                  {item.level ? <SeverityBadge level={item.level} short /> : null}
                  <AppText variant="caption" style={{ fontSize: 11 }}>
                    {formatRelative(item.createdAt)}
                  </AppText>
                </Row>
              </View>
              {mapLinkToRoute(item.link) ? (
                <ChevronRight size={18} color={colors.textMuted} />
              ) : null}
            </Pressable>
          )}
          testID="notification-list"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  unread: { backgroundColor: '#F2F8F3', borderColor: colors.primaryLight },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger },
});
