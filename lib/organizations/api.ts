import type { ApiTransport } from '@/lib/api-transport';

import type {
  AppointedAdministrator,
  CandidatesPage,
  CreatedOrganization,
  CurrentOrganization,
  IssuedPassword,
  NewOrganization,
  NextAdministrator,
  OrganizationCard,
  OrganizationReference,
  OrganizationSummary,
} from './types';

/** API организаций для Руководителя. Транспорт подставляет `lib/organizations-api.ts`, тесты — свой. */
export function createOrganizationsApi(transport: ApiTransport) {
  const visit = (id: number, action: string) =>
    transport<OrganizationReference>(`/organizations/${id}/${action}`, { method: 'POST' });
  return {
    /** Организация, с которой идёт работа. */
    current: (signal?: AbortSignal) => transport<CurrentOrganization>('/organizations/current', { signal }),
    /** Выбор, вход в панель и выход из неё сервис только записывает в журнал: дальше организацию называют заголовки. */
    select: (id: number) => visit(id, 'select'),
    openPanel: (id: number) => visit(id, 'panel/open'),
    closePanel: (id: number) => visit(id, 'panel/close'),
    /** Все организации платформы одним ответом, первой — TMK. */
    list: (signal?: AbortSignal) => transport<OrganizationSummary[]>('/organizations', { signal }),
    card: (id: number, signal?: AbortSignal) => transport<OrganizationCard>(`/organizations/${id}`, { signal }),
    /** `formKey` — один на открытую форму: повторная отправка не создаст вторую организацию. */
    create: (organization: NewOrganization, formKey: string) =>
      transport<CreatedOrganization>('/organizations', {
        method: 'POST',
        body: organization,
        headers: { 'Idempotency-Key': formKey },
      }),
    /** Сотрудники организации, кроме нынешнего Администратора, по алфавиту. `query` — слова из ФИО или телефон. */
    candidates: (id: number, query: string, signal?: AbortSignal) =>
      transport<CandidatesPage>(`/organizations/${id}/admin/candidates`, { params: query ? { q: query } : undefined, signal }),
    replaceAdministrator: (id: number, administrator: NextAdministrator) =>
      transport<AppointedAdministrator>(`/organizations/${id}/admin`, { method: 'PUT', body: administrator }),
    issuePassword: (id: number) =>
      transport<IssuedPassword>(`/organizations/${id}/admin/temporary-password`, { method: 'POST' }),
  };
}

export type OrganizationsApi = ReturnType<typeof createOrganizationsApi>;
