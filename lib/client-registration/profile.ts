import type { RegistrationForm, RegistrationGroup, RegistrationRole } from './types';

/** Что клиент заполняет сам. БЦ и телефон сюда не входят: при их смене эти поля остаются. */
export interface RegistrationProfile {
  fullName: string;
  role: RegistrationRole;
  /** Компания клиента или категория услуг исполнителя; null — ещё не выбрана. */
  group: RegistrationGroup | null;
  /** Название компании, которой нет в списке. */
  companyName: string;
  password: string;
  repeatedPassword: string;
}

export const EMPTY_PROFILE: RegistrationProfile = {
  fullName: '', role: 'client', group: null, companyName: '', password: '', repeatedPassword: '',
};

export const ROLE_OPTIONS: readonly { id: RegistrationRole; name: string }[] = [
  { id: 'client', name: 'Клиент' },
  { id: 'executor', name: 'Исполнитель' },
];

/** Последний пункт списка компаний: название клиент напишет сам. */
export const OTHER_COMPANY: RegistrationGroup = { id: 0, name: 'Другое' };

/**
 * Прежний выбор среди компаний или категорий нового БЦ. У другого БЦ у них другие id, поэтому то же ищем по названию,
 * а если такой нет, просим выбрать заново.
 */
export function sameGroup(chosen: RegistrationGroup | null, available: readonly RegistrationGroup[]): RegistrationGroup | null {
  if (!chosen) return null;
  return available.find(({ id }) => id === chosen.id) ?? available.find(({ name }) => name === chosen.name) ?? null;
}

/** Все поля заполнены. Подходят ли пароли, проверяет отправка: недоступная кнопка не объяснила бы, что не так. */
export function isComplete(profile: RegistrationProfile, group: RegistrationGroup | null): boolean {
  const named = group?.id !== OTHER_COMPANY.id || Boolean(profile.companyName.trim());
  return Boolean(profile.fullName.trim() && group && named && profile.password && profile.repeatedPassword);
}

export function registrationForm(profile: RegistrationProfile, officeId: number, group: RegistrationGroup): RegistrationForm {
  const form = { full_name: profile.fullName.trim(), office_id: officeId, role: profile.role, password: profile.password };
  if (profile.role === 'executor') return { ...form, service_category_id: group.id };
  return group.id === OTHER_COMPANY.id ? { ...form, company_other_name: profile.companyName.trim() } : { ...form, company_id: group.id };
}
