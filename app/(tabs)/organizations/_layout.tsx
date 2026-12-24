import { Stack } from 'expo-router';

/** Под карточкой, открытой сразу, лежит реестр: туда ведут «Назад» системы и жест. */
export const unstable_settings = { anchor: 'index' };

export default function OrganizationsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
