import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

/** Экран снова на виду: его данные могли изменить на другом экране. Первое открытие не считается. `onReturn` — useCallback. */
export function useReturnEffect(onReturn: () => void): void {
  const opened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (opened.current) onReturn();
      opened.current = true;
    }, [onReturn]),
  );
}
