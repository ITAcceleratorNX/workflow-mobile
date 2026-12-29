import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { useAuthUi } from '@/hooks/use-auth-ui';

interface AuthPromptProps {
  question: string;
  action: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

/** «Нет аккаунта? Зарегистрироваться» — вопрос и ссылка одной строкой. */
export function AuthPrompt({ question, action, onPress, style }: AuthPromptProps) {
  const ui = useAuthUi();
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={({ pressed }) => [styles.row, pressed && styles.pressed, style]}>
      <Text style={[styles.text, { color: ui.auth.placeholder }]}>{question}</Text>
      <Text style={[styles.text, styles.action, { color: ui.auth.link }]}>{action}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 44, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 5 },
  pressed: { opacity: 0.6 },
  text: { fontSize: 15, lineHeight: 21 },
  action: { fontWeight: '600' },
});
