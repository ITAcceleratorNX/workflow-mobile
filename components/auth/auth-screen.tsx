import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthUi } from '@/hooks/use-auth-ui';

import { AuthGlyph } from './auth-glyph';

interface AuthScreenProps {
  title: string;
  subtitle?: string;
  /** Нет — экран начинается с заголовка: на этот шаг пришли по приглашению. */
  onBack?: () => void;
  /** Уйти нельзя: запрос отправляется. Место кнопки остаётся, чтобы форма не сдвинулась. */
  locked?: boolean;
  /** `form` — форма профиля: отступы по бокам больше. */
  look?: 'step' | 'form';
  /** Закреплено внизу экрана. */
  footer?: ReactNode;
  children: ReactNode;
}

/** Шаг регистрации: «Назад», заголовок и содержимое, которое прокручивается. */
export function AuthScreen({ title, subtitle, onBack, locked = false, look = 'step', footer, children }: AuthScreenProps) {
  const ui = useAuthUi();
  const insets = useSafeAreaInsets();
  const form = look === 'form';

  return (
    <View style={[styles.fill, { backgroundColor: ui.canvas, paddingTop: insets.top }]}>
      {onBack ? (
        <View style={[styles.bar, form && styles.formBar]}>
          {locked ? null : (
            <Pressable
              onPress={onBack}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Назад"
              style={({ pressed }) => [styles.back, pressed && styles.pressed]}
            >
              <AuthGlyph name="back" color={ui.auth.link} />
              <Text style={[styles.backLabel, { color: ui.auth.link }]}>Назад</Text>
            </Pressable>
          )}
        </View>
      ) : null}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            form && styles.form,
            !onBack && styles.first,
            { paddingBottom: footer ? 16 : insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          <Text accessibilityRole="header" style={[styles.title, { color: ui.fg() }]}>
            {title}
          </Text>
          {subtitle ? <Text style={[styles.subtitle, { color: ui.auth.muted }]}>{subtitle}</Text> : null}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
      {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>{footer}</View> : null}
    </View>
  );
}

/** Почему не получилось — под полем, к которому относится. */
export function AuthProblem({ children, style }: { children: string; style?: StyleProp<TextStyle> }) {
  const ui = useAuthUi();
  return (
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.problem, { color: ui.auth.danger }, style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { height: 48, paddingTop: 4, paddingHorizontal: 12 },
  formBar: { paddingHorizontal: 16 },
  back: { alignSelf: 'flex-start', height: 44, flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 12 },
  backLabel: { fontSize: 16, lineHeight: 21, fontWeight: '500' },
  pressed: { opacity: 0.6 },
  content: { flexGrow: 1, paddingTop: 10, paddingHorizontal: 16 },
  form: { paddingTop: 6, paddingHorizontal: 20 },
  first: { paddingTop: 24 },
  title: { fontSize: 24, lineHeight: 32, fontWeight: '600' },
  subtitle: { marginTop: 7, fontSize: 15, lineHeight: 20 },
  footer: { paddingHorizontal: 16, paddingTop: 10 },
  problem: { marginTop: 16, fontSize: 15, lineHeight: 20 },
});
