import type { ApiResponse } from '@/lib/api-transport';
import { LEAVING_WAIT_MS, waitAtMost } from '@/lib/wait-at-most';
import { sectionRoot, type ChosenOrganization, type Workspace } from '@/lib/workspace';

import type { OrganizationReference } from './types';

interface WorkspaceSwitchDependencies {
  api: Record<'select' | 'openPanel' | 'closePanel', (id: number) => Promise<ApiResponse<OrganizationReference>>>;
  /** Своя организация Руководителя: её в запросах не называют. */
  ownOrganizationId: () => number | undefined;
  workspace: () => Workspace | null;
  save: (workspace: Workspace | null) => void;
  /** Закрывает все экраны и открывает приложение на этом: прежние данные и опоздавшие ответы исчезают вместе с ними. */
  reopen: (path: string) => void;
}

/** Главный раздел панели — управление БЦ. */
const PANEL_HOME = '/admin-worker/office';

/** Организацию заблокировали, пока список был на экране. */
const BLOCKED = { ok: false, status: 409, error: 'Организация заблокирована', code: 'ORGANIZATION_BLOCKED' } as const;

const chosen = ({ id, name }: OrganizationReference): ChosenOrganization => ({ organizationId: id, organizationName: name });

/**
 * Смена рабочей организации и панель Администратора. Прежний выбор действует, пока сервис не подтвердит новый: при отказе
 * на экране ничего не меняется.
 */
export function createWorkspaceSwitch({ api, ownOrganizationId, workspace, save, reopen }: WorkspaceSwitchDependencies) {
  const enter = async (
    request: Promise<ApiResponse<OrganizationReference>>,
    next: (organization: OrganizationReference) => Workspace | null,
    path: string,
  ) => {
    const result = await request;
    if (!result.ok) return result;
    if (result.data.status === 'blocked') return BLOCKED;
    save(next(result.data));
    reopen(path);
    return result;
  };

  return {
    /** Выбор в переключателе. `pathname` — экран, на котором он открыт. */
    select: (id: number, pathname: string) =>
      enter(
        api.select(id),
        (organization) => (organization.id === ownOrganizationId() ? null : { ...chosen(organization), adminPanel: false }),
        sectionRoot(pathname),
      ),

    /** Из карточки организации — в её панель. */
    openPanel(id: number) {
      const current = workspace();
      const cabinet = current && { organizationId: current.organizationId, organizationName: current.organizationName };
      return enter(api.openPanel(id), (organization) => ({ ...chosen(organization), adminPanel: true, cabinet }), PANEL_HOME);
    },

    /** «В кабинет руководителя»: в карточку этой организации. Сервис только запоминает выход, поэтому отказ и плохая связь не держат в панели. */
    async leavePanel() {
      const current = workspace();
      if (!current?.adminPanel) return;
      await waitAtMost(api.closePanel(current.organizationId), LEAVING_WAIT_MS);
      save(current.cabinet ? { ...current.cabinet, adminPanel: false } : null);
      reopen(`/organizations/${current.organizationId}`);
    },
  };
}
