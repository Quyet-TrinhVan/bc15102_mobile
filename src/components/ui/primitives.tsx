/**
 * Primitive UI: văn bản, nút, thẻ, badge. Dùng StyleSheet + design tokens (không WebView,
 * không thư viện UI nặng). Vùng chạm tối thiểu theo touch.min.
 */
import type { LucideIcon } from 'lucide-react-native';
import { type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import {
  colors,
  font,
  radius,
  shadow,
  spacing,
  toneColors,
  touch,
  type Tone,
} from '@/theme/tokens';

type TextVariant = 'display' | 'title' | 'heading' | 'subheading' | 'body' | 'caption' | 'label';

const textStyles: Record<TextVariant, TextStyle> = {
  display: { fontSize: font.size.display, fontWeight: font.weight.bold, color: colors.text },
  title: { fontSize: font.size.xxl, fontWeight: font.weight.bold, color: colors.text },
  heading: { fontSize: font.size.xl, fontWeight: font.weight.semibold, color: colors.text },
  subheading: { fontSize: font.size.lg, fontWeight: font.weight.semibold, color: colors.text },
  body: { fontSize: font.size.md, color: colors.text, lineHeight: 21 },
  caption: { fontSize: font.size.sm, color: colors.textSecondary, lineHeight: 18 },
  label: { fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.textSecondary },
};

export function AppText({
  variant = 'body',
  color,
  style,
  ...rest
}: TextProps & { variant?: TextVariant; color?: string }) {
  return <Text {...rest} style={[textStyles[variant], color ? { color } : null, style]} />;
}

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

const buttonColors: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, fg: colors.textOnPrimary, border: colors.primary },
  secondary: { bg: colors.primarySoft, fg: colors.primary, border: colors.primarySoft },
  outline: { bg: colors.surface, fg: colors.primary, border: colors.borderStrong },
  ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
  danger: { bg: colors.danger, fg: colors.textOnPrimary, border: colors.danger },
};

export interface AppButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  title: string;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  loading?: boolean;
  size?: 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}

export function AppButton({
  title,
  variant = 'primary',
  icon: Icon,
  loading,
  disabled,
  size = 'md',
  style,
  fullWidth,
  ...rest
}: AppButtonProps) {
  const c = buttonColors[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      {...rest}
      style={({ pressed }) => [
        styles.button,
        size === 'lg' && styles.buttonLg,
        { backgroundColor: c.bg, borderColor: c.border },
        fullWidth && { alignSelf: 'stretch' },
        pressed && !isDisabled && { opacity: 0.85 },
        isDisabled && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={c.fg} />
      ) : Icon ? (
        <Icon size={size === 'lg' ? 22 : 18} color={c.fg} />
      ) : null}
      <Text style={[styles.buttonText, size === 'lg' && styles.buttonTextLg, { color: c.fg }]}>
        {title}
      </Text>
    </Pressable>
  );
}

export function AppIconButton({
  icon: Icon,
  label,
  onPress,
  color = colors.text,
  badge,
  style,
  disabled,
  testID,
}: {
  icon: LucideIcon;
  label: string;
  onPress?: () => void;
  color?: string;
  badge?: number;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      hitSlop={6}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.6 }, style]}
    >
      <Icon size={22} color={color} />
      {badge ? (
        <View style={styles.badgeDot} accessibilityLabel={`${badge} chưa đọc`}>
          <Text style={styles.badgeDotText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function AppCard({
  children,
  style,
  onPress,
  testID,
  accessibilityLabel,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
}) {
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        testID={testID}
        style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }, style]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View style={[styles.card, style]} testID={testID}>
      {children}
    </View>
  );
}

export function Badge({
  label,
  tone = 'neutral',
  icon: Icon,
  style,
  testID,
}: {
  label: string;
  tone?: Tone;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const t = toneColors[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }, style]} testID={testID}>
      {Icon ? <Icon size={13} color={t.fg} /> : null}
      <Text style={[styles.badgeText, { color: t.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

export function Row({
  children,
  style,
  gap = spacing.sm,
  testID,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  gap?: number;
  testID?: string;
}) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]} testID={testID}>
      {children}
    </View>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
  style,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <AppText variant="subheading" accessibilityRole="header">
        {title}
      </AppText>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Dòng nhãn — giá trị trong thẻ thông tin. */
export function InfoRow({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: ReactNode;
  valueColor?: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text style={[styles.infoValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
      ) : (
        <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>{value}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touch.min,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  buttonLg: { minHeight: 54, borderRadius: radius.lg, paddingHorizontal: spacing.xl },
  buttonText: { fontSize: font.size.md, fontWeight: font.weight.semibold },
  buttonTextLg: { fontSize: font.size.lg },
  iconButton: {
    width: touch.min,
    height: touch.min,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  badgeDot: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  badgeDotText: { color: '#fff', fontSize: 10, fontWeight: font.weight.bold },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.card,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: font.size.xs, fontWeight: font.weight.semibold },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionAction: {
    color: colors.primary,
    fontWeight: font.weight.semibold,
    fontSize: font.size.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 7,
    gap: spacing.md,
  },
  infoLabel: {
    color: colors.textSecondary,
    fontSize: font.size.sm,
    flexShrink: 0,
    maxWidth: '45%',
  },
  infoValue: {
    color: colors.text,
    fontSize: font.size.sm,
    fontWeight: font.weight.medium,
    flexShrink: 1,
    textAlign: 'right',
  },
});
