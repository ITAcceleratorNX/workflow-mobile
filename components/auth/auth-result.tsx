import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthUi } from '@/hooks/use-auth-ui';

import { AuthGlyph, type AuthGlyphName } from './auth-glyph';

interface AuthResultProps {
  glyph: AuthGlyphName;
  tone?: 'notice' | 'success' | 'danger';
  title: string;
  text: string;
  /** `list` — вместо списка внутри шага, `waiting` — запрос ждёт решения: текст свободнее. */
  look?: 'screen' | 'waiting' | 'list';
}

/** Знак, заголовок и пояснение по центру. */
export function AuthResult({ glyph, tone = 'notice', title, text, look = 'screen' }: AuthResultProps) {
  const ui = useAuthUi();
  const [color, soft] = {
    notice: [ui.auth.link, ui.auth.noticeSoft],
    success: [ui.auth.success, ui.auth.successSoft],
    danger: [ui.auth.danger, ui.auth.dangerSoft],
  }[tone];
  return (
    <View style={styles.result} accessibilityLiveRegion="polite">
      <View style={[styles.tile, { backgroundColor: soft }]}>
        <AuthGlyph name={glyph} color={color} size={32} />
      </View>
      <Text accessibilityRole="header" style={[TITLE[look], { color: ui.fg() }]}>
        {title}
      </Text>
      <Text style={[TEXT[look], { color: ui.auth.muted }]}>{text}</Text>
    </View>
  );
}

interface AuthResultScreenProps extends AuthResultProps {
  /** `center` — решение по запросу: посередине экрана. */
  place?: 'top' | 'center';
  /** Кнопки под пояснением. */
  children: ReactNode;
}

/** Экран, на котором кроме итога и кнопок ничего нет. */
export function AuthResultScreen({ place = 'top', children, ...result }: AuthResultScreenProps) {
  const ui = useAuthUi();
  const insets = useSafeAreaInsets();
  const above = result.look === 'waiting' ? 136 : 99;
  return (
    <ScrollView
      style={{ backgroundColor: ui.canvas }}
      contentContainerStyle={[
        styles.screen,
        place === 'center' ? styles.center : { paddingTop: insets.top + above },
        { paddingBottom: insets.bottom + 24 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <AuthResult {...result} />
      {children}
    </ScrollView>
  );
}

const TITLE = StyleSheet.create({
  screen: { marginTop: 20, fontSize: 24, lineHeight: 32, fontWeight: '600', textAlign: 'center' },
  waiting: { marginTop: 18, fontSize: 24, lineHeight: 32, fontWeight: '600', textAlign: 'center' },
  list: { marginTop: 20, fontSize: 20, lineHeight: 27, fontWeight: '600', textAlign: 'center' },
});

const TEXT = StyleSheet.create({
  screen: { marginTop: 9, fontSize: 16, lineHeight: 21, textAlign: 'center' },
  waiting: { marginTop: 20, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  list: { marginTop: 7, fontSize: 15, lineHeight: 20, textAlign: 'center' },
});

const styles = StyleSheet.create({
  screen: { flexGrow: 1, paddingHorizontal: 16 },
  center: { justifyContent: 'center' },
  result: { alignItems: 'center' },
  tile: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
});
