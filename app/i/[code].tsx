import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthResultScreen } from '@/components/auth/auth-result';
import { PageLoader } from '@/components/ui';
import { useAuthUi } from '@/hooks/use-auth-ui';
import { useHydrated } from '@/hooks/use-hydrated';
import { useLoaded } from '@/hooks/use-loaded';
import { clientRegistrationApi } from '@/lib/client-registration-api';
import { hasOpenRequest } from '@/lib/client-registration/progress';
import { useAuthStore } from '@/stores/auth-store';
import { useRegistrationStore } from '@/stores/registration-store';

/** Ссылка-приглашение и QR-код БЦ: `https://app.tmk-workflow.kz/i/<код>` или `workflowmobile://i/<код>`. */
export default function InvitationScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const accountRead = useHydrated(useAuthStore);
  const registrationRead = useHydrated(useRegistrationStore);
  const signedIn = useAuthStore((state) => state.token !== null && !state.isGuest);
  const waiting = useRegistrationStore(hasOpenRequest);

  if (!accountRead || !registrationRead) return <Loading />;
  if (signedIn) return <AlreadySignedIn />;
  if (waiting) return <Redirect href="/register/status" />;
  return <Invitation key={code} code={code} />;
}

function Invitation({ code }: { code: string }) {
  const router = useRouter();
  const load = useCallback((signal: AbortSignal) => clientRegistrationApi.invitation(code, signal), [code]);
  const { data, failure } = useLoaded(load);
  const unavailable = failure?.status === 404;

  /** Регистрация начинается заново: шаги, которые были открыты до приглашения, под ней не остаются. */
  const openRegistration = useCallback(() => {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/register');
  }, [router]);

  useEffect(() => {
    if (unavailable || !(data || failure)) return;
    useRegistrationStore.getState().openInvitation(code, data?.office ?? null);
    openRegistration();
  }, [code, data, failure, openRegistration, unavailable]);

  if (!unavailable) return <Loading />;

  const findManually = () => {
    useRegistrationStore.getState().start();
    openRegistration();
  };
  return (
    <AuthResultScreen
      glyph="refused"
      tone="danger"
      title="Регистрация по этому приглашению недоступна"
      text="Выберите доступный бизнес-центр вручную или войдите в существующий аккаунт."
    >
      <AuthButton title="Найти БЦ вручную" onPress={findManually} style={styles.action} />
      <AuthButton title="Войти" tone="link" onPress={() => router.dismissTo('/login')} style={styles.link} />
    </AuthResultScreen>
  );
}

/** Приглашение ничего не меняет у того, кто уже вошёл: ни организацию, ни права. */
function AlreadySignedIn() {
  const router = useRouter();
  return (
    <AuthResultScreen
      glyph="done"
      title="Вы уже вошли"
      text="Приглашение не изменит вашу организацию и права доступа. Новый запрос не отправлен."
    >
      <AuthButton
        title="Вернуться в приложение"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
        style={styles.action}
      />
    </AuthResultScreen>
  );
}

function Loading() {
  const ui = useAuthUi();
  return (
    <View accessibilityLabel="Открываем приглашение" style={[styles.loading, { backgroundColor: ui.canvas }]}>
      <PageLoader />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  action: { marginTop: 25 },
  link: { marginTop: 10 },
});
