import type { ApiTransport } from '@/lib/api-transport';
import { matching, requiredText, type OrganizationForm } from '@/lib/organizations/form';

/** Переговорная БЦ. */
export interface OfficeRoom {
  id: number;
  name: string;
  floor: number | null;
  capacity: number | null;
  equipment: string[] | null;
}

/** Поля переговорной, которые набирают текстом. */
export type RoomFields = Record<'floor' | 'capacity', number> & { name: string };

/** Переговорная из формы: оснащение выбирают отдельно от полей. */
export type RoomDraft = RoomFields & { equipment: string[] };

/** Форма новой переговорной, а с `room` — правки прежней. */
export function roomForm(room?: OfficeRoom): OrganizationForm<keyof RoomFields, RoomFields> {
  return {
    initial: room && { name: room.name, floor: String(room.floor ?? 0), capacity: String(room.capacity ?? 1) },
    checks: {
      name: requiredText('Укажите название'),
      floor: matching(/^\d{1,3}$/, 'Укажите целое число от 0'),
      capacity: matching(/^[1-9]\d{0,3}$/, 'Укажите целое число от 1'),
    },
    body: ({ name, floor, capacity }) => ({ name, floor: Number(floor), capacity: Number(capacity) }),
    failed: 'Не удалось сохранить переговорную. Данные остались в форме. Повторите попытку.',
    // Одинаковые названия сервис разрешает: повтор вслепую добавил бы вторую.
    lost: room ? undefined : 'Сервер не ответил. Проверьте список: переговорная могла уже добавиться.',
  };
}

/** «Этаж 3 · до 8 человек». */
export function roomPlace({ floor, capacity }: Pick<OfficeRoom, 'floor' | 'capacity'>): string {
  const people = capacity ?? 0;
  return [`Этаж ${floor ?? 0}`, ...(people ? [`до ${people} ${people % 10 === 1 && people % 100 !== 11 ? 'человека' : 'человек'}`] : [])].join(' · ');
}

/** API переговорных одного БЦ. */
export function createRoomsApi(transport: ApiTransport) {
  return {
    list: (officeId: number, signal?: AbortSignal) => transport<OfficeRoom[]>(`/offices/${officeId}/rooms`, { signal }),
    create: (officeId: number, room: RoomDraft) =>
      transport<OfficeRoom>('/meeting-rooms', { method: 'POST', body: { ...room, office_id: officeId } }),
    change: (id: number, room: RoomDraft) => transport<OfficeRoom>(`/meeting-rooms/${id}`, { method: 'PUT', body: room }),
    remove: (id: number) => transport<void>(`/meeting-rooms/${id}`, { method: 'DELETE' }),
  };
}
