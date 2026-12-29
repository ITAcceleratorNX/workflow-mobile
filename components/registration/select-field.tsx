import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { AuthLabel } from '@/components/auth/auth-field';
import { AuthGlyph } from '@/components/auth/auth-glyph';
import { useAuthUi } from '@/hooks/use-auth-ui';

import { AnchoredMenu, useMenuAnchor, type MenuOption } from './anchored-menu';

interface SelectFieldProps<Option extends MenuOption> {
  label: string;
  chosen: Option | null;
  options: readonly Option[];
  onChoose: (option: Option) => void;
  /** Что в поле, пока ничего не выбрано: подсказка, загрузка или сбой. */
  hint?: string;
  /** Список не загрузился: касание запросит его снова. */
  onRetry?: () => void;
  /** `filled` — как заполненное поле формы: у значения есть обычный вариант, например роль «Клиент». */
  look?: 'filled' | 'list';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Поле, значение которого выбирают из списка. */
export function SelectField<Option extends MenuOption>({ label, chosen, options, onChoose, hint = '', onRetry, look = 'list', disabled = false, style }: SelectFieldProps<Option>) {
  const ui = useAuthUi();
  const { trigger, anchor, open, close } = useMenuAnchor();
  const filled = look === 'filled';
  const box = filled
    ? { height: 44, backgroundColor: ui.auth.formField, borderColor: ui.auth.formFieldLine }
    : { height: 48, backgroundColor: ui.auth.select, borderColor: ui.auth.selectLine };

  return (
    <View style={[styles.field, style]}>
      <AuthLabel>{label}</AuthLabel>
      <Pressable
        ref={trigger}
        onPress={onRetry ?? open}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${chosen?.name ?? hint}`}
        accessibilityState={{ expanded: anchor !== null, disabled }}
        style={({ pressed }) => [styles.box, box, pressed && styles.pressed]}
      >
        <Text numberOfLines={1} style={[styles.value, { color: chosen ? ui.fg() : ui.auth.selectHint }]}>
          {chosen?.name ?? hint}
        </Text>
        <AuthGlyph name={anchor ? 'up' : 'down'} size={19} color={ui.auth.radio} />
      </Pressable>
      {anchor ? (
        <AnchoredMenu anchor={anchor} look="form" options={options} chosenId={chosen?.id} onChoose={onChoose} onClose={close} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 7 },
  box: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderWidth: 1, borderRadius: 8, paddingHorizontal: 14 },
  pressed: { opacity: 0.8 },
  value: { flexShrink: 1, fontSize: 16, lineHeight: 21 },
});
