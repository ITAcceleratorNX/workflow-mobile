import { formatServiceCategoryDisplayName, isExecutorServiceCategory } from '@/constants/requests';
import type { ApiResponse, ApiTransport } from '@/lib/api-transport';

import type { PhoneConfirmation, RegistrationForm, RegistrationGroup, RegistrationOffice, RegistrationState } from './types';

/** Регистрация — вторая версия API: `/v2` сохраняет прежний `/registration-requests` для установленных приложений. */
const BASE = '/v2/registration';

const authorized = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

/** API регистрации. Транспорт подставляет `lib/client-registration-api.ts`, тесты — свой. */
export function createClientRegistrationApi(transport: ApiTransport) {
  return {
    /** БЦ, в которые можно зарегистрироваться: без архивных и без заблокированных организаций. */
    offices: () => transport<RegistrationOffice[]>('/offices'),
    invitation: (code: string, signal?: AbortSignal) =>
      transport<{ office: RegistrationOffice }>(`${BASE}/invitations/${encodeURIComponent(code)}`, { signal }),
    sendCode: (phone: string) => transport<void>(`${BASE}/code`, { method: 'POST', body: { phone } }),
    confirmPhone: (phone: string, code: string) =>
      transport<PhoneConfirmation>(`${BASE}/phone`, { method: 'POST', body: { phone, code } }),
    status: (token: string) => transport<RegistrationState>(`${BASE}/status`, authorized(token)),
    companies: async (token: string, officeId: number, signal?: AbortSignal): Promise<ApiResponse<RegistrationGroup[]>> => {
      const result = await transport<{ companies: RegistrationGroup[] }>(`${BASE}/offices/${officeId}/companies`, { ...authorized(token), signal });
      return result.ok ? { ok: true, data: result.data.companies } : result;
    },
    /** Категории для Исполнителя: «Администрацию» ведёт Офис-менеджер, её не предлагаем. */
    categories: async (officeId: number, signal?: AbortSignal): Promise<ApiResponse<RegistrationGroup[]>> => {
      const result = await transport<RegistrationGroup[]>('/service-categories/public', { params: { office_id: String(officeId) }, signal });
      if (!result.ok) return result;
      const available = result.data.filter(({ name }) => isExecutorServiceCategory(name));
      return { ok: true, data: available.map(({ id, name }) => ({ id, name: formatServiceCategoryDisplayName(name) })) };
    },
    submit: (token: string, form: RegistrationForm) =>
      transport<RegistrationState>(`${BASE}/requests`, { ...authorized(token), method: 'POST', body: form }),
  };
}
