import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { organizationRoleLabel } from '@/constants/profile';
import { Spacing } from '@/constants/theme';
import { useProductUi } from '@/hooks/use-product-ui';

interface AccessScreenProps {
  title: string;
  /** Чей это вход: организация и роль под названием продукта. */
  organizationName?: string;
  role?: string;
  children: ReactNode;
}

/** Экран, пока кабинет закрыт: смена временного пароля, «Доступ приостановлен» (Figma, раздел 10). */
export function AccessScreen({ title, organizationName, role, children }: AccessScreenProps) {
  const ui = useProductUi();
  const insets = useSafeAreaInsets();
  const owner = [organizationName, role && organizationRoleLabel(role)].filter(Boolean).join('   ·   ');

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { backgroundColor: ui.canvas }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.xxl, paddingBottom: insets.bottom + Spacing.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.product, { color: ui.fg() }]}>WorkFlow</Text>
          {owner ? <Text style={[styles.owner, { color: ui.fg(0.7) }]}>{owner}</Text> : null}
          <Text style={[styles.title, { color: ui.fg() }]} accessibilityRole="header">
            {title}
          </Text>
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: Spacing.lg, gap: 18 },
  header: { gap: 18 },
  product: { fontSize: 22, lineHeight: 26, fontWeight: '700' },
  owner: { fontSize: 15, lineHeight: 21 },
  title: { fontSize: 24, lineHeight: 34, fontWeight: '700' },
});
