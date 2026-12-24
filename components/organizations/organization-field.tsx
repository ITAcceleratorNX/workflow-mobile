import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { keyboardDismissInputProps } from '@/components/ui';
import { useOrganizationUi } from '@/hooks/use-organization-ui';

/** Поля в шторке светлее и крупнее, чем на экране: их фон — сама шторка. */
export const InSheet = createContext(false);

function useFieldBox() {
  const ui = useOrganizationUi();
  const inSheet = useContext(InSheet);
  return { ui, inSheet, backgroundColor: inSheet ? ui.org.field : ui.surface };
}

function Label({ children }: { children: string }) {
  const { ui } = useFieldBox();
  return <Text style={[styles.label, { color: ui.fg() }]}>{children}</Text>;
}

interface OrganizationFieldProps extends Pick<TextInputProps, 'value' | 'onChangeText' | 'onBlur' | 'selectTextOnFocus' | 'editable' | 'maxLength' | 'keyboardType' | 'autoCapitalize' | 'autoComplete'> {
  label: string;
  error?: string;
}

/** Поле формы с подписью и ошибкой под ним. */
export function OrganizationField({ label, error, keyboardType, ...input }: OrganizationFieldProps) {
  const { ui, inSheet, backgroundColor } = useFieldBox();
  return (
    <View style={styles.field}>
      <Label>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error}
        keyboardType={keyboardType}
        autoCorrect={false}
        {...keyboardDismissInputProps({ numericKeyboard: keyboardType !== undefined })}
        style={[
          styles.box,
          styles.input,
          inSheet && styles.sheetInput,
          { backgroundColor, color: ui.fg(input.editable === false ? 0.6 : 1), borderColor: error ? ui.danger : ui.fg(0.08) },
        ]}
        {...input}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: ui.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** Готовое значение в рамке поля: телефон, временный пароль. `action` — кнопка справа. */
export function OrganizationValue({ label, children, action }: { label: string; children: ReactNode; action?: ReactNode }) {
  const { ui, backgroundColor } = useFieldBox();
  return (
    <View style={styles.field}>
      <Label>{label}</Label>
      <View style={[styles.box, styles.value, { backgroundColor, borderColor: ui.fg(0.08) }]}>
        <Text selectable style={[styles.valueText, { color: ui.fg() }]}>
          {children}
        </Text>
        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 7 },
  label: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
  box: { minHeight: 44, borderWidth: 1, borderRadius: 9 },
  input: { paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  sheetInput: { minHeight: 48, borderRadius: 12, paddingHorizontal: 14, fontSize: 15 },
  value: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 3 },
  valueText: { flex: 1, fontSize: 14, lineHeight: 19, paddingVertical: 11 },
  error: { fontSize: 13, lineHeight: 17 },
});
