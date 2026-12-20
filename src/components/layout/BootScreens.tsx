import { Image } from 'expo-image';
import { LogOut, RefreshCw, WifiOff } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppText } from '@/components/ui/primitives';
import { env } from '@/config/env';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, spacing } from '@/theme/tokens';

const logo = require('../../../assets/logo.png');

export function BrandSplash() {
  return (
    <View style={styles.root} testID="brand-splash">
      <Image source={logo} style={styles.logo} contentFit="contain" />
      <AppText variant="title" style={{ marginTop: spacing.lg }}>
        AgriGuard AI
      </AppText>
      <AppText variant="caption">Đang kiểm tra phiên đăng nhập…</AppText>
      <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
    </View>
  );
}

/** Không xác minh được phiên đã lưu vì không kết nối được backend. */
export function UnreachableScreen() {
  const { retryRestore, logout } = useAuth();
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.icon}>
        <WifiOff size={30} color={colors.danger} />
      </View>
      <AppText variant="heading" style={styles.center}>
        Không kết nối được máy chủ
      </AppText>
      <AppText variant="caption" style={[styles.center, { marginTop: spacing.sm }]}>
        Không thể xác minh phiên đăng nhập đã lưu. Kiểm tra backend đang chạy và địa chỉ máy chủ:
      </AppText>
      <AppText variant="caption" style={[styles.center, { fontWeight: '600' }]} selectable>
        {env.apiBaseUrl}
      </AppText>
      <View style={{ gap: spacing.md, marginTop: spacing.xl, alignSelf: 'stretch' }}>
        <AppButton
          title="Thử lại"
          icon={RefreshCw}
          onPress={() => void retryRestore()}
          testID="retry-restore"
        />
        <AppButton
          title="Đăng xuất"
          icon={LogOut}
          variant="outline"
          onPress={() => void logout()}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.xxl,
  },
  logo: { width: 96, height: 96, borderRadius: 24 },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  center: { textAlign: 'center' },
});
