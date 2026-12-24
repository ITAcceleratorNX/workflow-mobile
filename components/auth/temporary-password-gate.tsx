import type { ReactNode } from 'react';

import { TemporaryPasswordForm } from '@/components/auth/temporary-password-form';
import { useAuthStore } from '@/stores/auth-store';

/**
 * Вошли по временному паролю: вместо приложения открыта его смена, откуда бы ни пришёл переход — из ссылки, push или
 * виджета. Сервис до смены тоже отвечает отказом, поэтому экраны не монтируются и лишних запросов не шлют.
 */
export function TemporaryPasswordGate({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  return user?.must_change_password ? <TemporaryPasswordForm user={user} /> : children;
}
