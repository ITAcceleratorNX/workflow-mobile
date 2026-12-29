import type { RequestFailure } from '@/lib/api-errors';

/** Номер уже у действующего аккаунта: вместо сообщения открывается экран со входом. */
export const PHONE_TAKEN = 'PHONE_ALREADY_REGISTERED';
/** Запрос на этот номер уже ждёт решения: вместо сообщения открывается его статус. */
export const ALREADY_PENDING = 'REGISTRATION_REQUEST_PENDING';

const CHECK_CONNECTION = 'Проверьте подключение к интернету.';

/** Ответа не было — дело в сети; сервис ответил ошибкой — сеть ни при чём. */
const advice = ({ status }: RequestFailure) => (status === undefined ? CHECK_CONNECTION : 'Попробуйте ещё раз чуть позже.');

const tooOften = ({ retryAfterSeconds = 60 }: RequestFailure) => `Слишком много попыток. Повторите через ${retryAfterSeconds} сек.`;

export function sendCodeProblem(failure: RequestFailure): string {
  if (failure.status === 429) return tooOften(failure);
  if (failure.code === 'SMS_DESTINATION_UNAVAILABLE') return 'На этот номер нельзя отправить SMS. Укажите другой номер.';
  return 'Не удалось отправить код';
}

export interface CodeProblem {
  text: string;
  /** `invalid` — исправить код, `expired` — запросить новый, `failed` — повторить проверку. */
  kind: 'invalid' | 'expired' | 'failed';
}

export function confirmCodeProblem(failure: RequestFailure): CodeProblem {
  if (failure.code === 'VERIFICATION_CODE_INVALID') return { kind: 'invalid', text: 'Неверный код. Попробуйте ещё раз.' };
  if (failure.code === 'VERIFICATION_CODE_EXPIRED') return { kind: 'expired', text: 'Срок действия кода истёк' };
  if (failure.status === 429) return { kind: 'failed', text: tooOften(failure) };
  return { kind: 'failed', text: `Не удалось проверить код. ${advice(failure)}` };
}

export interface SubmitProblem {
  text: string;
  /** Что предложить: исправить поля, повторить, выбрать другой БЦ, подтвердить номер заново. */
  next: 'edit' | 'retry' | 'office' | 'phone';
}

export function submitProblem(failure: RequestFailure): SubmitProblem {
  const { status, code } = failure;
  if (status === 404 || code === 'OFFICE_ARCHIVED') {
    return { next: 'office', text: 'Этот БЦ больше недоступен. Выберите другой объект. Данные профиля сохранены.' };
  }
  if (status === 401 || code === 'PHONE_NOT_VERIFIED') {
    return { next: 'phone', text: 'Подтверждение номера устарело. Подтвердите его ещё раз. Данные профиля сохранены.' };
  }
  // 400 и 422 — сервис назвал поле, с которым что-то не так.
  if (status !== undefined && status < 500 && status !== 429) return { next: 'edit', text: failure.error };
  return { next: 'retry', text: `Не удалось отправить запрос. ${advice(failure)}` };
}

export const checkStatusProblem = (failure: RequestFailure) => `Не удалось проверить статус. ${advice(failure)}`;
