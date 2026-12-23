import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';

import { OrganizationDetails } from '@/components/organizations/organization-details';
import { OrganizationScreen, OrganizationState } from '@/components/organizations/organization-screen';
import { useLoaded } from '@/hooks/use-loaded';
import type { ApiResponse } from '@/lib/api-transport';
import { organizationsApi } from '@/lib/organizations-api';
import type { OrganizationCard } from '@/lib/organizations/types';
import { routeId } from '@/lib/route-id';

/** Адрес без номера организации: ответ тот же, что и на незнакомый номер. */
const NOT_FOUND: ApiResponse<OrganizationCard> = { ok: false, status: 404, error: 'Организация не найдена' };

/** Карточка организации: Администратор, БЦ и вход в панель. */
export default function OrganizationCardScreen() {
  const router = useRouter();
  const id = routeId(useLocalSearchParams<{ id: string }>().id);
  const { data: organization, failure, reload, replace } = useLoaded(
    useCallback(async (signal: AbortSignal) => (id === null ? NOT_FOUND : organizationsApi.card(id, signal)), [id]),
  );

  return (
    <OrganizationScreen title={organization?.name ?? 'Организация'} onBack={() => router.dismissTo('/organizations')} onRefresh={reload}>
      {organization ? (
        <OrganizationDetails organization={organization} onChanged={replace} onStale={reload} />
      ) : failure?.status === 404 ? (
        <OrganizationState failed title="Организация не найдена" />
      ) : failure ? (
        <OrganizationState failed title="Не удалось загрузить организацию" action={{ label: 'Повторить', onPress: reload }} />
      ) : (
        <OrganizationState loading title="Загружаем организацию…" />
      )}
    </OrganizationScreen>
  );
}
