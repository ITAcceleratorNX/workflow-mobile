import { Redirect, Stack, useRouter } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthField } from '@/components/auth/auth-field';
import { AuthProblem, AuthScreen } from '@/components/auth/auth-screen';
import { OfficeCard } from '@/components/registration/office-card';
import { SelectField } from '@/components/registration/select-field';
import { useAuthUi } from '@/hooks/use-auth-ui';
import { useOfficeCatalog } from '@/hooks/use-office-catalog';
import { useRegistrationForm } from '@/hooks/use-registration-form';
import type { SubmitProblem } from '@/lib/client-registration/problems';
import { OTHER_COMPANY, ROLE_OPTIONS } from '@/lib/client-registration/profile';
import { confirmedToken } from '@/lib/client-registration/progress';
import type { RegistrationOffice } from '@/lib/client-registration/types';
import { useRegistrationStore } from '@/stores/registration-store';

export default function RegistrationProfileScreen() {
  const token = useRegistrationStore(confirmedToken);
  const office = useRegistrationStore((state) => state.office);
  if (!token || !office) return <Redirect href="/register" />;
  return <ProfileForm token={token} office={office} />;
}

/** Что делает кнопка под сообщением: форма уже заполнена, поэтому отправка заменяется выходом из положения. */
const NEXT_ACTION: Record<SubmitProblem['next'], string> = {
  edit: 'Отправить запрос',
  retry: 'Повторить',
  office: 'Выбрать другой БЦ',
  phone: 'Подтвердить номер',
};

const GROUP = {
  client: { label: 'Компания', hint: 'Выберите компанию' },
  executor: { label: 'Категория услуг', hint: 'Выберите категорию' },
};

/** Что в поле компании или категории, пока ничего не выбрано. */
function groupHint(role: keyof typeof GROUP, { loading, failed, options }: ReturnType<typeof useRegistrationForm>['groups']): string {
  if (loading) return 'Загружаем список…';
  if (failed) return 'Не загрузилось. Нажмите, чтобы повторить';
  // Среди компаний всегда есть «Другое», а без категорий исполнителю выбирать нечего.
  return options.length ? GROUP[role].hint : 'В этом БЦ пока нет категорий';
}

function ProfileForm({ token, office }: { token: string; office: RegistrationOffice }) {
  const ui = useAuthUi();
  const router = useRouter();
  const phone = useRegistrationStore((state) => state.phone);
  const { reload: reloadOffices } = useOfficeCatalog();
  const { profile, change, group, groups, ready, sending, problem, send } = useRegistrationForm(token, office);
  const [shown, setShown] = useState(false);
  // Уйти посреди отправки — не узнать, дошёл ли запрос.
  usePreventRemove(sending, () => {});

  const next = problem?.next ?? 'edit';
  const changeOffice = () => router.back();
  const act = () => {
    if (next === 'phone') return router.dismissTo('/register');
    if (next !== 'office') return send();
    void reloadOffices();
    changeOffice();
  };
  const passwordInput = {
    secureTextEntry: !shown,
    editable: !sending,
    autoCapitalize: 'none',
    autoComplete: 'new-password',
    textContentType: 'newPassword',
  } as const;

  return (
    <AuthScreen title="Регистрация" look="form" onBack={changeOffice} locked={sending}>
      <Stack.Screen options={{ gestureEnabled: !sending }} />
      <AuthField label="Номер телефона" value={phone} editable={false} style={styles.field} />
      <AuthField
        label="ФИО"
        placeholder="Ахметов Айдос Ерланұлы"
        value={profile.fullName}
        onChangeText={(fullName) => change({ fullName })}
        editable={!sending}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="done"
        maxLength={255}
        style={styles.field}
      />
      <View style={styles.officeHeading}>
        <Text style={[styles.officeLabel, { color: ui.fg() }]}>Бизнес-центр</Text>
        <Pressable onPress={changeOffice} disabled={sending} hitSlop={12} accessibilityRole="button">
          <Text style={[styles.officeLabel, { color: ui.auth.link }]}>Изменить БЦ</Text>
        </Pressable>
      </View>
      <OfficeCard office={office} style={styles.office} />
      <SelectField
        label="Роль"
        look="filled"
        chosen={ROLE_OPTIONS.find(({ id }) => id === profile.role) ?? null}
        options={ROLE_OPTIONS}
        onChoose={({ id: role }) => change({ role, group: null })}
        disabled={sending}
        style={styles.role}
      />
      <SelectField
        label={GROUP[profile.role].label}
        chosen={group}
        options={groups.options}
        onChoose={(chosen) => change({ group: chosen })}
        hint={groupHint(profile.role, groups)}
        onRetry={groups.failed ? groups.reload : undefined}
        disabled={sending || groups.loading || (!groups.failed && !groups.options.length)}
        style={styles.field}
      />
      {group?.id === OTHER_COMPANY.id ? (
        <AuthField
          label="Название компании"
          placeholder="Введите название вашей компании"
          value={profile.companyName}
          onChangeText={(companyName) => change({ companyName })}
          editable={!sending}
          returnKeyType="done"
          maxLength={255}
          style={styles.field}
        />
      ) : null}
      <AuthField
        {...passwordInput}
        label="Пароль"
        placeholder="Не короче 6 символов"
        value={profile.password}
        onChangeText={(password) => change({ password })}
        returnKeyType="done"
        action={
          <Pressable onPress={() => setShown(!shown)} accessibilityRole="button" accessibilityLabel={shown ? 'Скрыть пароль' : 'Показать пароль'} style={styles.toggle}>
            <Text style={[styles.toggleLabel, { color: ui.auth.link }]}>{shown ? 'Скрыть' : 'Показать'}</Text>
          </Pressable>
        }
        style={styles.field}
      />
      <AuthField
        {...passwordInput}
        label="Повторите пароль"
        placeholder="Тот же пароль"
        value={profile.repeatedPassword}
        onChangeText={(repeatedPassword) => change({ repeatedPassword })}
        returnKeyType="done"
        style={styles.field}
      />
      {problem ? <AuthProblem style={styles.problem}>{problem.text}</AuthProblem> : null}
      <AuthButton
        title={sending ? 'Отправка…' : NEXT_ACTION[next]}
        onPress={act}
        disabled={!ready && next !== 'office' && next !== 'phone'}
        busy={sending}
        style={problem ? styles.submitUnderProblem : styles.submit}
      />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  field: { marginTop: 16 },
  officeHeading: { marginTop: 21, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  officeLabel: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  office: { marginTop: 8 },
  role: { marginTop: 14 },
  toggle: { height: '100%', justifyContent: 'center', paddingHorizontal: 14 },
  toggleLabel: { fontSize: 14, lineHeight: 18, fontWeight: '500' },
  submit: { marginTop: 24 },
  problem: { marginTop: 11 },
  submitUnderProblem: { marginTop: 10 },
});
