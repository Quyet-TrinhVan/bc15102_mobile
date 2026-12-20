import { LogOut } from 'lucide-react-native';
import { Alert, View } from 'react-native';

import { AppScreen } from '@/components/layout/AppScreen';
import {
  AppButton,
  AppCard,
  AppText,
  Badge,
  InfoRow,
  SectionHeader,
} from '@/components/ui/primitives';
import { PERMISSION_LABEL, ROLE_META } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, spacing } from '@/theme/tokens';
import { formatDateTime } from '@/utils/date';

/** Hồ sơ tài khoản demo (chỉ xem — backend chưa hỗ trợ sửa hồ sơ/đổi mật khẩu). */
export default function AccountScreen() {
  const { user, role, expiresAt, logout } = useAuth();
  if (!user || !role) return null;
  return (
    <AppScreen testID="account-screen">
      <AppCard style={{ alignItems: 'center', gap: spacing.sm }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: user.avatarColor || colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText variant="title" color="#fff">
            {user.fullName.split(' ').pop()?.[0] ?? '?'}
          </AppText>
        </View>
        <AppText variant="heading" testID="account-name">
          {user.fullName}
        </AppText>
        <Badge label={ROLE_META[role.code].label} tone={ROLE_META[role.code].tone} />
      </AppCard>
      <AppCard>
        <SectionHeader title="Thông tin" />
        <InfoRow label="Tên đăng nhập" value={user.username} />
        <InfoRow label="Email" value={user.email} />
        <InfoRow label="Chức danh" value={user.title || '—'} />
        <InfoRow label="Đơn vị" value={user.organization || '—'} />
        <InfoRow label="Vai trò" value={role.name} />
        <InfoRow label="Đăng nhập lúc" value={formatDateTime(user.lastLoginAt)} />
        <InfoRow label="Phiên hết hạn" value={formatDateTime(expiresAt)} />
      </AppCard>
      <AppCard>
        <SectionHeader title={`Quyền (${role.permissions.length})`} />
        <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
          {role.description}
        </AppText>
        {role.permissions.map((p) => (
          <AppText key={p} variant="body" testID={`perm-${p}`}>
            • {PERMISSION_LABEL[p] ?? p}
          </AppText>
        ))}
      </AppCard>
      <AppText variant="caption" style={{ textAlign: 'center' }}>
        Tài khoản demo: không có đổi mật khẩu/sửa hồ sơ trong bản demo.
      </AppText>
      <AppButton
        title="Đăng xuất"
        icon={LogOut}
        variant="danger"
        onPress={() =>
          Alert.alert('Đăng xuất?', 'Dữ liệu đã tải của tài khoản sẽ bị xóa khỏi thiết bị.', [
            { text: 'Hủy', style: 'cancel' },
            { text: 'Đăng xuất', style: 'destructive', onPress: () => void logout() },
          ])
        }
        testID="account-logout"
      />
    </AppScreen>
  );
}
