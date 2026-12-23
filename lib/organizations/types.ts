/** Организации платформы, как их отдаёт сервис: workflow-service/docs/organization-management-api.md. */

export type OrganizationStatus = 'active' | 'blocked';

/** Занятые места БЦ. У TMK лимита нет: `unlimited`, а `limit` и `available` — null. */
export interface OfficeUsage {
  active: number;
  limit: number | null;
  unlimited: boolean;
  available: number | null;
}

/** Организация в ответе на её выбор и на вход в панель. */
export interface OrganizationReference {
  id: number;
  name: string;
  status: OrganizationStatus;
}

/** Почему организация сейчас не может добавить или вернуть БЦ: нет места или она заблокирована. */
export interface OfficeRefusal {
  code: string;
  message: string;
}

/** Организация, с которой идёт работа, и её места для БЦ. */
export interface CurrentOrganization extends OrganizationReference {
  usage: OfficeUsage;
  office_refusal: OfficeRefusal | null;
}

export interface OrganizationAdmin {
  id: number;
  full_name: string;
}

/** Администратор в карточке: ещё и контакты. */
export interface OrganizationAdminContact extends OrganizationAdmin {
  phone: string | null;
  email: string | null;
  /** Ещё ни разу не вошёл со своим паролем. */
  must_change_password: boolean;
}

/** Организация в списке. */
export interface OrganizationSummary extends OrganizationReference {
  usage: OfficeUsage;
  users_count: number;
  admins: OrganizationAdmin[];
}

export interface OrganizationOffice {
  id: number;
  name: string;
  city: string | null;
  address: string | null;
  /** Когда БЦ отправили в архив; null — действующий. */
  archived_at: string | null;
}

export interface OrganizationCard extends OrganizationSummary {
  admins: OrganizationAdminContact[];
  offices: OrganizationOffice[];
}

/** Новая сторонняя организация и её первый Администратор. */
export interface NewOrganization {
  name: string;
  admin_full_name: string;
  admin_phone: string;
  office_limit: number;
}

/** Сотрудник организации, которого можно назначить Администратором. */
export interface AdministratorCandidate {
  id: number;
  full_name: string;
  phone: string | null;
}

export interface CandidatesPage {
  items: AdministratorCandidate[];
  /** Сколько нашлось всего; больше `items` — поиск стоит уточнить. */
  total: number;
}

/** Кто станет Администратором: сотрудник организации или новый человек. */
export type NextAdministrator = { user_id: number } | { full_name: string; phone: string };

/** Карточка после замены. Пароль есть, только если его выдали новому человеку. */
export interface AppointedAdministrator extends OrganizationCard {
  temporary_password?: string;
}

export interface IssuedPassword {
  user_id: number;
  temporary_password: string;
}

export interface CreatedOrganization extends OrganizationCard {
  /** Эту форму сервис уже выполнил: организация та же, а пароль второй раз не приходит. */
  repeated: boolean;
  temporary_password?: string;
}
