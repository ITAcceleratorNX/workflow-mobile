/** БЦ организации, как их отдаёт сервис: workflow-service/docs/organization-management-api.md, §6. */

import type { OfficeRefusal, OfficeUsage } from '@/lib/organizations/types';

export interface ManagedOffice {
  id: number;
  name: string;
  city: string;
  address: string;
  block: string | null;
  floor: number | null;
  /** NUMERIC приходит строкой. */
  lat: string | number | null;
  lon: string | number | null;
  /** «09:00:00»; null — часы по умолчанию. */
  working_hours_start: string | null;
  working_hours_end: string | null;
  auto_track_enabled: boolean;
  /** Когда БЦ отправили в архив; null — действующий. */
  archived_at: string | null;
}

/** Новый БЦ. Категории услуг к нему добавляет сервис. */
export interface NewOffice {
  name: string;
  city: string;
  address: string;
  working_hours_start: string;
  working_hours_end: string;
}

/** Что изменить в БЦ: только то, что поменяли в форме. */
export interface OfficeChange extends Partial<NewOffice> {
  block?: string | null;
  floor?: number | null;
  lat?: number | null;
  lon?: number | null;
  auto_track_enabled?: boolean;
}

/** Всё, что показывает «Управление офисом». */
export interface OfficeBoard {
  active: ManagedOffice[];
  /** Последние отправленные в архив — сверху. */
  archived: ManagedOffice[];
  usage: OfficeUsage;
  /** Почему сейчас нельзя добавить или вернуть БЦ; null — можно. */
  refusal: OfficeRefusal | null;
}
