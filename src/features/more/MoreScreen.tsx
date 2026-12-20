/** Menu "Khác": hiển thị theo quyền backend (role.permissions), không theo tên vai trò. */
import { router, type Href } from 'expo-router';
import {
  Bell,
  ChartLine,
  ChevronRight,
  FileSpreadsheet,
  History,
  Leaf,
  LogOut,
  NotebookPen,
  Settings,
  UserRound,
  Wrench,
  type LucideIcon,
} from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import { TabHeader } from '@/components/layout/TabHeader';
import { AppCard, AppText, Badge } from '@/components/ui/primitives';
import { ROLE_META } from '@/constants/meta';
import { env } from '@/config/env';
import { useAuth } from '@/features/auth/AuthProvider';
import { useUnreadCount } from '@/hooks/queries';
import type { Permission } from '@/types/api';
import { colors, radius, spacing } from '@/theme/tokens';

interface MenuItem {
  key: string;
  label: string;
  description: string;
  icon: LucideIcon;
  href: Href;
  /** Hiển thị khi có MỘT trong các quyền; undefined = mọi tài khoản đã đăng nhập (chỉ xem). */
  anyOf?: Permission[];
}

const ITEMS: MenuItem[] = [
  {
    key: 'farms',
    label: 'Vùng trồng',
    description: 'Vườn, lô trồng và trạm',
    icon: Leaf,
    href: '/farms',
  },
  {
    key: 'monitoring',
    label: 'Giám sát dịch hại',
    description: 'Biểu đồ, lịch sử quan sát, phiên bẫy',
    icon: ChartLine,
    href: '/monitoring',
  },
  {
    key: 'detections',
    label: 'Lịch sử nhận diện',
    description: 'Kết quả AI, tiếp tục xác minh bản nháp',
    icon: History,
    href: '/detections',
  },
  {
    key: 'journals',
    label: 'Nhật ký canh tác',
    description: 'Ghi chép, thay bẫy, phòng trừ',
    icon: NotebookPen,
    href: '/journals',
  },
  {
    key: 'maintenance',
    label: 'Bảo trì thiết bị',
    description: 'Lịch sử và ghi nhận bảo trì trạm',
    icon: Wrench,
    href: '/maintenance',
  },
  {
    key: 'reports',
    label: 'Báo cáo',
    description: 'Xem trước, tạo và chia sẻ CSV',
    icon: FileSpreadsheet,
    href: '/reports',
  },
  {
    key: 'new-journal',
    label: 'Ghi nhật ký mới',
    description: 'Tạo nhật ký canh tác / thay bẫy',
    icon: NotebookPen,
    href: '/journals/form',
    anyOf: ['journal:write'],
  },
  {
    key: 'new-maintenance',
    label: 'Ghi nhận bảo trì',
    description: 'Thêm bản ghi bảo trì trạm',
    icon: Wrench,
    href: '/maintenance/new',
    anyOf: ['maintenance:write'],
  },
  {
    key: 'new-report',
    label: 'Tạo báo cáo CSV',
    description: 'Chọn loại báo cáo và khoảng thời gian',
    icon: FileSpreadsheet,
    href: '/reports/new',
    anyOf: ['report:export'],
  },
  {
    key: 'notifications',
    label: 'Thông báo',
    description: 'Thông báo theo tài khoản',
    icon: Bell,
    href: '/notifications',
  },
  {
    key: 'account',
    label: 'Tài khoản',
    description: 'Hồ sơ và quyền',
    icon: UserRound,
    href: '/settings/account',
  },
  {
    key: 'settings',
    label: 'Cài đặt',
    description: 'Ngưỡng cảnh báo, lịch giám sát, máy chủ',
    icon: Settings,
    href: '/settings',
  },
];

export default function MoreScreen() {
  const { user, role, canAny, logout } = useAuth();
  const unread = useUnreadCount();
  const items = ITEMS.filter((i) => !i.anyOf || canAny(i.anyOf));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TabHeader title="Khác" />
      <AppScreen edges={[]} testID="more-scroll">
        <AppCard
          style={styles.profile}
          onPress={() => router.push('/settings/account')}
          testID="profile-card"
        >
          <View style={[styles.avatar, { backgroundColor: user?.avatarColor ?? colors.primary }]}>
            <AppText variant="heading" color="#fff">
              {(user?.fullName ?? '?').split(' ').pop()?.[0] ?? '?'}
            </AppText>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="subheading">{user?.fullName}</AppText>
            <AppText variant="caption">{user?.email}</AppText>
            {role ? (
              <Badge
                label={ROLE_META[role.code].label}
                tone={ROLE_META[role.code].tone}
                testID="role-badge"
              />
            ) : null}
          </View>
        </AppCard>

        <AppCard style={{ padding: 0 }}>
          {items.map((item, idx) => (
            <Pressable
              key={item.key}
              onPress={() => router.push(item.href)}
              style={({ pressed }) => [
                styles.item,
                idx > 0 && styles.itemBorder,
                pressed && { backgroundColor: colors.surfaceMuted },
              ]}
              accessibilityRole="button"
              testID={`menu-${item.key}`}
            >
              <View style={styles.icon}>
                <item.icon size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="body" style={{ fontWeight: '600' }}>
                  {item.label}
                </AppText>
                <AppText variant="caption">{item.description}</AppText>
              </View>
              {item.key === 'notifications' && unread.data?.unread ? (
                <Badge label={`${unread.data.unread}`} tone="danger" />
              ) : null}
              <ChevronRight size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </AppCard>

        <Pressable
          onPress={() =>
            Alert.alert(
              'Đăng xuất?',
              'Phiên đăng nhập và dữ liệu đã tải của tài khoản này sẽ bị xóa khỏi thiết bị.',
              [
                { text: 'Hủy', style: 'cancel' },
                { text: 'Đăng xuất', style: 'destructive', onPress: () => void logout() },
              ],
            )
          }
          style={({ pressed }) => [styles.logout, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          testID="logout"
        >
          <LogOut size={20} color={colors.danger} />
          <AppText variant="body" color={colors.danger} style={{ fontWeight: '600' }}>
            Đăng xuất
          </AppText>
        </Pressable>
        <AppText variant="caption" style={{ textAlign: 'center', fontSize: 11 }}>
          AgriGuard AI Mobile {env.appVersion} · Dữ liệu dùng chung với Web App qua máy chủ
          AgriGuard
        </AppText>
      </AppScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 60,
  },
  itemBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  icon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.dangerSoft,
  },
});
