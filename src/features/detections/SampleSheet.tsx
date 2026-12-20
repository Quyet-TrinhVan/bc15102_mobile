/** Thư viện ảnh mẫu thật từ backend (GET /detections/samples) — không đóng gói ảnh vào app. */
import { Check, Info } from 'lucide-react-native';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/states';
import { BottomSheet } from '@/components/ui/forms';
import { SignedImage } from '@/components/ui/SignedImage';
import { AppText, Row } from '@/components/ui/primitives';
import { useSamples } from '@/hooks/queries';
import type { SampleImage } from '@/types/api';
import { colors, radius, spacing } from '@/theme/tokens';

export const SAMPLE_NOTICE = 'Ảnh mẫu phục vụ kiểm thử và trình diễn.';

export function SampleSheet({
  visible,
  onClose,
  selectedKey,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  selectedKey?: string;
  onSelect: (s: SampleImage) => void;
}) {
  const samples = useSamples();
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Chọn ảnh mẫu">
      <Row style={styles.notice}>
        <Info size={16} color={colors.info} />
        <AppText variant="caption" style={{ flex: 1 }} color="#155E75">
          {SAMPLE_NOTICE} Ảnh mẫu là ảnh bẫy dính thật trong bộ kiểm thử, không phải ảnh vừa chụp
          tại trạm.
        </AppText>
      </Row>
      {samples.isPending ? (
        <LoadingState label="Đang tải ảnh mẫu…" />
      ) : samples.error ? (
        <ErrorState error={samples.error} onRetry={() => void samples.refetch()} compact />
      ) : (
        <FlatList
          data={samples.data ?? []}
          keyExtractor={(s) => s.key}
          numColumns={2}
          style={{ maxHeight: 520 }}
          columnWrapperStyle={{ gap: spacing.md }}
          contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.md }}
          initialNumToRender={6}
          windowSize={5}
          ListEmptyComponent={
            <EmptyState
              title="Chưa có ảnh mẫu"
              description="Backend chưa nhập ảnh mẫu (scripts.import_sample_images)."
            />
          }
          renderItem={({ item, index }) => {
            const active = item.key === selectedKey;
            return (
              <Pressable
                style={[styles.item, active && styles.itemActive]}
                onPress={() => {
                  onSelect(item);
                  onClose();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Ảnh mẫu ${item.title}`}
                testID={`sample-${index}`}
              >
                <SignedImage
                  uri={item.imageRef}
                  style={styles.thumb}
                  onExpired={() => void samples.refetch()}
                />
                <View style={{ padding: spacing.sm }}>
                  <AppText
                    variant="caption"
                    numberOfLines={1}
                    style={{ fontWeight: '600', color: colors.text }}
                  >
                    {item.title}
                  </AppText>
                  <AppText variant="caption" style={{ fontSize: 11 }}>
                    {item.width}×{item.height}
                  </AppText>
                </View>
                {active ? (
                  <View style={styles.check}>
                    <Check size={16} color="#fff" />
                  </View>
                ) : null}
              </Pressable>
            );
          }}
        />
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  notice: {
    backgroundColor: colors.infoSoft,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    alignItems: 'flex-start',
  },
  item: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  itemActive: { borderColor: colors.primary },
  thumb: { width: '100%', aspectRatio: 3 / 4 },
  check: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
