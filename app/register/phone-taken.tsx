import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthResultScreen } from '@/components/auth/auth-result';
import { useRegistrationStore } from '@/stores/registration-store';

/** У номера уже есть аккаунт. В какой он организации, не говорим. */
export default function RegistrationPhoneTakenScreen() {
  const router = useRouter();
  const phone = useRegistrationStore((state) => state.phone);
  return (
    <AuthResultScreen glyph="done" title="Номер уже занят" text="Войдите с паролем или восстановите доступ.">
      <AuthButton title="Войти" onPress={() => router.dismissTo('/login')} style={styles.action} />
      <AuthButton
        title="Забыли пароль?"
        tone="link"
        onPress={() => router.push({ pathname: '/reset-password', params: { phone } })}
        style={styles.link}
      />
    </AuthResultScreen>
  );
}

const styles = StyleSheet.create({ action: { marginTop: 25 }, link: { marginTop: 10 } });
