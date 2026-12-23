import { Fragment } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';
import type { registryTotals } from '@/lib/organizations/registry';

const TOTALS = [
  { key: 'all', label: 'Всего' },
  { key: 'active', label: 'Активных' },
  { key: 'offices', label: 'БЦ' },
  { key: 'users', label: 'Пользователей' },
] as const;

/** Показатели всей платформы. null — ещё не загружены. */
export function RegistryTotals({ totals }: { totals: ReturnType<typeof registryTotals> | null }) {
  const ui = useOrganizationUi();
  return (
    <View style={[styles.card, { backgroundColor: ui.org.card }]}>
      {TOTALS.map(({ key, label }, index) => (
        <Fragment key={key}>
          {index > 0 ? <View style={[styles.divider, { backgroundColor: ui.org.line }]} /> : null}
          <View accessible accessibilityLabel={`${label}: ${totals ? totals[key] : 'загружается'}`} style={styles.total}>
            <Text style={[styles.value, { color: ui.fg() }]}>{totals ? totals[key] : '—'}</Text>
            <Text style={[styles.label, { color: ui.fg(0.65) }]} numberOfLines={1}>
              {label}
            </Text>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 15, paddingVertical: 15 },
  divider: { width: 1, height: 30 },
  // Ширина — по подписи, как в макете: «Пользователей» длиннее остальных.
  total: { flexGrow: 1, alignItems: 'center', gap: 4, paddingHorizontal: 6 },
  value: { fontSize: 21, lineHeight: 25, fontWeight: '600' },
  label: { fontSize: 12, lineHeight: 14 },
});
