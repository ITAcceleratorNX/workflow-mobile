import { Stack } from 'expo-router';

import { OfficesProvider } from '@/components/offices/offices-provider';

/** Под формой, открытой сразу, лежит список: туда ведут «Назад» системы и жест. */
export const unstable_settings = { anchor: 'index' };

export default function OfficesLayout() {
  return (
    <OfficesProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </OfficesProvider>
  );
}
