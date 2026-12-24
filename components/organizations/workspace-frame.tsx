import { usePathname, useSegments } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { needsWorkspaceBar } from '@/lib/workspace';
import { useAuthStore } from '@/stores/auth-store';

import { AdminPanelBanner } from './admin-panel-banner';
import { OrganizationSwitcher } from './organization-switcher';

/**
 * Над экранами, пока Руководитель работает с чужой организацией: с какой и как вернуться. Строка лежит поверх экрана, а
 * он видит её как более высокий верхний отступ, поэтому сами экраны о ней не знают.
 */
export function WorkspaceFrame({ children }: { children: ReactNode }) {
  const ui = useOrganizationUi();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  // У заставки тот же адрес «/», что и у главной, но она вне групп экранов: на ней ещё нечем управлять.
  const launching = (useSegments() as string[]).length === 0;
  const workspace = useAuthStore((state) => state.workspace);
  const [height, setHeight] = useState(0);

  const shown = !launching && needsWorkspaceBar(pathname, workspace);
  const top = shown ? Math.max(insets.top, height) : insets.top;
  const inner = useMemo(() => ({ ...insets, top }), [insets, top]);

  return (
    <View style={styles.fill}>
      <SafeAreaInsetsContext.Provider value={inner}>{children}</SafeAreaInsetsContext.Provider>
      {shown && workspace ? (
        <View
          onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
          style={[styles.bar, { paddingTop: insets.top + 8, backgroundColor: ui.canvas }]}
        >
          {workspace.adminPanel ? (
            <AdminPanelBanner organizationName={workspace.organizationName} />
          ) : (
            <View style={styles.row}>
              <Text style={[styles.label, { color: ui.fg(0.6) }]}>Рабочая организация</Text>
              <OrganizationSwitcher />
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  // Длинное название сокращает кнопку, а не переносит подпись.
  label: { flexShrink: 0, fontSize: 14, lineHeight: 19, fontWeight: '500' },
});
