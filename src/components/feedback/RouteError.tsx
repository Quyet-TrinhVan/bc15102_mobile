import type { ErrorBoundaryProps } from 'expo-router';
import { Bug, RefreshCw } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppText } from '@/components/ui/primitives';
import { colors, spacing } from '@/theme/tokens';

/** Error boundary của route: thông báo tiếng Việt, không hiển thị stack trace. */
export function RouteError({ retry }: ErrorBoundaryProps) {
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.icon}>
        <Bug size={28} color={colors.danger} />
      </View>
      <AppText variant="heading" style={styles.center}>
        Màn hình gặp sự cố
      </AppText>
      <AppText variant="caption" style={[styles.center, { marginTop: spacing.sm }]}>
        Đã xảy ra lỗi không mong muốn khi hiển thị màn hình này. Dữ liệu trên máy chủ không bị ảnh
        hưởng.
      </AppText>
      <AppButton
        title="Thử lại"
        icon={RefreshCw}
        onPress={() => void retry()}
        style={{ marginTop: spacing.xl }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    backgroundColor: colors.background,
  },
  icon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  center: { textAlign: 'center' },
});
