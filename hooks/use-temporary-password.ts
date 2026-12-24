import { useCallback, useRef, useState } from 'react';

import { newPasswordProblem } from '@/lib/new-password';
import { changePassword } from '@/lib/profile-api';
import { signOut } from '@/lib/session';
import { useAuthStore } from '@/stores/auth-store';

/** Новый пароль вместо временного: после сохранения TemporaryPasswordGate сам открывает приложение. */
export function useTemporaryPassword() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  const save = useCallback(async () => {
    if (pending.current) return;
    const problem = newPasswordProblem(newPassword, confirmPassword);
    if (problem) {
      setError(problem);
      return;
    }

    pending.current = true;
    setSaving(true);
    setError('');
    const result = await changePassword({ newPassword });
    pending.current = false;
    setSaving(false);

    if (result.ok) useAuthStore.getState().updateUser({ must_change_password: false });
    else setError(result.error);
  }, [newPassword, confirmPassword]);

  const edit = (set: (value: string) => void) => (value: string) => {
    set(value);
    setError('');
  };

  return {
    newPassword,
    setNewPassword: edit(setNewPassword),
    confirmPassword,
    setConfirmPassword: edit(setConfirmPassword),
    error,
    saving,
    save,
    leave: () => void signOut(),
  };
}
