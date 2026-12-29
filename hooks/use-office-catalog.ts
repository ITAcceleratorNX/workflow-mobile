import { useSyncExternalStore } from 'react';

import { createAsyncResource } from '@/lib/async-resource';
import type { RegistrationOffice } from '@/lib/client-registration/types';
import { clientRegistrationApi } from '@/lib/client-registration-api';

/** Один на все шаги: город и БЦ выбирают из одного списка. Обновляется, когда открывают первый из них. */
const catalog = createAsyncResource<RegistrationOffice[]>(async () => {
  const result = await clientRegistrationApi.offices();
  if (!result.ok) throw new Error(result.error);
  return result.data;
}, []);

/** БЦ, в которые можно зарегистрироваться. Сбой обновления прежний список не убирает. */
export function useOfficeCatalog() {
  const { data: offices, loading, error } = useSyncExternalStore(catalog.subscribe, catalog.getSnapshot, catalog.getSnapshot);
  const empty = offices.length === 0;
  return { offices, loading: loading && empty, error: empty ? error : null, reload: catalog.refresh };
}
