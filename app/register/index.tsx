import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthField } from '@/components/auth/auth-field';
import { AuthPrompt } from '@/components/auth/auth-prompt';
import { AuthProblem, AuthScreen } from '@/components/auth/auth-screen';
import { OfficeCard } from '@/components/registration/office-card';
import { useVerificationCode } from '@/hooks/use-verification-code';
import { formatPhone, PHONE_REGEX } from '@/lib/registration';
import { useRegistrationStore } from '@/stores/registration-store';

/** Телефон — первый шаг. По приглашению над ним уже стоит выбранный БЦ. */
export default function RegistrationPhoneScreen() {
  const router = useRouter();
  const phone = useRegistrationStore((state) => state.phone);
  const setPhone = useRegistrationStore((state) => state.setPhone);
  const invitation = useRegistrationStore((state) => state.invitation);
  const office = useRegistrationStore((state) => state.office);
  const { sending, problem, send, clearProblem } = useVerificationCode();
  const invited = invitation && !invitation.lost ? office : null;

  const openLogin = () => router.dismissTo('/login');
  const requestCode = async () => {
    if (await send()) router.push('/register/code');
  };
  const changePhone = (text: string) => {
    clearProblem();
    setPhone(formatPhone(text));
  };

  return (
    <AuthScreen
      title="Регистрация"
      subtitle={
        invited
          ? undefined
          : invitation
            ? 'Не удалось определить БЦ. Подтвердите телефон, затем выберите город и БЦ.'
            : 'Введите номер телефона, чтобы получить код по SMS.'
      }
      onBack={invited ? undefined : openLogin}
    >
      {invited ? (
        <>
          <OfficeCard office={invited} style={styles.office} />
          <AuthButton title="Изменить БЦ" tone="link" onPress={() => router.push('/register/office')} style={styles.changeOffice} />
        </>
      ) : null}
      <AuthField
        look="step"
        label="Телефон"
        placeholder="+7 XXX XXX XX XX"
        value={phone}
        onChangeText={changePhone}
        editable={!sending}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        style={invited ? styles.phoneUnderOffice : styles.phone}
      />
      {problem ? <AuthProblem>{problem}</AuthProblem> : null}
      <AuthButton
        title={sending ? 'Отправка…' : problem ? 'Повторить' : 'Получить код'}
        onPress={requestCode}
        disabled={!PHONE_REGEX.test(phone)}
        busy={sending}
        style={styles.submit}
      />
      {invited ? (
        <AuthPrompt question="Уже есть аккаунт?" action="Войти" onPress={openLogin} style={styles.link} />
      ) : (
        <AuthButton title="Войти" tone="link" onPress={openLogin} style={styles.link} />
      )}
      {invitation?.lost ? (
        <AuthButton
          title="Вернуться к приглашению"
          tone="link"
          onPress={() => router.replace({ pathname: '/i/[code]', params: { code: invitation.code } })}
          style={styles.link}
        />
      ) : null}
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  office: { marginTop: 20 },
  changeOffice: { marginTop: 12 },
  phone: { marginTop: 20 },
  phoneUnderOffice: { marginTop: 10 },
  submit: { marginTop: 16 },
  link: { marginTop: 10 },
});
