import { StyleSheet, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthResult } from '@/components/auth/auth-result';
import { NETWORK_FAILURE_MESSAGE } from '@/lib/api-errors';

interface Message {
  title: string;
  text: string;
}

interface CatalogStateProps {
  /** Список не загрузился. */
  error: string | null;
  onReload: () => void;
  query: string;
  onClear: () => void;
  /** По запросу ничего нет. */
  notFound: Message;
  /** Выбирать не из чего и без запроса. */
  empty: Message;
}

/** Вместо списка городов или БЦ: не загрузился, ничего не нашлось, пусто. */
export function CatalogState({ error, onReload, query, onClear, notFound, empty }: CatalogStateProps) {
  if (error) {
    const text = error === NETWORK_FAILURE_MESSAGE ? 'Проверьте подключение к интернету.' : 'Попробуйте ещё раз чуть позже.';
    return (
      <View style={styles.state}>
        <AuthResult look="list" glyph="offline" title="Не удалось загрузить список" text={text} />
        <AuthButton title="Повторить" onPress={onReload} style={styles.action} />
      </View>
    );
  }
  return (
    <View style={styles.state}>
      <AuthResult look="list" glyph="search" {...(query ? notFound : empty)} />
      {query ? <AuthButton title="Очистить поиск" onPress={onClear} style={styles.action} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  state: { marginTop: 39 },
  action: { marginTop: 16 },
});
