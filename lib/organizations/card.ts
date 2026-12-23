import type { AppointedAdministrator } from './types';

/**
 * Сообщение после замены. У нового человека без пароля в ответе — почему его нет: номер принадлежал сотруднику этой
 * организации, или замену выполнила прежняя отправка, ответ на которую потерялся.
 */
export function appointmentNotice(
  { name, admins: [administrator], temporary_password }: AppointedAdministrator,
  isNewPerson: boolean,
): string {
  const appointed = `${administrator.full_name} — новый Администратор организации «${name}».`;
  if (!isNewPerson || temporary_password !== undefined) return appointed;
  return administrator.must_change_password
    ? `${appointed} Временный пароль уже выдан и повторно не показывается: выдайте новый.`
    : `${appointed} Этот номер был у сотрудника организации, его пароль остался прежним.`;
}
