import type { ReactNode, Ref } from 'react';
import { StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { useAuthUi } from '@/hooks/use-auth-ui';

/** `step` — единственное поле шага: телефон, код. `form` — поле формы входа и профиля. */
type FieldLook = 'step' | 'form';

interface AuthFieldProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor' | 'selectionColor'> {
  ref?: Ref<TextInput>;
  label: string;
  look?: FieldLook;
  invalid?: boolean;
  /** Справа от подписи: «Забыли пароль?». */
  labelAction?: ReactNode;
  /** Внутри поля справа: «Показать». */
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function AuthField({ ref, label, look = 'form', invalid = false, labelAction, action, style, ...input }: AuthFieldProps) {
  const ui = useAuthUi();
  const line = invalid ? ui.auth.danger : look === 'form' ? ui.auth.formFieldLine : ui.auth.field;
  return (
    <View style={[styles.field, style]}>
      <View style={styles.heading}>
        <AuthLabel look={look}>{label}</AuthLabel>
        {labelAction}
      </View>
      <View style={[BOX[look], { backgroundColor: look === 'form' ? ui.auth.formField : ui.auth.field, borderColor: line }, invalid && styles.invalid]}>
        <TextInput
          autoCorrect={false}
          {...input}
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={ui.auth.placeholder}
          selectionColor={ui.auth.link}
          style={[styles.input, look === 'step' && styles.stepInput, { color: ui.fg() }]}
        />
        {action}
      </View>
    </View>
  );
}

export function AuthLabel({ look = 'form', children }: { look?: FieldLook; children: string }) {
  const ui = useAuthUi();
  return <Text style={[look === 'form' ? styles.formLabel : styles.stepLabel, { color: ui.fg() }]}>{children}</Text>;
}

const BOX = StyleSheet.create({
  form: { height: 44, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 8 },
  step: { height: 46, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 9 },
});

const styles = StyleSheet.create({
  field: { gap: 7 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  formLabel: { fontSize: 16, lineHeight: 21, fontWeight: '500' },
  stepLabel: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
  invalid: { borderWidth: 1.5 },
  input: { flex: 1, minWidth: 0, height: '100%', paddingHorizontal: 14, paddingVertical: 0, fontSize: 16 },
  stepInput: { fontSize: 15, paddingHorizontal: 13 },
});
