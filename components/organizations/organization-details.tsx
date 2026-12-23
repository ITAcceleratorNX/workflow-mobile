import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { useAdminPanelEntry } from '@/hooks/use-admin-panel-entry';
import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { organizationsApi } from '@/lib/organizations-api';
import { appointmentNotice } from '@/lib/organizations/card';
import type { AppointedAdministrator, IssuedPassword, OrganizationCard } from '@/lib/organizations/types';

import { AdministratorAccess, ONE_TIME_PASSWORD } from './administrator-access';
import { ConfirmAction } from './confirm-action';
import { OrganizationButton } from './organization-button';
import { OrganizationNotice } from './organization-notice';
import { AdministratorsPanel, OfficesPanel } from './organization-panels';
import { OrganizationSheet, useSheetLock } from './organization-sheet';
import { ReplaceAdministrator } from './replace-administrator';

/** Что открыто в шторке. Временный пароль — на один показ: после закрытия его нет нигде. */
type CardSheet = { step: 'replace' } | { step: 'issue' } | { step: 'appointed' | 'issued'; password: IssuedPassword; text: string };

const SHEET_TITLES: Record<CardSheet['step'], string> = {
  replace: 'Заменить Администратора',
  issue: 'Выдать новый временный пароль?',
  appointed: 'Администратор заменён',
  issued: 'Новый временный пароль',
};

interface OrganizationDetailsProps {
  organization: OrganizationCard;
  /** Карточка из ответа сервиса на действие. */
  onChanged: (organization: OrganizationCard) => void;
  /** Действие не удалось, и данные на экране могли устареть. */
  onStale: () => void;
}

/** Содержимое карточки и шторка её действий. */
export function OrganizationDetails({ organization, onChanged, onStale }: OrganizationDetailsProps) {
  const [sheet, setSheet] = useState<CardSheet | null>(null);
  const [notice, setNotice] = useState('');
  const panel = useAdminPanelEntry(organization.id, onStale);

  const start = (step: 'replace' | 'issue') => {
    setNotice('');
    setSheet({ step });
  };
  const close = () => setSheet(null);
  const showReplaced = (replaced: AppointedAdministrator, isNewPerson: boolean) => {
    const { temporary_password, ...card } = replaced;
    const text = appointmentNotice(replaced, isNewPerson);
    onChanged(card);
    setNotice(text);
    setSheet(temporary_password === undefined ? null : { step: 'appointed', password: { user_id: card.admins[0].id, temporary_password }, text });
  };
  const showIssued = (password: IssuedPassword) => {
    setSheet({ step: 'issued', password, text: organization.name });
    // Администратора тем временем могли сменить: его телефон — из новой карточки.
    onStale();
  };

  const { id, status, usage, admins } = organization;
  const editable = !usage.unlimited && status === 'active';

  return (
    <>
      <AdministratorsPanel
        organization={organization}
        onReplace={editable ? () => start('replace') : undefined}
        onIssuePassword={editable && admins[0]?.must_change_password ? () => start('issue') : undefined}
      />
      {notice && !sheet ? <OrganizationNotice tone="done">{notice}</OrganizationNotice> : null}
      <OfficesPanel organization={organization} />
      {panel.message ? <OrganizationNotice tone="failed">{panel.message}</OrganizationNotice> : null}
      {status === 'active' ? (
        <OrganizationButton title="Открыть панель Администратора" busy={panel.entering} onPress={panel.enter} />
      ) : (
        <OrganizationNotice tone="warning">Организация заблокирована: войти в неё нельзя. Восстановить доступ можно в веб-версии.</OrganizationNotice>
      )}

      {sheet ? (
        <OrganizationSheet title={SHEET_TITLES[sheet.step]} centered={sheet.step === 'replace'} onClose={close}>
          {sheet.step === 'replace' ? (
            <ReplaceAdministrator organization={organization} onCancel={close} onReplaced={showReplaced} onRefused={onStale} />
          ) : sheet.step === 'issue' ? (
            // Прежний пароль потеряли, а сменить его Администратор ещё не успел.
            <ConfirmAction
              text="Прежний пароль Администратора перестанет действовать, а его сеансы завершатся."
              label="Выдать пароль"
              savingLabel="Выдача…"
              failed="Не удалось выдать пароль. Повторите попытку."
              send={() => organizationsApi.issuePassword(id)}
              onDone={showIssued}
              onRefused={onStale}
              onCancel={close}
            />
          ) : 'password' in sheet ? (
            <IssuedAccess
              text={sheet.text}
              phone={admins.find((admin) => admin.id === sheet.password.user_id)?.phone}
              password={sheet.password.temporary_password}
              warning={
                sheet.step === 'appointed'
                  ? 'Пароль показывается только один раз. Скопируйте его перед закрытием окна и передайте новому Администратору.'
                  : ONE_TIME_PASSWORD
              }
              onClose={close}
            />
          ) : null}
        </OrganizationSheet>
      ) : null}
    </>
  );
}

interface IssuedAccessProps {
  /** Кто стал Администратором или чья это организация. */
  text: string;
  phone: string | null | undefined;
  password: string;
  warning: string;
  onClose: () => void;
}

/** Пароль закрывает только «Закрыть»: случайное касание фона его бы потеряло. */
function IssuedAccess({ text, phone, password, warning, onClose }: IssuedAccessProps) {
  const ui = useOrganizationUi();
  useSheetLock(true);
  return (
    <>
      <Text style={[styles.text, { color: ui.fg(0.8) }]}>{text}</Text>
      <AdministratorAccess phone={phone} password={password} />
      <OrganizationNotice tone="warning">{warning}</OrganizationNotice>
      <OrganizationButton look="sheet" title="Закрыть" onPress={onClose} />
    </>
  );
}

const styles = StyleSheet.create({ text: { fontSize: 15, lineHeight: 21 } });
