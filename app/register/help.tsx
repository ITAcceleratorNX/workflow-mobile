import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthResultScreen } from '@/components/auth/auth-result';

export default function RegistrationHelpScreen() {
  const router = useRouter();
  return (
    <AuthResultScreen
      glyph="building"
      title="Не нашли свой БЦ?"
      text="Попросите у администрации вашего БЦ ссылку-приглашение. По ней город и бизнес-центр заполнятся автоматически."
    >
      <AuthButton title="Вернуться к поиску" onPress={router.back} style={styles.action} />
    </AuthResultScreen>
  );
}

const styles = StyleSheet.create({ action: { marginTop: 25 } });
