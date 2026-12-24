import type { Ref } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useProductUi } from '@/hooks/use-product-ui';

interface PasswordFieldProps extends Pick<TextInputProps, 'value' | 'onChangeText' | 'returnKeyType' | 'onSubmitEditing' | 'submitBehavior'> {
  ref?: Ref<TextInput>;
  label: string;
  /** Пароль виден. Поля показывают и скрывают вместе: их сравнивают глазами. */
  shown: boolean;
  onToggle: () => void;
  invalid: boolean;
}

/** Поле нового пароля с «Показать» / «Скрыть» внутри. */
export function PasswordField({ ref, label, shown, onToggle, invalid, ...input }: PasswordFieldProps) {
  const ui = useProductUi();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: ui.fg() }]}>{label}</Text>
      <View style={[styles.box, { backgroundColor: ui.surface, borderColor: invalid ? ui.danger : ui.fg(0.08) }]}>
        <TextInput
          {...input}
          ref={ref}
          style={[styles.input, { color: ui.fg() }]}
          secureTextEntry={!shown}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          accessibilityLabel={label}
        />
        <Pressable
          onPress={onToggle}
          style={styles.toggle}
          accessibilityRole="button"
          accessibilityLabel={shown ? 'Скрыть пароль' : 'Показать пароль'}
        >
          <Text style={[styles.toggleText, { color: ui.accentOnSoft }]}>{shown ? 'Скрыть' : 'Показать'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: 15, lineHeight: 18, fontWeight: '500' },
  box: { height: 47, flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1 },
  input: { flex: 1, minWidth: 0, height: '100%', paddingLeft: 14, fontSize: 16, fontWeight: '500' },
  toggle: { height: '100%', justifyContent: 'center', paddingHorizontal: 14 },
  toggleText: { fontSize: 14, lineHeight: 17, fontWeight: '500' },
});
