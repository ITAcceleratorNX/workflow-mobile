import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import { CatalogState } from '@/components/registration/catalog-state';
import { CityPicker } from '@/components/registration/city-picker';
import { OfficeCardSkeleton, OfficeOption } from '@/components/registration/office-card';
import { SearchField } from '@/components/registration/search-field';
import { useOfficeCatalog } from '@/hooks/use-office-catalog';
import { confirmedToken } from '@/lib/client-registration/progress';
import { citiesOf, findOffices } from '@/lib/client-registration/search';
import { useRegistrationStore } from '@/stores/registration-store';

export default function RegistrationOfficeScreen() {
  const router = useRouter();
  const city = useRegistrationStore((state) => state.city);
  const chosenId = useRegistrationStore((state) => state.office?.id);
  const confirmed = useRegistrationStore((state) => confirmedToken(state) !== null);
  const chooseCity = useRegistrationStore((state) => state.chooseCity);
  const chooseOffice = useRegistrationStore((state) => state.chooseOffice);
  const [query, setQuery] = useState('');
  const { offices, loading, error, reload } = useOfficeCatalog();

  if (!city) return <Redirect href="/register/city" />;

  const found = findOffices(offices, city, query);
  // Выбранный БЦ могли закрыть: в свежем списке его нет, и продолжать с ним нельзя.
  const chosen = offices.some(({ id }) => id === chosenId);

  const changeCity = (next: string) => {
    if (next !== city) setQuery('');
    chooseCity(next);
  };
  // БЦ из приглашения меняют и до проверки номера: тогда дальше — снова телефон.
  const proceed = () => (confirmed ? router.push('/register/profile') : router.dismissTo('/register'));

  return (
    <AuthScreen
      title="Выберите БЦ"
      onBack={router.back}
      footer={found.length ? <AuthButton title="Продолжить" onPress={proceed} disabled={!chosen} idle="neutral" /> : null}
    >
      <View style={styles.city}>
        <CityPicker city={city} cities={citiesOf(offices)} onChoose={changeCity} />
      </View>
      <SearchField value={query} onChange={setQuery} placeholder="Название или адрес БЦ" style={styles.search} />
      {loading ? (
        <View accessibilityLabel="Загружаем бизнес-центры" style={styles.list}>
          <OfficeCardSkeleton />
          <OfficeCardSkeleton />
          <OfficeCardSkeleton />
        </View>
      ) : (
        <>
          {found.length ? (
            <View accessibilityRole="radiogroup" style={styles.list}>
              {found.map((office) => (
                <OfficeOption key={office.id} office={office} chosen={office.id === chosenId} onChoose={() => chooseOffice(office)} />
              ))}
            </View>
          ) : (
            <CatalogState
              error={error}
              onReload={reload}
              query={query}
              onClear={() => setQuery('')}
              notFound={{ title: 'БЦ не найден', text: 'Проверьте название, адрес или город' }}
              empty={{ title: 'Нет доступных БЦ', text: 'Выберите другой город.' }}
            />
          )}
          <AuthButton
            title="Не нашли свой БЦ?"
            tone="link"
            onPress={() => router.push('/register/help')}
            style={found.length ? styles.help : styles.helpUnderState}
          />
        </>
      )}
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  city: { marginTop: 2 },
  search: { marginTop: 10 },
  list: { marginTop: 15, gap: 12 },
  help: { marginTop: 16 },
  helpUnderState: { marginTop: 10 },
});
