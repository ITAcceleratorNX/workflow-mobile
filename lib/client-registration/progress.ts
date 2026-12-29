import type { StateCreator } from 'zustand';

import { EMPTY_PROFILE, type RegistrationProfile } from './profile';
import type { PhoneConfirmation, RegistrationOffice, RegistrationState } from './types';

/** Запрос, отправленный с этого устройства. */
interface SentRequest {
  status: Exclude<RegistrationState['status'], 'none'>;
  /** null, пока сервис не напомнил, куда был запрос. */
  office: RegistrationOffice | null;
  /** Решение прочитано: приложение больше не открывается на нём. */
  seen: boolean;
}

/** То, что клиент заполняет. На устройстве не хранится: среди полей есть пароль. */
interface Draft {
  phone: string;
  /** Когда сервис разрешит следующий код из SMS, мс. */
  resendAt: number;
  /** Приглашение, с которого начали; `lost` — БЦ по нему узнать не удалось. */
  invitation: { code: string; lost: boolean } | null;
  city: string | null;
  office: RegistrationOffice | null;
  profile: RegistrationProfile;
}

export interface RegistrationProgress extends Draft {
  /** Номер, подтверждённый кодом, и токен для остальных шагов. */
  confirmation: { phone: string; token: string } | null;
  request: SentRequest | null;
  /** Начать заново. Отправленный запрос остаётся: он ждёт решения, пока не подтвердят другой номер. */
  start: () => void;
  openInvitation: (code: string, office: RegistrationOffice | null) => void;
  setPhone: (phone: string) => void;
  setResendAt: (resendAt: number) => void;
  confirmPhone: (confirmation: PhoneConfirmation) => void;
  chooseCity: (city: string) => void;
  chooseOffice: (office: RegistrationOffice) => void;
  setProfile: (change: Partial<RegistrationProfile>) => void;
  /** Ответ сервиса об отправленном запросе. */
  receiveStatus: (state: RegistrationState) => void;
  markSeen: () => void;
  /** Токен больше не действует: тот же номер нужно подтвердить заново. */
  expireConfirmation: () => void;
  /** Вошли в аккаунт: регистрация больше не нужна. */
  finish: () => void;
}

const EMPTY_DRAFT: Draft = { phone: '', resendAt: 0, invitation: null, city: null, office: null, profile: EMPTY_PROFILE };
const NOTHING_SENT = { confirmation: null, request: null };

/** Состояние регистрации без хранения: на устройство его пишет `stores/registration-store.ts`. */
export const registrationProgress: StateCreator<RegistrationProgress> = (set) => ({
  ...EMPTY_DRAFT,
  ...NOTHING_SENT,
  start: () => set(EMPTY_DRAFT),
  openInvitation: (code, office) =>
    set({ ...EMPTY_DRAFT, invitation: { code, lost: !office }, office, city: office?.city ?? null }),
  setPhone: (phone) => set({ phone }),
  setResendAt: (resendAt) => set({ resendAt }),
  confirmPhone: ({ registration_token: token, status, office }) =>
    set(({ phone }) => ({
      confirmation: { phone, token },
      // После отказа можно отправить новый запрос, поэтому прежний отказ регистрацию не останавливает.
      request: status === 'pending' || status === 'approved' ? { status, office, seen: false } : null,
    })),
  chooseCity: (city) => set((state) => (state.city === city ? state : { city, office: null })),
  chooseOffice: (office) => set({ office, city: office.city }),
  setProfile: (change) => set(({ profile }) => ({ profile: { ...profile, ...change } })),
  receiveStatus: ({ status, office }) =>
    set(({ request }) => ({
      // Обработанные запросы сервис удаляет по расписанию: отправленного больше нет, а аккаунт не появился — отказ.
      request: { status: status === 'none' ? 'rejected' : status, office: office ?? request?.office ?? null, seen: false },
      profile: EMPTY_PROFILE,
    })),
  markSeen: () => set(({ request }) => ({ request: request && { ...request, seen: true } })),
  expireConfirmation: () =>
    set(({ phone, confirmation }) => ({ phone: confirmation?.phone ?? phone, ...NOTHING_SENT })),
  finish: () => set({ ...EMPTY_DRAFT, ...NOTHING_SENT }),
});

/** Что переживает закрытие приложения: номер подтверждён и запрос отправлен. Заполненные поля сюда не входят. */
export const savedProgress = ({ confirmation, request }: RegistrationProgress) => ({ confirmation, request });

/** Токен, если подтверждён именно тот номер, который сейчас в форме. */
export const confirmedToken = ({ phone, confirmation }: RegistrationProgress): string | null =>
  confirmation?.phone === phone ? confirmation.token : null;

/** Запрос, о котором клиент ещё не всё узнал: с него открывается приложение, пока никто не вошёл. */
export const hasOpenRequest = ({ request }: RegistrationProgress): boolean => request !== null && !request.seen;
