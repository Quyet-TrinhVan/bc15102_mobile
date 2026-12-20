/**
 * Điều khiển form: ô nhập, chọn (bottom sheet), chips lọc, tìm kiếm, chọn ngày/giờ native.
 *
 * Ngày giờ: dùng @react-native-community/datetimepicker với timeZoneName="Asia/Ho_Chi_Minh" —
 * người dùng chọn theo giờ Việt Nam bất kể múi giờ thiết bị; giá trị trả về là thời điểm thật.
 * iOS: picker trong bottom sheet; Android: dialog native (DateTimePickerAndroid).
 */
import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Calendar, Check, ChevronDown, Clock, Search, X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DISPLAY_TIME_ZONE, formatDate, formatTime } from '@/utils/date';
import { colors, font, radius, spacing, touch } from '@/theme/tokens';

import { AppButton, AppText } from './primitives';

export function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <Text style={styles.label}>
      {label}
      {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
    </Text>
  );
}

export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <Text style={styles.error} accessibilityRole="alert">
      {message}
    </Text>
  );
}

export interface AppTextInputProps extends TextInputProps {
  label?: string;
  required?: boolean;
  error?: string | null;
  hint?: string;
  right?: ReactNode;
}

export function AppTextInput({
  label,
  required,
  error,
  hint,
  right,
  style,
  multiline,
  ...rest
}: AppTextInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      {label ? <FieldLabel label={label} required={required} /> : null}
      <View
        style={[
          styles.inputWrap,
          multiline && { minHeight: 96, alignItems: 'flex-start' },
          focused && { borderColor: colors.primary },
          !!error && { borderColor: colors.danger },
        ]}
      >
        <TextInput
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={label}
          multiline={multiline}
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[styles.input, multiline && { textAlignVertical: 'top', paddingTop: 12 }, style]}
        />
        {right}
      </View>
      {hint && !error ? <Text style={styles.hint}>{hint}</Text> : null}
      <FieldError message={error} />
    </View>
  );
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Tìm kiếm…',
  testID,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  testID?: string;
}) {
  return (
    <View style={styles.search}>
      <Search size={18} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={styles.searchInput}
        returnKeyType="search"
        autoCorrect={false}
        accessibilityLabel={placeholder}
        testID={testID}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={8} accessibilityLabel="Xóa tìm kiếm">
          <X size={16} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  testIDPrefix,
}: {
  options: ChipOption<T>[];
  value: T;
  onChange: (v: T) => void;
  testIDPrefix?: string;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            testID={testIDPrefix ? `${testIDPrefix}-${o.value}` : undefined}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Bottom sheet đơn giản dựa trên Modal (không thêm dependency native). */
export function BottomSheet({
  visible,
  onClose,
  title,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Đóng" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <View style={styles.sheetHandle} />
        <View style={styles.sheetHeader}>
          <AppText variant="subheading" style={{ flex: 1 }}>
            {title}
          </AppText>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Đóng"
          >
            <X size={22} color={colors.textSecondary} />
          </Pressable>
        </View>
        {children}
        {footer ? <View style={{ paddingTop: spacing.md }}>{footer}</View> : null}
      </View>
    </Modal>
  );
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

export function AppSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  placeholder = 'Chọn…',
  required,
  error,
  disabled,
  allowClear,
  testID,
}: {
  label?: string;
  value: T | null | undefined;
  options: SelectOption<T>[];
  onChange: (v: T | null) => void;
  placeholder?: string;
  required?: boolean;
  error?: string | null;
  disabled?: boolean;
  allowClear?: boolean;
  testID?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <View style={styles.field}>
      {label ? <FieldLabel label={label} required={required} /> : null}
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}: ${selected?.label ?? placeholder}` : undefined}
        testID={testID}
        style={[
          styles.inputWrap,
          !!error && { borderColor: colors.danger },
          disabled && { opacity: 0.55 },
        ]}
      >
        <Text style={[styles.input, !selected && { color: colors.textMuted }]} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </Text>
        <ChevronDown size={18} color={colors.textSecondary} />
      </Pressable>
      <FieldError message={error} />
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={label ?? placeholder}>
        <FlatList
          data={allowClear ? [{ value: '' as T, label: 'Tất cả / bỏ chọn' }, ...options] : options}
          keyExtractor={(o) => o.value || '__clear'}
          style={{ maxHeight: 420 }}
          renderItem={({ item }) => {
            const active = item.value === value || (!item.value && !value);
            return (
              <Pressable
                style={({ pressed }) => [
                  styles.option,
                  pressed && { backgroundColor: colors.surfaceMuted },
                ]}
                onPress={() => {
                  onChange(item.value ? item.value : null);
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                testID={testID ? `${testID}-option-${item.value || 'clear'}` : undefined}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.optionText,
                      active && { color: colors.primary, fontWeight: '600' },
                    ]}
                  >
                    {item.label}
                  </Text>
                  {'description' in item && item.description ? (
                    <Text style={styles.hint}>{item.description}</Text>
                  ) : null}
                </View>
                {active ? <Check size={18} color={colors.primary} /> : null}
              </Pressable>
            );
          }}
        />
      </BottomSheet>
    </View>
  );
}

type PickerMode = 'date' | 'time';

/**
 * Chọn ngày + giờ theo giờ Việt Nam. `value` là thời điểm thật (Date); hiển thị dd/MM/yyyy và HH:mm
 * theo Asia/Ho_Chi_Minh.
 */
export function AppDateTimeField({
  label,
  value,
  onChange,
  maximumDate,
  minimumDate,
  mode = 'datetime',
  error,
  required,
  testID,
}: {
  label: string;
  value: Date;
  onChange: (d: Date) => void;
  maximumDate?: Date;
  minimumDate?: Date;
  mode?: 'datetime' | 'date';
  error?: string | null;
  required?: boolean;
  testID?: string;
}) {
  const [iosMode, setIosMode] = useState<PickerMode | null>(null);
  const [draft, setDraft] = useState<Date>(value);

  const open = (m: PickerMode) => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value,
        mode: m,
        is24Hour: true,
        timeZoneName: DISPLAY_TIME_ZONE,
        maximumDate: m === 'date' ? maximumDate : undefined,
        minimumDate: m === 'date' ? minimumDate : undefined,
        onChange: (e: DateTimePickerEvent, d?: Date) => {
          if (e.type === 'set' && d) onChange(d);
        },
      });
      return;
    }
    setDraft(value);
    setIosMode(m);
  };

  return (
    <View style={styles.field}>
      <FieldLabel label={label} required={required} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Pressable
          style={[styles.inputWrap, { flex: 1.4 }, !!error && { borderColor: colors.danger }]}
          onPress={() => open('date')}
          accessibilityRole="button"
          accessibilityLabel={`${label} — ngày ${formatDate(value.toISOString())}`}
          testID={testID ? `${testID}-date` : undefined}
        >
          <Calendar size={18} color={colors.primary} />
          <Text style={styles.input}>{formatDate(value.toISOString())}</Text>
        </Pressable>
        {mode === 'datetime' ? (
          <Pressable
            style={[styles.inputWrap, { flex: 1 }, !!error && { borderColor: colors.danger }]}
            onPress={() => open('time')}
            accessibilityRole="button"
            accessibilityLabel={`${label} — giờ ${formatTime(value.toISOString())}`}
            testID={testID ? `${testID}-time` : undefined}
          >
            <Clock size={18} color={colors.primary} />
            <Text style={styles.input}>{formatTime(value.toISOString())}</Text>
          </Pressable>
        ) : null}
      </View>
      <FieldError message={error} />
      {Platform.OS === 'ios' ? (
        <BottomSheet
          visible={iosMode !== null}
          onClose={() => setIosMode(null)}
          title={iosMode === 'time' ? 'Chọn giờ (giờ Việt Nam)' : 'Chọn ngày (giờ Việt Nam)'}
          footer={
            <AppButton
              title="Xong"
              testID={testID ? `${testID}-done` : undefined}
              onPress={() => {
                onChange(draft);
                setIosMode(null);
              }}
            />
          }
        >
          {iosMode ? (
            <DateTimePicker
              value={draft}
              mode={iosMode}
              display={iosMode === 'date' ? 'inline' : 'spinner'}
              locale="vi-VN"
              timeZoneName={DISPLAY_TIME_ZONE}
              maximumDate={iosMode === 'date' ? maximumDate : undefined}
              minimumDate={iosMode === 'date' ? minimumDate : undefined}
              accentColor={colors.primary}
              themeVariant="light"
              is24Hour
              onChange={(_e: DateTimePickerEvent, d?: Date) => {
                if (d) setDraft(d);
              }}
              testID={testID ? `${testID}-picker` : undefined}
            />
          ) : null}
        </BottomSheet>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: spacing.md },
  label: {
    fontSize: font.size.sm,
    fontWeight: font.weight.semibold,
    color: colors.text,
    marginBottom: 6,
  },
  error: { color: colors.danger, fontSize: font.size.xs, marginTop: 4 },
  hint: { color: colors.textSecondary, fontSize: font.size.xs, marginTop: 4 },
  inputWrap: {
    minHeight: touch.min + 4,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: { flex: 1, fontSize: font.size.md, color: colors.text, paddingVertical: 10 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    minHeight: touch.min,
  },
  searchInput: { flex: 1, fontSize: font.size.md, color: colors.text, paddingVertical: 8 },
  chips: { gap: spacing.sm, paddingVertical: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: font.size.sm, color: colors.text, fontWeight: font.weight.medium },
  chipTextActive: { color: '#fff' },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    maxHeight: '88%',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.sm,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  option: {
    minHeight: touch.min + 4,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  optionText: { fontSize: font.size.md, color: colors.text },
});
