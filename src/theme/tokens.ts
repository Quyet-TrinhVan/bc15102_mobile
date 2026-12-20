/**
 * Design tokens AgriGuard AI Mobile — trích từ Web App (bc15102_fe/src/index.css, constants.ts)
 * và bảng màu thương hiệu do Project Owner chỉ định.
 */
import { Platform } from 'react-native';

export const colors = {
  primaryDark: '#194C34',
  primary: '#1D633D',
  primaryMid: '#21653E',
  secondary: '#398654',
  primaryLight: '#87B85A',
  primarySoft: '#E8F1EA',
  accent: '#E5BC45',
  accentSoft: '#FBF3D9',
  background: '#F5F7F4',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F4F2',
  text: '#22372B',
  textSecondary: '#66756C',
  textMuted: '#8A968F',
  textOnPrimary: '#FFFFFF',
  border: '#E0E6DF',
  borderStrong: '#CBD5CE',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  warning: '#EA580C',
  warningSoft: '#FFEDD5',
  watch: '#CA8A04',
  watchSoft: '#FEF9C3',
  success: '#16A34A',
  successSoft: '#DCFCE7',
  info: '#0E7490',
  infoSoft: '#CFFAFE',
  overlay: 'rgba(15, 30, 22, 0.55)',
  boxModel: '#F4C542',
  boxManual: '#38BDF8',
  boxRejected: '#EF4444',
} as const;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

export const font = {
  family: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }),
  size: { xs: 12, sm: 13, md: 15, lg: 17, xl: 20, xxl: 24, display: 30 },
  weight: { regular: '400', medium: '500', semibold: '600', bold: '700' } as const,
  lineHeight: { tight: 1.2, normal: 1.4 },
} as const;

/** Vùng chạm tối thiểu: ~44pt iOS / 48dp Android. */
export const touch = { min: Platform.OS === 'android' ? 48 : 44 } as const;
export const iconSize = { sm: 16, md: 20, lg: 24, xl: 32 } as const;

export const shadow = {
  card: Platform.select({
    ios: {
      shadowColor: '#10291B',
      shadowOpacity: 0.06,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 3 },
    },
    default: { elevation: 2 },
  }),
  raised: Platform.select({
    ios: {
      shadowColor: '#10291B',
      shadowOpacity: 0.16,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
    },
    default: { elevation: 6 },
  }),
} as const;

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'primary' | 'watch';

export const toneColors: Record<Tone, { fg: string; bg: string }> = {
  neutral: { fg: colors.textSecondary, bg: colors.surfaceMuted },
  success: { fg: '#166534', bg: colors.successSoft },
  warning: { fg: '#9A3412', bg: colors.warningSoft },
  danger: { fg: '#991B1B', bg: colors.dangerSoft },
  info: { fg: '#155E75', bg: colors.infoSoft },
  primary: { fg: colors.primary, bg: colors.primarySoft },
  watch: { fg: '#854D0E', bg: colors.watchSoft },
};
