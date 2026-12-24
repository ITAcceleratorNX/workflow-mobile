import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

/**
 * Экран снова на виду: его данные могли изменить на другом экране. Открытие самого экрана не считается, а вот экран,
 * который с самого начала лежал под открытым по ссылке, при первом показе уже устарел. `onReturn` — useCallback.
 */
export function useReturnEffect(onReturn: () => void): void {
  const navigation = useNavigation();
  const covered = useRef(false);
  useEffect(() => {
    covered.current = !navigation.isFocused();
  }, [navigation]);
  useFocusEffect(
    useCallback(() => {
      if (covered.current) onReturn();
      covered.current = false;
      return () => {
        covered.current = true;
      };
    }, [onReturn]),
  );
}
