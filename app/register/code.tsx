import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthField } from '@/components/auth/auth-field';
import { AuthProblem, AuthScreen } from '@/components/auth/auth-screen';
import { OfficeCard } from '@/components/registration/office-card';
import { useAuthUi } from '@/hooks/use-auth-ui';
import { useCountdown } from '@/hooks/use-countdown';
import { useRegistrationSteps } from '@/hooks/use-registration-steps';
import { useSubmission } from '@/hooks/use-submission';
import { useVerificationCode } from '@/hooks/use-verification-code';
import { confirmCodeProblem, type CodeProblem } from '@/lib/client-registration/problems';
import { clientRegistrationApi } from '@/lib/client-registration-api';
import { hasOpenRequest } from '@/lib/client-registration/progress';
import { useRegistrationStore } from '@/stores/registration-store';

const CODE_LENGTH = 6;

const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

export default function RegistrationCodeScreen() {
  const ui = useAuthUi();
  const router = useRouter();
  const openSteps = useRegistrationSteps();
  const phone = useRegistrationStore((state) => state.phone);
  const office = useRegistrationStore((state) => (state.invitation ? state.office : null));
  const resendIn = useCountdown(useRegistrationStore((state) => state.resendAt));
  const { saving: checking, submit } = useSubmission();
  const resending = useVerificationCode();
  const [code, setCode] = useState('');
  const [refusal, setRefusal] = useState<CodeProblem | null>(null);

  if (!phone) return <Redirect href="/register" />;

  const problem = refusal?.text ?? resending.problem;

  const confirm = async () => {
    const result = await submit(() => clientRegistrationApi.confirmPhone(phone, code));
    if (!result) return;
    if (!result.ok) return setRefusal(confirmCodeProblem(result));
    useRegistrationStore.getState().confirmPhone(result.data);
    const registration = useRegistrationStore.getState();
    if (hasOpenRequest(registration)) openSteps('status');
    else if (registration.office) openSteps('index', 'city', 'office', 'profile');
    else openSteps('index', 'city');
  };

  const changeCode = (text: string) => {
    setCode(text.replace(/\D/g, '').slice(0, CODE_LENGTH));
    setRefusal(null);
    resending.clearProblem();
  };

  const resend = () => {
    changeCode('');
    void resending.send();
  };

  return (
    <AuthScreen title="Код из SMS" subtitle={`Отправили код на ${phone}`} onBack={router.back}>
      {office ? <OfficeCard office={office} style={styles.office} /> : null}
      <AuthField
        look="step"
        label="Код подтверждения"
        placeholder="Введите код"
        value={code}
        onChangeText={changeCode}
        editable={!checking}
        invalid={refusal?.kind === 'invalid'}
        keyboardType="number-pad"
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        autoFocus
        style={office ? styles.codeUnderOffice : styles.code}
      />
      {problem ? <AuthProblem>{problem}</AuthProblem> : null}
      <AuthButton
        title={checking ? 'Проверка…' : 'Подтвердить'}
        onPress={confirm}
        disabled={code.length < CODE_LENGTH || refusal?.kind === 'invalid' || refusal?.kind === 'expired'}
        idle={refusal?.kind === 'expired' ? 'neutral' : 'dim'}
        busy={checking}
        style={styles.submit}
      />
      {resendIn > 0 && !refusal ? (
        <Text style={[styles.countdown, { color: ui.auth.muted }]}>Повторная отправка через {clock(resendIn)}</Text>
      ) : (
        <AuthButton title="Отправить код повторно" tone="link" onPress={resend} disabled={resending.sending} style={styles.link} />
      )}
      <AuthButton title="Изменить номер" tone="link" onPress={router.back} style={styles.link} />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  office: { marginTop: 20 },
  code: { marginTop: 20 },
  codeUnderOffice: { marginTop: 12 },
  submit: { marginTop: 16 },
  countdown: { marginTop: 10, marginBottom: 6, fontSize: 14, lineHeight: 19, fontVariant: ['tabular-nums'] },
  link: { marginTop: 10 },
});
