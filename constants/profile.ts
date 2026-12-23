export const ROLE_TRANSLATIONS: Record<string, string> = {
  client: 'Клиент',
  executor: 'Исполнитель',
  'admin-worker': 'Администратор офиса',
  'department-head': 'Офис менеджер',
  manager: 'Руководитель',
};

/** Роль рядом с названием организации: её Администратор отвечает за все БЦ, а не за один офис. */
export function organizationRoleLabel(role: string): string {
  return role === 'admin-worker' ? 'Администратор' : ROLE_TRANSLATIONS[role] ?? '';
}
