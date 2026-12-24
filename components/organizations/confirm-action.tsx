import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { useSubmission } from '@/hooks/use-submission';
import type { RequestFailure } from '@/lib/api-errors';
import type { ApiResponse } from '@/lib/api-transport';
import { refusalText } from '@/lib/organizations/form';

import { FormActions } from './form-actions';
import { useSheetLock } from './organization-sheet';

interface ConfirmActionProps<T> {
  /** Что изменится. */
  text: string;
  label: string;
  savingLabel: string;
  /** Сбой: что не получилось и что делать. */
  failed: string;
  send: () => Promise<ApiResponse<T>>;
  onDone: (result: T) => void;
  onRefused: (failure: RequestFailure) => void;
  onCancel: () => void;
}

/** Вопрос перед действием — содержимое шторки. Отказ объясняет здесь же, повторить можно тем же касанием. */
export function ConfirmAction<T>({ text, label, savingLabel, failed, send, onDone, onRefused, onCancel }: ConfirmActionProps<T>) {
  const ui = useOrganizationUi();
  const { saving, submit } = useSubmission();
  const [message, setMessage] = useState('');
  useSheetLock(saving);

  const confirm = async () => {
    const result = await submit(() => {
      setMessage('');
      return send();
    });
    if (!result) return;
    if (result.ok) {
      onDone(result.data);
      return;
    }
    setMessage(refusalText(result, { failed }));
    onRefused(result);
  };

  return (
    <>
      <Text style={[styles.text, { color: ui.fg(0.8) }]}>{text}</Text>
      <FormActions label={label} savingLabel={savingLabel} saving={saving} message={message} onSubmit={confirm} onCancel={onCancel} />
    </>
  );
}

const styles = StyleSheet.create({ text: { fontSize: 15, lineHeight: 21 } });
