import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import type { ScrollView } from 'react-native';

import { OfficeList } from '@/components/offices/office-list';
import { OfficesState, useOffices } from '@/components/offices/offices-provider';
import { OrganizationScreen } from '@/components/organizations/organization-screen';

/** «Управление офисом»: БЦ своей организации, а у Руководителя — выбранной. */
export default function OfficesScreen() {
  const router = useRouter();
  const { board, refresh, outcome } = useOffices();
  const scroll = useRef<ScrollView>(null);

  // Итог действия стоит над списком: из прокрученного его не видно.
  useEffect(() => {
    if (outcome) scroll.current?.scrollTo({ y: 0 });
  }, [outcome]);

  return (
    <OrganizationScreen title="Управление офисом" onBack={() => router.navigate('/')} onRefresh={refresh} scrollRef={scroll}>
      {board ? <OfficeList board={board} /> : <OfficesState />}
    </OrganizationScreen>
  );
}
