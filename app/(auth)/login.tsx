/**
 * Đăng nhập demo (POST /auth/login). Không có đăng ký/quên mật khẩu/đăng nhập mạng xã hội.
 * Mật khẩu KHÔNG có trong mã nguồn: Project Owner cung cấp riêng (biến DEMO_*_PASSWORD của backend).
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { Eye, EyeOff, LogIn } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InlineError } from '@/components/feedback/states';
import { AppTextInput } from '@/components/ui/forms';
import { AppButton, AppCard, AppText, Badge } from '@/components/ui/primitives';
import { env } from '@/config/env';
import { ROLE_META } from '@/constants/meta';
import { useAuth } from '@/features/auth/AuthProvider';
import { loginSchema, type LoginForm } from '@/schemas/auth';
import { colors, radius, spacing } from '@/theme/tokens';
import type { RoleCode } from '@/types/api';

const logo = require('../../assets/logo.png');

/** Chỉ email + vai trò của tài khoản demo (giống Web App) — không có mật khẩu. */
const DEMO_IDENTIFIERS: { role: RoleCode; email: string }[] = [
  { role: 'FARMER', email: 'farmer@agriguard.demo' },
  { role: 'TECHNICIAN', email: 'technician@agriguard.demo' },
  { role: 'ADMIN', email: 'admin@agriguard.demo' },
];

export default function LoginScreen() {
  const { login, notice, clearNotice } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const { control, handleSubmit, setValue, formState } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '', remember: true },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    clearNotice();
    try {
      await login({
        identifier: values.identifier.trim(),
        password: values.password,
        remember: values.remember,
      });
    } catch (e) {
      setError(e);
    }
  });

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Image
              source={logo}
              style={styles.logo}
              contentFit="contain"
              accessibilityLabel="Logo AgriGuard AI"
            />
            <AppText variant="title" style={{ marginTop: spacing.md }}>
              AgriGuard AI
            </AppText>
            <AppText variant="caption" style={{ textAlign: 'center' }}>
              Giám sát rầy chổng cánh bằng bẫy dính thông minh và AI
            </AppText>
          </View>

          <AppCard style={{ gap: spacing.xs }}>
            <AppText variant="heading" style={{ marginBottom: spacing.md }}>
              Đăng nhập
            </AppText>
            {notice ? (
              <View style={styles.notice} testID="login-notice">
                <AppText variant="caption" color="#854D0E">
                  {notice}
                </AppText>
              </View>
            ) : null}
            <Controller
              control={control}
              name="identifier"
              render={({ field, fieldState }) => (
                <AppTextInput
                  label="Email hoặc tên đăng nhập"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="username"
                  autoComplete="username"
                  placeholder="vd: farmer@agriguard.demo"
                  error={fieldState.error?.message}
                  testID="login-identifier"
                  returnKeyType="next"
                />
              )}
            />
            <Controller
              control={control}
              name="password"
              render={({ field, fieldState }) => (
                <AppTextInput
                  label="Mật khẩu"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="password"
                  autoComplete="password"
                  placeholder="Mật khẩu do quản trị viên cung cấp"
                  error={fieldState.error?.message}
                  testID="login-password"
                  returnKeyType="go"
                  onSubmitEditing={() => void onSubmit()}
                  right={
                    <Pressable
                      onPress={() => setShowPassword((v) => !v)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      testID="toggle-password"
                    >
                      {showPassword ? (
                        <EyeOff size={20} color={colors.textSecondary} />
                      ) : (
                        <Eye size={20} color={colors.textSecondary} />
                      )}
                    </Pressable>
                  }
                />
              )}
            />
            <Controller
              control={control}
              name="remember"
              render={({ field }) => (
                <View style={styles.remember}>
                  <AppText variant="body" style={{ flex: 1 }}>
                    Ghi nhớ đăng nhập (7 ngày)
                  </AppText>
                  <Switch
                    value={field.value}
                    onValueChange={field.onChange}
                    trackColor={{ true: colors.secondary, false: colors.border }}
                    accessibilityLabel="Ghi nhớ đăng nhập"
                  />
                </View>
              )}
            />
            {error ? <InlineError error={error} style={{ marginBottom: spacing.md }} /> : null}
            <AppButton
              title="Đăng nhập"
              icon={LogIn}
              size="lg"
              loading={formState.isSubmitting}
              onPress={() => void onSubmit()}
              testID="login-submit"
            />
          </AppCard>

          <AppCard style={{ gap: spacing.sm }}>
            <AppText variant="label">Tài khoản demo</AppText>
            <AppText variant="caption">
              Chạm để điền email. Mật khẩu do Project Owner cung cấp riêng.
            </AppText>
            {DEMO_IDENTIFIERS.map((a) => (
              <Pressable
                key={a.role}
                onPress={() => setValue('identifier', a.email, { shouldValidate: true })}
                style={({ pressed }) => [
                  styles.demo,
                  pressed && { backgroundColor: colors.primarySoft },
                ]}
                accessibilityRole="button"
                testID={`demo-${a.role}`}
              >
                <Badge label={ROLE_META[a.role].label} tone={ROLE_META[a.role].tone} />
                <AppText variant="caption" style={{ flex: 1 }} numberOfLines={1}>
                  {a.email}
                </AppText>
              </Pressable>
            ))}
          </AppCard>
          <AppText variant="caption" style={{ textAlign: 'center', fontSize: 11 }}>
            Máy chủ: {env.apiBaseUrl} · Phiên bản {env.appVersion}
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.lg, paddingBottom: spacing.xxxl },
  brand: { alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.sm, gap: 2 },
  logo: { width: 84, height: 84, borderRadius: 22 },
  notice: {
    backgroundColor: colors.watchSoft,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  remember: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md, minHeight: 44 },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    minHeight: 44,
  },
});
