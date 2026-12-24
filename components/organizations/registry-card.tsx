import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { administratorsLabel, officesLabel } from '@/lib/organizations/registry';
import type { OrganizationSummary } from '@/lib/organizations/types';

import { OrganizationGlyph } from './organization-glyph';
import { OrganizationStatusBadge } from './organization-status';

interface RegistryCardProps {
  organization: OrganizationSummary;
  onPress: () => void;
}

/** Организация в списке: название, статус, Администратор, БЦ и люди. */
export function RegistryCard({ organization: { name, status, admins, usage, users_count }, onPress }: RegistryCardProps) {
  const ui = useOrganizationUi();
  const icon = ui.fg(0.6);
  const detail = [styles.detail, { color: ui.fg(0.68) }];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, { backgroundColor: ui.org.card }, pressed && styles.pressed]}
    >
      <View style={styles.info}>
        <View style={styles.line}>
          <Text style={[styles.name, { color: ui.fg() }]}>{name}</Text>
          <OrganizationStatusBadge status={status} />
        </View>
        <View style={styles.line}>
          <OrganizationGlyph name="person" color={icon} />
          <Text style={[styles.administrator, { color: ui.fg(0.8) }]}>{administratorsLabel(admins)}</Text>
        </View>
        <View style={styles.line}>
          <OrganizationGlyph name="offices" color={icon} />
          <Text style={detail}>{officesLabel(usage)}</Text>
          <View style={styles.gap} />
          <OrganizationGlyph name="people" color={icon} />
          <Text style={detail}>{users_count} чел.</Text>
        </View>
      </View>
      <OrganizationGlyph name="forward" color={ui.fg(0.5)} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 16, padding: 15 },
  pressed: { opacity: 0.7 },
  info: { flex: 1, gap: 10 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  gap: { width: 9 },
  name: { flex: 1, fontSize: 16, lineHeight: 19, fontWeight: '600' },
  administrator: { flex: 1, fontSize: 14, lineHeight: 17 },
  detail: { fontSize: 13, lineHeight: 16 },
});
