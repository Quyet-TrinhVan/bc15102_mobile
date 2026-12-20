/**
 * Ảnh qua proxy backend với token ký ngắn hạn (GET /api/v1/images/{token}, TTL mặc định 15 phút).
 * Không lưu URL lâu dài, không sửa URL đã ký. Khi tải lỗi (ví dụ token hết hạn), gọi `onExpired`
 * để làm mới metadata (lấy URL mới) — tối đa MAX_REFRESH lần cho mỗi ảnh, không thử vô hạn.
 */
import { Image, type ImageContentFit } from 'expo-image';
import { ImageOff, RefreshCw } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors, radius } from '@/theme/tokens';

import { AppText } from './primitives';

const MAX_REFRESH = 2;

export function SignedImage({
  uri,
  style,
  contentFit = 'cover',
  onExpired,
  accessibilityLabel,
  testID,
}: {
  uri: string | null | undefined;
  style?: StyleProp<ViewStyle>;
  contentFit?: ImageContentFit;
  /** Làm mới dữ liệu chứa URL (refetch query) khi URL không còn dùng được. */
  onExpired?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshes, setRefreshes] = useState(0);
  const [shownUri, setShownUri] = useState(uri);
  // URL mới (sau khi làm mới metadata): thử tải lại từ đầu.
  if (uri !== shownUri) {
    setShownUri(uri);
    setFailed(false);
    setLoading(true);
  }

  if (!uri || failed) {
    const canRefresh = !!onExpired && refreshes < MAX_REFRESH;
    return (
      <View style={[styles.placeholder, style]} testID={testID ? `${testID}-error` : undefined}>
        <ImageOff size={24} color={colors.textMuted} />
        <AppText variant="caption" style={{ textAlign: 'center' }}>
          {uri ? 'Không tải được ảnh' : 'Chưa có ảnh'}
        </AppText>
        {uri && onExpired ? (
          <Pressable
            onPress={() => {
              setRefreshes(0);
              setFailed(false);
              onExpired();
            }}
            style={styles.retry}
            accessibilityRole="button"
          >
            <RefreshCw size={14} color={colors.primary} />
            <AppText variant="caption" color={colors.primary}>
              {canRefresh ? 'Tải lại' : 'Thử lại'}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.wrap, style]}>
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        contentFit={contentFit}
        cachePolicy="memory"
        recyclingKey={uri}
        transition={150}
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        onLoad={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          if (onExpired && refreshes < MAX_REFRESH) {
            setRefreshes((n) => n + 1);
            onExpired();
          } else {
            setFailed(true);
          }
        }}
      />
      {loading ? (
        <View style={styles.loading} pointerEvents="none">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  placeholder: {
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.md,
    padding: 8,
  },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  retry: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 6 },
});
