import { useState, type ReactNode, type Ref } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeyboardDoneAccessory, PageLoader, PullToRefresh } from '@/components/ui';
import { ROLE_TRANSLATIONS } from '@/constants/profile';
import { useOrganizationName } from '@/hooks/use-organization-name';
import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { useAuthStore } from '@/stores/auth-store';

import { AdminPanelBanner } from './admin-panel-banner';
import { OrganizationButton } from './organization-button';
import { OrganizationGlyph } from './organization-glyph';
import { OrganizationSwitcher } from './organization-switcher';

interface OrganizationScreenProps {
  title: string;
  /** Под заголовком; обычно — кто работает: Руководитель или Администратор. */
  subtitle?: string;
  onBack: () => void;
  /** Кнопка справа от заголовка. */
  action?: ReactNode;
  /** Потянуть вниз — обновить. */
  onRefresh?: () => Promise<void>;
  scrollRef?: Ref<ScrollView>;
  children: ReactNode;
}

/**
 * Экран организаций и их БЦ: «Назад» и рабочая организация закреплены, остальное прокручивается. Общую строку над
 * разделом такие экраны не показывают (`needsWorkspaceBar`): организацию и выход из панели они называют сами.
 */
export function OrganizationScreen({ title, subtitle, onBack, action, onRefresh, scrollRef, children }: OrganizationScreenProps) {
  const ui = useOrganizationUi();
  const role = useAuthStore(({ account }) => ROLE_TRANSLATIONS[account?.role ?? '']);
  const panel = useAuthStore(({ workspace }) => (workspace?.adminPanel ? workspace : null));
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  };
  const content = (
    <ScrollView
      ref={scrollRef}
      style={styles.fill}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      showsVerticalScrollIndicator={false}
    >
      {panel ? <AdminPanelBanner organizationName={panel.organizationName} /> : null}
      <View style={styles.header}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={[styles.title, { color: ui.fg() }]}>
            {title}
          </Text>
          <Text style={[styles.role, { color: ui.fg(0.5) }]}>{subtitle ?? role}</Text>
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
        {panel ? null : <WorkingOrganization />}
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

/** С какой организацией идёт работа: Руководитель может её сменить, у Администратора она одна. */
function WorkingOrganization() {
  const isManager = useAuthStore(({ account }) => account?.role === 'manager');
  return isManager ? <OrganizationSwitcher /> : <OwnOrganization />;
}

function OwnOrganization() {
  const ui = useOrganizationUi();
  return (
    <Text numberOfLines={1} style={[styles.organization, { color: ui.fg() }]}>
      {useOrganizationName()}
    </Text>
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
  organization: { flexShrink: 1, fontSize: 14, lineHeight: 19, fontWeight: '500' },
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
