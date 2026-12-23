import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { copyText } from '@/lib/clipboard';

import { OrganizationValue } from './organization-field';
import { OrganizationGlyph } from './organization-glyph';
import { OrganizationNotice } from './organization-notice';

export const ONE_TIME_PASSWORD = 'Временный пароль показывается только один раз. Скопируйте его перед закрытием окна.';

interface AdministratorAccessProps {
  phone: string | null | undefined;
  /** undefined — сервис его уже показывал. */
  password: string | undefined;
}

/** Доступ Администратора: телефон и временный пароль, который больше нигде не увидеть. */
export function AdministratorAccess({ phone, password }: AdministratorAccessProps) {
  return (
    <>
      <OrganizationValue label="Телефон">{phone ?? '—'}</OrganizationValue>
      {password === undefined ? null : <PasswordToCopy password={password} />}
    </>
  );
}

function PasswordToCopy({ password }: { password: string }) {
  const ui = useOrganizationUi();
  const [copied, setCopied] = useState<boolean | null>(null);
  return (
    <>
      <OrganizationValue
        label="Временный пароль"
        action={
          <Pressable
            onPress={() => setCopied(copyText(password))}
            accessibilityRole="button"
            accessibilityLabel="Скопировать пароль"
            style={({ pressed }) => [styles.copy, pressed && { backgroundColor: ui.fg(0.08) }]}
          >
            <OrganizationGlyph name="copy" color={ui.org.notice} />
          </Pressable>
        }
      >
        {password}
      </OrganizationValue>
      {copied === null ? null : (
        <OrganizationNotice tone={copied ? 'done' : 'failed'}>
          {copied ? 'Пароль скопирован' : 'Не удалось скопировать. Нажмите на пароль и удерживайте, чтобы скопировать его вручную.'}
        </OrganizationNotice>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  copy: { width: 40, height: 40, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
});
