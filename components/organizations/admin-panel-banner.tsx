import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { workspaceSwitch } from '@/lib/workspace-switch';

import { OrganizationButton } from './organization-button';
import { OrganizationGlyph } from './organization-glyph';

/** Пока открыта панель Администратора: чьей организацией управляет Руководитель и как вернуться. */
export function AdminPanelBanner({ organizationName }: { organizationName: string }) {
  const ui = useOrganizationUi();
  const [leaving, setLeaving] = useState(false);

  const leave = () => {
    setLeaving(true);
    void workspaceSwitch.leavePanel();
  };

  return (
    <View accessibilityLabel="Панель Администратора" style={[styles.banner, { backgroundColor: ui.org.card, borderColor: ui.org.line }]}>
      <Text style={[styles.text, { color: ui.fg(0.8) }]}>Вы управляете организацией {organizationName}</Text>
      <OrganizationButton
        tone="neutral"
        look="sheet"
        title="В кабинет руководителя"
        icon={<OrganizationGlyph name="leave" color={ui.fg()} />}
        busy={leaving}
        onPress={leave}
        style={styles.leave}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { gap: 10, borderWidth: 1, borderRadius: 12, padding: 14 },
  text: { fontSize: 15, lineHeight: 18, fontWeight: '500' },
  leave: { minHeight: 46, gap: 9, borderRadius: 10 },
});
