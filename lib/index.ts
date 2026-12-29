/**
 * API и конфигурация приложения.
 * - config: базовый URL бэкенда
 * - api: офисы и компании
 * - auth: вход и восстановление пароля
 * - registration: номер телефона и компания «Другое»
 */

export { config } from './config';
export {
  getOffices,
  getOfficeCompanies,
  type Office,
  type ServiceCategory,
  type Company,
} from './api';
export {
  sendVerificationCode,
  verifyCode,
  loginWithPhone,
  getCurrentUser,
  resetPassword,
  type VerificationResult,
  type LoginResponse,
  type User,
} from './auth';
export {
  PHONE_REGEX,
  COMPANY_OTHER_VALUE,
  formatPhone,
} from './registration';
