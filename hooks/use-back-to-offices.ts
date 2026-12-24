import { useNavigation, useRouter } from 'expo-router';

/** Со вложенного экрана — к списку БЦ. `ifHere` — после сохранения: пока оно шло, человек мог уйти сам, и возвращать его незачем. */
export function useBackToOffices() {
  const router = useRouter();
  const navigation = useNavigation();
  const back = () => router.dismissTo('/admin-worker/office');
  return {
    back,
    backIfHere: () => {
      if (navigation.isFocused()) back();
    },
  };
}
