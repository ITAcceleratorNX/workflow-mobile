import { suspensionOf, type AccessSuspension } from '@/lib/access-suspension';
import { config } from '@/lib/config';

const { apiBaseUrl } = config;

export type VerificationPurpose = 'registration' | 'password_reset';

export interface VerificationResult {
  success: boolean;
  message?: string;
  /**
   * 409 при отправке кода: номер нельзя зарегистрировать — уже есть пользователь с ним или
   * запрос, ожидающий решения. Дело не в доставке SMS, «без SMS» запрос тоже не пройдёт.
   */
  phoneConflict?: boolean;
  /** Машинный код ошибки бэкенда, например PHONE_ALREADY_REGISTERED. */
  code?: string;
}

/** Коды 409 при регистрации: номер занят — отправлять запрос без SMS бессмысленно. */
export const REGISTRATION_PHONE_CONFLICT = {
  USER_EXISTS: 'PHONE_ALREADY_REGISTERED',
  REQUEST_PENDING: 'REGISTRATION_REQUEST_PENDING',
} as const;

export interface LoginResponse {
  token: string;
  /** Продление входа без пароля (lib/session.ts). */
  refresh_token?: string;
  role?: string;
}

export interface User {
  id: number;
  full_name: string;
  phone?: string;
  email?: string;
  email_verified?: boolean;
  /** null — офиса нет: Администратор заказчика отвечает за все БЦ организации. */
  office_id: number | null;
  office: { name: string; photo?: string | null } | null;
  role: string;
  email_notifications: boolean;
  security_notifications: boolean;
  marketing_notifications: boolean;
  push_notifications: boolean;
  service_category_id?: number;
  /** company_id заполнен только у клиентов; null/undefined — компания «Не указана». */
  company_id?: number | null;
  company?: { id: number; name: string } | null;
  department?: { id: number; name: string } | null;
  /** Должность — сотрудник указывает сам в профиле; null — не указана. На права не влияет. */
  position?: string | null;
  /** Организация, к которой человек относится. */
  organization?: { id: number; name: string } | null;
  /** Вошёл по временному паролю и ещё не сменил его: открыты только смена пароля и выход. */
  must_change_password?: boolean;
}

/** Во входе или сбросе пароля отказано, потому что организация заблокирована. */
export class AccessSuspendedError extends Error {
  readonly suspension: AccessSuspension;

  constructor(suspension: AccessSuspension) {
    super(suspension.message);
    this.suspension = suspension;
  }
}

/** Ошибка отказа во входе: блокировку организации показывает свой экран, остальное — строка под формой. */
function signInError(data: unknown, fallback: string): Error {
  const suspension = suspensionOf(data);
  if (suspension) return new AccessSuspendedError(suspension);
  const refusal = data as { details?: { message?: string }[]; message?: string } | null;
  return new Error(refusal?.details?.[0]?.message ?? refusal?.message ?? fallback);
}

export async function loginWithPhone(
  phone: string,
  password: string
): Promise<LoginResponse> {
  const res = await fetch(`${apiBaseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // Сессия с автопродлением: пользователь входит один раз, дальше токен продлевается сам.
    body: JSON.stringify({ phone, password, with_refresh_token: true }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw signInError(data, 'Ошибка входа');
  return data as LoginResponse;
}

export async function getCurrentUser(token: string): Promise<User> {
  const res = await fetch(`${apiBaseUrl}/users/me`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (data as { details?: { message?: string }[] })?.details?.[0]?.message ??
      (data as { message?: string })?.message ??
      'Не удалось получить данные пользователя';
    throw new Error(msg);
  }
  return data as User;
}

export async function sendVerificationCode(
  phone: string,
  purpose: VerificationPurpose = 'registration'
): Promise<VerificationResult> {
  try {
    const res = await fetch(`${apiBaseUrl}/auth/send-verification-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, purpose }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { success: true };
    const message =
      (data as { details?: { message?: string }[] })?.details?.[0]?.message ||
      (data as { message?: string })?.message ||
      'Ошибка при отправке SMS';
    const code = (data as { code?: unknown })?.code;
    return {
      success: false,
      message,
      phoneConflict: res.status === 409,
      ...(typeof code === 'string' ? { code } : {}),
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Ошибка при отправке SMS';
    return { success: false, message };
  }
}

export async function verifyCode(
  phone: string,
  code: string,
  purpose: VerificationPurpose = 'registration'
): Promise<VerificationResult> {
  try {
    const res = await fetch(`${apiBaseUrl}/auth/verify-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code, purpose }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { success: true };
    const message =
      (data as { details?: { message?: string }[] })?.details?.[0]?.message ||
      (data as { message?: string })?.message ||
      'Неверный код верификации';
    return { success: false, message };
  } catch (e) {
    const message =
      e instanceof Error ? e.message : 'Ошибка при проверке кода';
    return { success: false, message };
  }
}

export async function resetPassword(
  phone: string,
  verificationCode: string,
  newPassword: string
): Promise<void> {
  const res = await fetch(`${apiBaseUrl}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone,
      verification_code: verificationCode,
      new_password: newPassword,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw signInError(data, 'Ошибка при сбросе пароля');
}
