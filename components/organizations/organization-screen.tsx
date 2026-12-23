import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeyboardDoneAccessory, PageLoader, PullToRefresh } from '@/components/ui';
import { ROLE_TRANSLATIONS } from '@/constants/profile';
import { useOrganizationUi } from '@/hooks/use-organization-ui';

import { OrganizationButton } from './organization-button';
import { OrganizationGlyph } from './organization-glyph';
import { OrganizationSwitcher } from './organization-switcher';

interface OrganizationScreenProps {
  title: string;
  onBack: () => void;
  /** Кнопка справа от заголовка. */
  action?: ReactNode;
  /** Потянуть вниз — обновить. */
  onRefresh?: () => Promise<void>;
  children: ReactNode;
}

/** Экран раздела «Организации»: «Назад» и выбор рабочей организации закреплены, остальное прокручивается. */
export function OrganizationScreen({ title, onBack, action, onRefresh, children }: OrganizationScreenProps) {
  const ui = useOrganizationUi();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  };
  const content = (
    <ScrollView
      style={styles.fill}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={[styles.title, { color: ui.fg() }]}>
            {title}
          </Text>
          <Text style={[styles.role, { color: ui.fg(0.5) }]}>{ROLE_TRANSLATIONS.manager}</Text>
        </View>
        {action}
      </View>
      {children}
    </ScrollView>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.fill, { backgroundColor: ui.canvas }]}>
      <View style={[styles.bar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={onBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Назад"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <OrganizationGlyph name="back" color={ui.org.link} />
          <Text style={[styles.backLabel, { color: ui.org.link }]}>Назад</Text>
        </Pressable>
        <OrganizationSwitcher />
      </View>
      {onRefresh ? (
        <PullToRefresh refreshing={refreshing} onRefresh={refresh}>
          {content}
        </PullToRefresh>
      ) : (
        content
      )}
      <KeyboardDoneAccessory />
    </KeyboardAvoidingView>
  );
}

interface OrganizationStateProps {
  title: string;
  /** Идёт загрузка. */
  loading?: boolean;
  /** Не удалось: экранный диктор прочитает сразу. */
  failed?: boolean;
  action?: { label: string; onPress: () => void };
}

/** Вместо данных: загрузка, ошибка, пусто. */
export function OrganizationState({ title, loading = false, failed = false, action }: OrganizationStateProps) {
  const ui = useOrganizationUi();
  return (
    <View style={styles.state} accessibilityRole={failed ? 'alert' : undefined} accessibilityLiveRegion="polite">
      {loading ? <PageLoader size={56} /> : null}
      <Text style={[styles.stateTitle, { color: ui.fg() }]}>{title}</Text>
      {action ? <OrganizationButton title={action.label} onPress={action.onPress} style={styles.stateAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingHorizontal: 16, paddingBottom: 8 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 35 },
  backLabel: { fontSize: 16, lineHeight: 21, fontWeight: '500' },
  pressed: { opacity: 0.6 },
  content: { gap: 16, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heading: { flex: 1, gap: 3 },
  title: { fontSize: 24, lineHeight: 36, fontWeight: '600' },
  role: { fontSize: 14, lineHeight: 19 },
  state: { alignItems: 'center', gap: 16, paddingVertical: 40, paddingHorizontal: 16 },
  stateTitle: { fontSize: 17, lineHeight: 23, fontWeight: '600', textAlign: 'center' },
  stateAction: { alignSelf: 'center', minHeight: 40, borderRadius: 10, paddingHorizontal: 24 },
});
