import { useEffect } from 'react';

import { organizationsApi } from '@/lib/organizations-api';
import { renamed } from '@/lib/workspace';
import { useAuthStore } from '@/stores/auth-store';

/**
 * Организация, с которой работает Руководитель. Сразу — сохранённая, следом — с сервера: её могли переименовать, а у
 * вошедших до появления организаций она не сохранена.
 */
export function useOrganizationName(): string | undefined {
  const name = useAuthStore(({ account, workspace }) => workspace?.organizationName ?? account?.organization?.name);

  useEffect(() => {
    const controller = new AbortController();
    void organizationsApi.current(controller.signal).then((result) => {
      if (!result.ok) return;
      const { id, name: actual } = result.data;
      const { workspace, account, setWorkspace, updateUser } = useAuthStore.getState();
      if ((workspace?.organizationName ?? account?.organization?.name) === actual) return;
      if (workspace) setWorkspace(renamed(workspace, { id, name: actual }));
      else updateUser({ organization: { id, name: actual } });
    });
    return () => controller.abort();
  }, []);

  return name;
}
