import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthGlyph } from '@/components/auth/auth-glyph';
import { AuthScreen } from '@/components/auth/auth-screen';
import { CatalogState } from '@/components/registration/catalog-state';
import { SearchField } from '@/components/registration/search-field';
import { useAuthUi } from '@/hooks/use-auth-ui';
import { useOfficeCatalog } from '@/hooks/use-office-catalog';
import { citiesOf, findCities } from '@/lib/client-registration/search';
import { useRegistrationStore } from '@/stores/registration-store';

export default function RegistrationCityScreen() {
  const ui = useAuthUi();
  const router = useRouter();
  const chooseCity = useRegistrationStore((state) => state.chooseCity);
  const [query, setQuery] = useState('');
  const { offices, loading, error, reload } = useOfficeCatalog();
  const cities = findCities(citiesOf(offices), query);

  const open = (city: string) => {
    chooseCity(city);
    router.push('/register/office');
  };

  return (
    <AuthScreen title="Выберите город" subtitle="В списке только города с доступными бизнес-центрами." onBack={router.back}>
      <SearchField value={query} onChange={setQuery} placeholder="Название города" style={styles.search} />
      {loading ? (
        <View accessibilityLabel="Загружаем города" style={styles.list}>
          {[1, 2, 3].map((row) => (
            <View key={row} style={[styles.city, { backgroundColor: ui.auth.field }]} />
          ))}
        </View>
      ) : cities.length ? (
        <View style={styles.list}>
          {cities.map((city) => (
            <Pressable
              key={city}
              onPress={() => open(city)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.city, { backgroundColor: ui.auth.card }, pressed && styles.pressed]}
            >
              <Text style={[styles.name, { color: ui.fg() }]}>{city}</Text>
              <AuthGlyph name="forward" color={ui.auth.muted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <CatalogState
          error={error}
          onReload={reload}
          query={query}
          onClear={() => setQuery('')}
          notFound={{ title: 'Город не найден', text: 'Проверьте название города' }}
          empty={{ title: 'Нет доступных городов', text: 'Сейчас регистрация закрыта. Попробуйте позже.' }}
        />
      )}
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  search: { marginTop: 20 },
  list: { marginTop: 15, gap: 10 },
  city: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 },
  pressed: { opacity: 0.8 },
  name: { flexShrink: 1, fontSize: 16, lineHeight: 21, fontWeight: '500' },
});
