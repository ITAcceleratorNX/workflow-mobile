import type { ApiResponse, ApiTransport } from '@/lib/api-transport';
import type { CurrentOrganization } from '@/lib/organizations/types';

import type { ManagedOffice, NewOffice, OfficeBoard, OfficeChange } from './types';

/** API «Управления офисом». Транспорт подставляет `lib/offices-api.ts`, тесты — свой. */
export function createOfficesApi(transport: ApiTransport) {
  const move = (id: number, action: 'archive' | 'restore') => transport<ManagedOffice>(`/offices/${id}/${action}`, { method: 'POST' });

  return {
    /** Действующие и архивные БЦ и занятые места: каждое действие меняет всё это сразу. */
    board: async (signal?: AbortSignal): Promise<ApiResponse<OfficeBoard>> => {
      const [active, archived, organization] = await Promise.all([
        transport<ManagedOffice[]>('/offices', { signal }),
        transport<ManagedOffice[]>('/offices', { params: { status: 'archived' }, signal }),
        transport<CurrentOrganization>('/organizations/current', { signal }),
      ]);
      if (!active.ok) return active;
      if (!archived.ok) return archived;
      if (!organization.ok) return organization;
      const { usage, office_refusal: refusal } = organization.data;
      return { ok: true, data: { active: active.data, archived: archived.data, usage, refusal } };
    },
    create: (office: NewOffice) => transport<ManagedOffice>('/offices', { method: 'POST', body: office }),
    change: (id: number, change: OfficeChange) => transport<ManagedOffice>(`/offices/${id}`, { method: 'PUT', body: change }),
    archive: (id: number) => move(id, 'archive'),
    restore: (id: number) => move(id, 'restore'),
  };
}
