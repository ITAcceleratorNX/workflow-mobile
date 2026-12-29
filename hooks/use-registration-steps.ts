import { useNavigation } from 'expo-router';
import { CommonActions } from 'expo-router/react-navigation';
import { useCallback } from 'react';

type RegistrationStep = 'index' | 'code' | 'city' | 'office' | 'profile' | 'status';

/**
 * Открывает последний из шагов и ставит под него остальные: «Назад» и жест ведут по ним, хотя сами шаги клиент мог и
 * пропустить, например выбор БЦ по приглашению.
 */
export function useRegistrationSteps() {
  const navigation = useNavigation();
  return useCallback(
    (...steps: RegistrationStep[]) =>
      navigation.dispatch(CommonActions.reset({ index: steps.length - 1, routes: steps.map((name) => ({ name })) })),
    [navigation],
  );
}
