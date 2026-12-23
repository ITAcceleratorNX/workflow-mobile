/** Организация человека заблокирована: что показать на экране «Доступ приостановлен». */
export interface AccessSuspension {
  organizationName: string;
  role: string;
  message: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown) => (typeof value === 'string' ? value : '');

/**
 * Блокировка организации из ответа, которым сервис отказал во входе, сбросе пароля или продлении сессии. null — причина
 * другая. Такой же код с 409 — отказ Руководителю менять данные, сюда его не передают.
 */
export function suspensionOf(answer: unknown): AccessSuspension | null {
  if (!isRecord(answer) || answer.code !== 'ORGANIZATION_BLOCKED') return null;
  const details = isRecord(answer.details) ? answer.details : {};
  return {
    organizationName: text(details.organization_name),
    role: text(details.role),
    message: text(answer.message) || 'Организация заблокирована. Обратитесь к представителю Workflow.',
  };
}
