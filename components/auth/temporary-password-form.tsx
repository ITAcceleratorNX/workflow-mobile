import { useRef, useState } from 'react';
import { StyleSheet, Text, View, type TextInput } from 'react-native';

import { AccessScreen } from '@/components/auth/access-screen';
import { PasswordField } from '@/components/auth/password-field';
import { Button } from '@/components/ui';
import { useProductUi } from '@/hooks/use-product-ui';
import { useTemporaryPassword } from '@/hooks/use-temporary-password';
import type { User } from '@/lib/auth';

/** Первый вход: пока временный пароль не сменён, доступны только его смена и выход. */
export function TemporaryPasswordForm({ user }: { user: User }) {
  const ui = useProductUi();
  const form = useTemporaryPassword();
  const [shown, setShown] = useState(false);
  const repeat = useRef<TextInput>(null);
  const field = { shown, onToggle: () => setShown((value) => !value), invalid: Boolean(form.error) };

  return (
    <AccessScreen title="Смените временный пароль" organizationName={user.organization?.name} role={user.role}>
      <PasswordField
        {...field}
        label="Новый пароль"
        value={form.newPassword}
        onChangeText={form.setNewPassword}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => repeat.current?.focus()}
      />
      <PasswordField
        {...field}
        ref={repeat}
        label="Повторите пароль"
        value={form.confirmPassword}
        onChangeText={form.setConfirmPassword}
        returnKeyType="done"
        onSubmitEditing={form.save}
      />
      {form.error ? (
        <Text style={[styles.error, { color: ui.danger }]} accessibilityRole="alert">
          {form.error}
        </Text>
      ) : null}
      <Text style={[styles.hint, { color: ui.fg(0.7) }]}>Для продолжения задайте новый пароль вместо временного.</Text>
      <View style={styles.actions}>
        <Button
          title={form.saving ? 'Сохранение…' : 'Сохранить'}
          variant="accent"
          size="block"
          onPress={form.save}
          loading={form.saving}
        />
        <Button title="Выйти" variant="ghost" labelColor={ui.accentOnSoft} onPress={form.leave} disabled={form.saving} />
      </View>
    </AccessScreen>
  );
}

const styles = StyleSheet.create({
  error: { fontSize: 15, lineHeight: 18, fontWeight: '500' },
  hint: { fontSize: 15, lineHeight: 21 },
  actions: { gap: 8 },
});
