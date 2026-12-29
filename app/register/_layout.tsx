import { Stack } from 'expo-router';

/** Шаги регистрации. Введённое живёт в `registration-store`, поэтому переход назад ничего не теряет. */
export default function RegistrationLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
