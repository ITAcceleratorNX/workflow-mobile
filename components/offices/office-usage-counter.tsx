import { StyleSheet, Text, View } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';
import type { OfficeUsage } from '@/lib/organizations/types';

/** Занятые места. Кабинеты, переговорные и арендаторы мест не занимают. */
export function OfficeUsageCounter({ usage: { active, limit, unlimited } }: { usage: OfficeUsage }) {
  const ui = useOrganizationUi();
  if (unlimited || limit === null) return <Text style={[styles.value, { color: ui.fg() }]}>Без лимита</Text>;
  return (
    <View accessible accessibilityLabel={`Подключено БЦ: ${active} из ${limit}`} style={styles.row}>
      <Text style={[styles.label, { color: ui.fg(0.63) }]}>
        Подключено БЦ{'  '}
        <Text style={[styles.value, { color: ui.fg() }]}>
          {active} из {limit}
        </Text>
      </Text>
      <View style={[styles.scale, { backgroundColor: ui.org.controlLine }]}>
        <View style={[styles.filled, { backgroundColor: ui.org.link, width: `${Math.min(1, active / limit) * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  label: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
  value: { fontSize: 14, lineHeight: 17, fontWeight: '600' },
  scale: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  filled: { height: '100%', borderRadius: 2 },
});
