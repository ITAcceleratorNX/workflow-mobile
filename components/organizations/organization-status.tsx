import { StyleSheet, Text, View } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';
import type { OrganizationStatus } from '@/lib/organizations/types';

export const STATUS_LABELS: Record<OrganizationStatus, string> = { active: 'Активна', blocked: 'Заблокирована' };

/** Плашка статуса организации. */
export function OrganizationStatusBadge({ status }: { status: OrganizationStatus }) {
  const { org } = useOrganizationUi();
  const active = status === 'active';
  return (
    <View style={[styles.badge, { backgroundColor: active ? org.successSoft : org.dangerSoft }]}>
      <Text style={[styles.label, { color: active ? org.success : org.danger }]}>{STATUS_LABELS[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4 },
  label: { fontSize: 11, lineHeight: 13, fontWeight: '500' },
});
