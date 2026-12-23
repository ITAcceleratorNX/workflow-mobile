import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { useSubmission } from '@/hooks/use-submission';
import { organizationsApi } from '@/lib/organizations-api';
import { refusalText } from '@/lib/organizations/form';
import type { IssuedPassword } from '@/lib/organizations/types';

import { OrganizationButton } from './organization-button';
import { OrganizationNotice } from './organization-notice';
import { useSheetLock } from './organization-sheet';

interface IssuePasswordProps {
  organizationId: number;
  onCancel: () => void;
  onIssued: (password: IssuedPassword) => void;
  onRefused: () => void;
}

/** «Выдать новый временный пароль?»: прежний потеряли, а сменить его Администратор ещё не успел. */
export function IssuePassword({ organizationId, onCancel, onIssued, onRefused }: IssuePasswordProps) {
  const ui = useOrganizationUi();
  const { saving, submit } = useSubmission();
  const [message, setMessage] = useState('');
  useSheetLock(saving);

  const issue = async () => {
    const result = await submit(() => {
      setMessage('');
      return organizationsApi.issuePassword(organizationId);
    });
    if (!result) return;
    if (result.ok) {
      onIssued(result.data);
      return;
    }
    setMessage(refusalText(result, { failed: 'Не удалось выдать пароль. Повторите попытку.' }));
    onRefused();
  };

  return (
    <>
      <Text style={[styles.text, { color: ui.fg(0.8) }]}>
        Прежний пароль Администратора перестанет действовать, а его сеансы завершатся.
      </Text>
      {message ? <OrganizationNotice tone="failed">{message}</OrganizationNotice> : null}
      <View style={styles.actions}>
        <OrganizationButton look="sheet" title={saving ? 'Выдача…' : 'Выдать пароль'} busy={saving} onPress={issue} />
        <OrganizationButton look="sheet" tone="text" title="Отмена" disabled={saving} onPress={onCancel} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 15, lineHeight: 21 },
  actions: { gap: 4 },
});
