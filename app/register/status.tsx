import { Redirect, useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthResultScreen } from '@/components/auth/auth-result';
import { AuthProblem } from '@/components/auth/auth-screen';
import { OfficeCard } from '@/components/registration/office-card';
import { useRegistrationStatus } from '@/hooks/use-registration-status';
import { useRegistrationStore } from '@/stores/registration-store';

export default function RegistrationStatusScreen() {
  const token = useRegistrationStore((state) => state.confirmation?.token);
  const status = useRegistrationStore((state) => state.request?.status);
  if (!token) return <Redirect href="/register" />;
  if (!status) return <Redirect href="/login" />;
  return status === 'pending' ? <Waiting token={token} /> : <Decision approved={status === 'approved'} />;
}

function Waiting({ token }: { token: string }) {
  const router = useRouter();
  const office = useRegistrationStore((state) => state.request?.office);
  const { checking, answered, problem, check } = useRegistrationStatus(token);
  return (
    <AuthResultScreen
      look="waiting"
      glyph="waiting"
      title="Запрос отправлен"
      text={'Администратор проверит ваши данные. Проверка может занять время.\nВернитесь позже, чтобы узнать статус.'}
    >
      {office ? <OfficeCard office={office} style={styles.office} /> : null}
      {problem ? <AuthProblem>{problem}</AuthProblem> : null}
      {answered ? (
        <AuthButton title="Запрос ещё на проверке" tone="result" onPress={check} disabled style={styles.check} />
      ) : (
        <AuthButton title={checking ? 'Проверяем…' : 'Проверить статус'} onPress={check} busy={checking} style={styles.check} />
      )}
      <AuthButton title="Вернуться ко входу" tone="link" onPress={() => router.dismissTo('/login')} style={styles.link} />
    </AuthResultScreen>
  );
}

function Decision({ approved }: { approved: boolean }) {
  const router = useRouter();
  const markSeen = useRegistrationStore((state) => state.markSeen);
  const leave = () => {
    markSeen();
    router.dismissTo('/login');
  };
  return approved ? (
    <AuthResultScreen place="center" glyph="done" tone="success" title="Регистрация подтверждена" text="Теперь вы можете войти в Workflow.">
      <AuthButton title="Продолжить" onPress={leave} style={styles.leave} />
    </AuthResultScreen>
  ) : (
    <AuthResultScreen place="center" glyph="refused" tone="danger" title="Запрос отклонён." text="Обратитесь к администрации вашего БЦ.">
      <AuthButton title="Вернуться ко входу" onPress={leave} style={styles.leave} />
    </AuthResultScreen>
  );
}

const styles = StyleSheet.create({
  office: { marginTop: 24 },
  check: { marginTop: 20 },
  link: { marginTop: 10 },
  leave: { marginTop: 25 },
});
