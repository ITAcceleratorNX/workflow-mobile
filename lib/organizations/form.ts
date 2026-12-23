import type { RequestFailure } from '@/lib/api-errors';
import { PHONE_REGEX } from '@/lib/registration';

import type { NewOrganization, NextAdministrator } from './types';

/** Поля формы, как их набирают: лимит — тоже текст. */
export type FormFields<F extends string> = Record<F, string>;
export type FieldErrors<F extends string> = Partial<Record<F, string>>;

/** Чем плохо набранное; null — всё в порядке. */
export type Check = (text: string) => string | null;

/** Форма: какие в ней поля, что отправляет и как объясняет отказ. */
export interface OrganizationForm<F extends string, T> {
  /** С чем форма открывается; остальные поля пустые. */
  initial?: Partial<FormFields<F>>;
  checks: Record<F, Check>;
  /** Правило для нескольких полей сразу: проверяется, когда каждое из них по отдельности заполнено верно. */
  together?: (fields: FormFields<F>) => FieldErrors<F>;
  /** Из проверенных полей без пробелов по краям — тело запроса. */
  body: (fields: FormFields<F>) => T;
  /** Отказ сервиса с таким кодом относится к полю. */
  codes?: Record<string, F>;
  /** Сбой на сервере. */
  failed: string;
  /** Ответ не пришёл, и сделано ли действие, неизвестно. Нет — подходит `failed`. */
  lost?: string;
}

/** Строка в пределах колонки сервиса. */
export const optionalText: Check = (text) => (text.length > 255 ? 'Не длиннее 255 символов' : null);
export const requiredText = (required: string): Check => (text) => (text ? optionalText(text) : required);
export const matching = (pattern: RegExp, message: string): Check => (text) => (pattern.test(text) ? null : message);

const administratorName = requiredText('Укажите ФИО Администратора');
const phone: Check = (text) =>
  text ? matching(PHONE_REGEX, 'Укажите номер полностью: +7 XXX XXX XX XX')(text) : 'Укажите телефон';

export const newOrganizationForm: OrganizationForm<keyof NewOrganization, NewOrganization> = {
  checks: {
    name: requiredText('Укажите название организации'),
    admin_full_name: administratorName,
    admin_phone: phone,
    // До девяти цифр: больше не помещается в колонку сервиса.
    office_limit: matching(/^[1-9]\d{0,8}$/, 'Укажите целое число от 1'),
  },
  body: ({ office_limit, ...fields }) => ({ ...fields, office_limit: Number(office_limit) }),
  codes: { PHONE_UNAVAILABLE: 'admin_phone' },
  failed: 'Не удалось создать организацию. Данные сохранены в форме. Повторите попытку.',
};

const APPOINTMENT = {
  failed: 'Не удалось назначить Администратора. У прежнего Администратора остался доступ. Повторите попытку.',
  lost: 'Сервер не ответил. Повторите попытку: если замена уже прошла, второй раз она не выполнится.',
};

/** «Выбрать сотрудника»: номер выбранного человека. */
export const employeeForm: OrganizationForm<'user_id', NextAdministrator> = {
  checks: { user_id: requiredText('Выберите сотрудника') },
  body: ({ user_id }) => ({ user_id: Number(user_id) }),
  ...APPOINTMENT,
};

/** «Добавить нового». */
export const newAdministratorForm: OrganizationForm<'full_name' | 'phone', NextAdministrator> = {
  checks: { full_name: administratorName, phone },
  body: (fields) => fields,
  codes: { PHONE_UNAVAILABLE: 'phone' },
  ...APPOINTMENT,
};

const fieldsOf = <F extends string>(checks: Record<F, Check>) => Object.keys(checks) as F[];

export function initialFields<F extends string>({ checks, initial }: Pick<OrganizationForm<F, unknown>, 'checks' | 'initial'>): FormFields<F> {
  return Object.fromEntries(fieldsOf(checks).map((field) => [field, initial?.[field] ?? ''])) as FormFields<F>;
}

export function parseForm<F extends string, T>(
  { checks, together, body }: Pick<OrganizationForm<F, T>, 'checks' | 'together' | 'body'>,
  fields: FormFields<F>,
): { value: T } | { errors: FieldErrors<F> } {
  const typed = { ...fields };
  let errors: FieldErrors<F> = {};
  for (const field of fieldsOf(checks)) {
    typed[field] = fields[field].trim() as FormFields<F>[F];
    const problem = checks[field](typed[field]);
    if (problem) errors[field] = problem;
  }
  if (together && !Object.keys(errors).length) errors = together(typed);
  return Object.keys(errors).length ? { errors } : { value: body(typed) };
}

/** Отказ с причиной сервис называет сам, о сбое и обрыве связи говорит экран. */
export function refusalText({ status, error }: RequestFailure, { failed, lost = failed }: { failed: string; lost?: string }): string {
  if (status === undefined) return lost;
  return status < 500 ? error : failed;
}

/** Почему сервис отказал: у полей, а если дело не в них — общим сообщением над кнопками. */
export function formProblem<F extends string>(
  form: Pick<OrganizationForm<F, unknown>, 'checks' | 'codes' | 'failed' | 'lost'>,
  failure: RequestFailure,
): { errors: FieldErrors<F>; message: string } {
  const field = failure.code === undefined ? undefined : form.codes?.[failure.code];
  const reasons: { field: string; message: string }[] = field ? [{ field, message: failure.error }] : (failure.details ?? []);
  const errors: FieldErrors<F> = {};
  // Ошибки чужих полей пропускаются, у поля остаётся первая.
  for (const name of fieldsOf(form.checks)) {
    const reason = reasons.find((candidate) => candidate.field === name);
    if (reason) errors[name] = reason.message;
  }
  return { errors, message: Object.keys(errors).length ? '' : refusalText(failure, form) };
}
