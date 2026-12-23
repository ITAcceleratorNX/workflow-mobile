import { useState } from 'react';

import { useSubmission } from '@/hooks/use-submission';
import { refusalText } from '@/lib/organizations/form';
import { workspaceSwitch } from '@/lib/workspace-switch';

/** Вход в панель Администратора организации. После согласия сервиса приложение открывается заново, до этого кнопка занята. */
export function useAdminPanelEntry(organizationId: number, onRefused: () => void) {
  const { saving, submit } = useSubmission();
  const [message, setMessage] = useState('');

  const enter = async () => {
    const result = await submit(() => {
      setMessage('');
      return workspaceSwitch.openPanel(organizationId);
    });
    if (!result || result.ok) return;
    setMessage(refusalText(result, { failed: 'Не удалось открыть панель Администратора. Повторите попытку.' }));
    onRefused();
  };

  return { entering: saving, message, enter };
}
