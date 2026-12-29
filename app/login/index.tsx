import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccessSuspended } from '@/components/auth/access-suspended';
import { AuthButton } from '@/components/auth/auth-button';
import { AuthField } from '@/components/auth/auth-field';
import { AuthPrompt } from '@/components/auth/auth-prompt';
import { AuthProblem } from '@/components/auth/auth-screen';
import { useAuthUi } from '@/hooks/use-auth-ui';
import { AccessSuspendedError, getCurrentUser, loginWithPhone } from '@/lib/auth';
import { MIN_PASSWORD_LENGTH } from '@/lib/new-password';
import { formatPhone, PHONE_REGEX } from '@/lib/registration';
import { consumePostAuthHref, openAppHref } from '@/lib/widgets/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { useDeepLinkStore } from '@/stores/deep-link-store';
import { useRegistrationStore } from '@/stores/registration-store';

export default function LoginScreen() {
  const suspension = useAuthStore((state) => state.suspension);
  const dismissSuspension = useAuthStore((state) => state.dismissSuspension);
  return suspension ? <AccessSuspended suspension={suspension} onClose={dismissSuspension} /> : <LoginForm />;
}

/** В макете заголовок стоит на шестой части экрана: на низком он поднимается вместе с формой. */
const TITLE_OFFSET = 0.17;

type LoginProblem = { field: 'phone' | 'password' | null; text: string };

function LoginForm() {
  const ui = useAuthUi();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<LoginProblem | null>(null);
  const [loading, setLoading] = useState(false);

  const login = async () => {
    if (!PHONE_REGEX.test(phone)) {
      return setProblem({ field: 'phone', text: 'Введите корректный номер телефона в формате +7 XXX XXX XX XX' });
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return setProblem({ field: 'password', text: `Пароль должен содержать минимум ${MIN_PASSWORD_LENGTH} символов` });
    }

    setLoading(true);
    setProblem(null);
    try {
      const authData = await loginWithPhone(phone, password);
      const user = await getCurrentUser(authData.token);
      useAuthStore.getState().setAuth(authData.token, authData.role ?? 'client', user, authData.refresh_token ?? null);
      useRegistrationStore.getState().finish();
      // Вошли по временному паролю: дальше ведёт TemporaryPasswordGate, он же потом откроет отложенный переход.
      if (user.must_change_password) return;

      const next = consumePostAuthHref('/(tabs)');
      if (next === '/(tabs)') router.replace('/(tabs)');
      else openAppHref(router, String(next));
    } catch (error) {
      if (error instanceof AccessSuspendedError) return useAuthStore.getState().suspend(error.suspension);
      setProblem({ field: null, text: error instanceof Error ? error.message : 'Произошла ошибка при входе. Попробуйте позже.' });
    } finally {
      setLoading(false);
    }
  };

  const register = () => {
    useRegistrationStore.getState().start();
    router.push('/register');
  };

  const openDemo = () => {
    useAuthStore.getState().setGuestAuth();
    useDeepLinkStore.getState().setPendingPostAuthHref(null);
    router.replace('/(tabs)');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.screen, { backgroundColor: ui.canvas }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Math.round(height * TITLE_OFFSET), paddingBottom: insets.bottom + 8 },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        showsVerticalScrollIndicator={false}
      >
        <Text accessibilityRole="header" style={[styles.title, { color: ui.fg() }]}>
          Вход в Workflow
        </Text>
        <AuthField
          label="Номер телефона"
          placeholder="+7 XXX XXX XX XX"
          value={phone}
          onChangeText={(text) => {
            setPhone(formatPhone(text));
            setProblem(null);
          }}
          invalid={problem?.field === 'phone'}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          style={styles.phone}
        />
        <AuthField
          label="Пароль"
          placeholder="• • • • • • • •"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setProblem(null);
          }}
          invalid={problem?.field === 'password'}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={login}
          labelAction={
            <Pressable onPress={() => router.push('/reset-password')} hitSlop={13} accessibilityRole="link">
              <Text style={[styles.forgotten, { color: ui.auth.link }]}>Забыли пароль?</Text>
            </Pressable>
          }
          style={styles.password}
        />
        {problem ? <AuthProblem>{problem.text}</AuthProblem> : null}
        <AuthButton look="login" title={loading ? 'Вход…' : 'Войти'} onPress={login} busy={loading} style={styles.submit} />
        <AuthPrompt question="Нет аккаунта?" action="Зарегистрироваться" onPress={register} style={styles.register} />
        <View style={styles.footer}>
          <QuietLink title="Открыть демо-режим" onPress={openDemo} />
          <QuietLink title="Политика конфиденциальности" onPress={() => router.push('/privacy')} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function QuietLink({ title, onPress }: { title: string; onPress: () => void }) {
  const ui = useAuthUi();
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={({ pressed }) => [styles.quiet, pressed && styles.pressed]}>
      <Text style={[styles.quietLabel, { color: ui.auth.placeholder }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 20 },
  title: { fontSize: 28, lineHeight: 37, fontWeight: '600' },
  phone: { marginTop: 38 },
  password: { marginTop: 28 },
  forgotten: { fontSize: 14, lineHeight: 18, fontWeight: '500' },
  submit: { marginTop: 24 },
  register: { marginTop: 17 },
  footer: { flexGrow: 1, justifyContent: 'flex-end', paddingTop: 24 },
  quiet: { minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  quietLabel: { fontSize: 14, lineHeight: 21 },
  pressed: { opacity: 0.6 },
});
