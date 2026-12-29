/** Организация, выбранная для работы. */
export interface ChosenOrganization {
  organizationId: number;
  organizationName: string;
}

/**
 * С какой организацией работает Руководитель TMK и открыта ли её панель Администратора. Хранится рядом со входом
 * (stores/auth-store), поэтому новый вход и выход её сбрасывают. null — выбрана своя организация, TMK Limited.
 */
export interface Workspace extends ChosenOrganization {
  /** Открыта панель Администратора этой организации. */
  adminPanel: boolean;
  /** Для панели: с кем Руководитель работал в своём кабинете, туда он и вернётся; null — со своей организацией. */
  cabinet?: ChosenOrganization | null;
}

/** В панели действуют права Администратора организации. */
const PANEL_ROLE = 'admin-worker';

/** Заголовки выбора для каждого запроса к API: сервис выбор не хранит. Для остальных ролей они ничего не меняют. */
export function workspaceHeaders(workspace: Workspace | null): Record<string, string> {
  if (!workspace) return {};
  return {
    'X-Organization-Id': String(workspace.organizationId),
    ...(workspace.adminPanel ? { 'X-Admin-Panel': 'true' } : {}),
  };
}

/**
 * В каком качестве человек сейчас работает. В панели он — Администратор организации, а не Руководитель. Своего офиса в
 * чужой организации у него нет, иначе разделы запросили бы офис TMK.
 */
export function actingAs<U extends { role: string; office_id: number | null; office: unknown }>(
  account: U,
  workspace: Workspace | null,
): U {
  if (!workspace) return account;
  return { ...account, role: workspace.adminPanel ? PANEL_ROLE : account.role, office_id: null, office: null };
}

/** Чьи данные на экране: кто вошёл, с какой организацией работает и в панели ли. null — никто не вошёл. */
export function visitKey(account: { id: number } | null, workspace: Workspace | null): string | null {
  if (!account) return null;
  return [account.id, workspace?.organizationId ?? 'own', workspace?.adminPanel ? 'panel' : 'cabinet'].join(':');
}

/** Организацию переименовали: новое название — там, где она выбрана. */
export function renamed(workspace: Workspace | null, { id, name }: { id: number; name: string }): Workspace | null {
  return workspace?.organizationId === id ? { ...workspace, organizationName: name } : workspace;
}

/** Группы разделов по роли: в них раздел — второе слово адреса. */
const SECTION_GROUPS = ['admin-worker', 'client', 'department-head', 'executor', 'manager'];

/** Экраны записей и форм, у которых нет своего списка: где эти записи перечислены. */
const LISTED_AT: Readonly<Record<string, string>> = {
  '/admin-worker/news-editor': '/admin-worker/news',
  '/admin-worker/survey-editor': '/admin-worker/surveys',
  '/admin-worker/survey-results': '/admin-worker/surveys',
  '/client/surveys': '/client/news',
  '/client/teams': '/client/tasks',
  // Приглашение в БЦ: списка у них нет, открывается главный экран.
  '/i': '/',
};

/**
 * Главный экран раздела: `/requests/15` → `/requests`. Запись и фильтры принадлежат прежней организации, поэтому после её
 * смены раздел открывается с начала, со «Всеми офисами».
 */
export function sectionRoot(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean);
  const section = `/${parts.slice(0, SECTION_GROUPS.includes(parts[0]) ? 2 : 1).join('/')}`;
  return LISTED_AT[section] ?? section;
}

/** Разделы, где рабочую организацию и выход из панели показывает каждый экран сам: рядом с «Назад» и под ним. */
const NAMING_ORGANIZATION = ['/organizations', '/admin-worker/office'];

/** Нужна ли над экраном общая строка с рабочей организацией. */
export function needsWorkspaceBar(pathname: string, workspace: Workspace | null): boolean {
  return workspace !== null && !NAMING_ORGANIZATION.includes(sectionRoot(pathname));
}
