import { useContext } from 'react';
import { StyleSheet, View } from 'react-native';

import { OrganizationButton } from './organization-button';
import { InSheet } from './organization-field';
import { OrganizationNotice } from './organization-notice';

interface FormActionsProps {
  label: string;
  /** Подпись, пока идёт отправка. */
  savingLabel: string;
  saving: boolean;
  /** Почему не получилось; пусто — отказа не было. */
  message: string;
  onSubmit: () => void;
  onCancel: () => void;
}

/** Конец формы или вопроса: причина отказа, главное действие и «Отмена». */
export function FormActions({ label, savingLabel, saving, message, onSubmit, onCancel }: FormActionsProps) {
  const inSheet = useContext(InSheet);
  const look = inSheet ? 'sheet' : 'screen';
  return (
    <>
      {message ? <OrganizationNotice tone="failed">{message}</OrganizationNotice> : null}
      <View style={inSheet ? styles.sheet : styles.screen}>
        <OrganizationButton look={look} title={saving ? savingLabel : label} busy={saving} onPress={onSubmit} />
        <OrganizationButton look={look} tone="text" title="Отмена" disabled={saving} onPress={onCancel} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({ sheet: { gap: 4 }, screen: { gap: 16 } });
