import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';

import { OrganizationButton } from '@/components/organizations/organization-button';
import { OrganizationGlyph } from '@/components/organizations/organization-glyph';
import { OrganizationScreen, OrganizationState } from '@/components/organizations/organization-screen';
import { RegistryCard } from '@/components/organizations/registry-card';
import { RegistryFilters } from '@/components/organizations/registry-filters';
import { RegistryTotals } from '@/components/organizations/registry-totals';
import { useLoaded } from '@/hooks/use-loaded';
import { useReturnEffect } from '@/hooks/use-return-effect';
import { useProductUi } from '@/hooks/use-product-ui';
import { organizationsApi } from '@/lib/organizations-api';
import { filterOrganizations, NO_FILTER, registryTotals } from '@/lib/organizations/registry';

/** «Организации»: вся платформа, какую бы организацию Руководитель ни выбрал для работы. */
export default function OrganizationsScreen() {
  const router = useRouter();
  const ui = useProductUi();
  const { data: organizations, failure, reload } = useLoaded(organizationsApi.list);
  const [filter, setFilter] = useState(NO_FILTER);
  useReturnEffect(reload);

  const totals = useMemo(() => organizations && registryTotals(organizations), [organizations]);
  const found = useMemo(() => organizations && filterOrganizations(organizations, filter), [organizations, filter]);

  return (
    <OrganizationScreen
      title="Организации"
      onBack={() => router.navigate('/')}
      action={
        <OrganizationButton
          title="Создать"
          look="sheet"
          icon={<OrganizationGlyph name="plus" color={ui.onAccent} />}
          onPress={() => router.push('/organizations/create')}
          style={{ minHeight: 44, gap: 6, paddingHorizontal: 15 }}
        />
      }
      onRefresh={reload}
    >
      <RegistryTotals totals={totals} />
      <RegistryFilters filter={filter} onFilter={setFilter} />
      {failure ? (
        <OrganizationState failed title="Не удалось загрузить организации" action={{ label: 'Повторить', onPress: reload }} />
      ) : !found ? (
        <OrganizationState loading title="Загружаем организации…" />
      ) : found.length === 0 ? (
        <OrganizationState title="Организации не найдены" action={{ label: 'Сбросить фильтры', onPress: () => setFilter(NO_FILTER) }} />
      ) : (
        found.map((organization) => (
          <RegistryCard
            key={organization.id}
            organization={organization}
            onPress={() => router.push({ pathname: '/organizations/[id]', params: { id: organization.id } })}
          />
        ))
      )}
    </OrganizationScreen>
  );
}
