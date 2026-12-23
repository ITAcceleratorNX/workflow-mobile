/**
 * С какой организацией работает Руководитель TMK и открыта ли её панель Администратора. Хранится рядом со входом
 * (stores/auth-store), поэтому новый вход и выход её сбрасывают. null — выбрана своя организация, TMK Limited.
 */
export interface Workspace {
  organizationId: number;
  organizationName: string;
  /** Открыта панель Администратора этой организации. */
  adminPanel: boolean;
}

/** Заголовки выбора для каждого запроса к API: сервис выбор не хранит. Для остальных ролей они ничего не меняют. */
export function workspaceHeaders(workspace: Workspace | null): Record<string, string> {
  if (!workspace) return {};
  return {
    'X-Organization-Id': String(workspace.organizationId),
    ...(workspace.adminPanel ? { 'X-Admin-Panel': 'true' } : {}),
  };
}
