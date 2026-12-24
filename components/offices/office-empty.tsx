import { StyleSheet, Text, View } from 'react-native';

import { OrganizationGlyph } from '@/components/organizations/organization-glyph';
import { useOrganizationUi } from '@/hooks/use-organization-ui';

/** Пустой список: чего нет и что с этим делать. */
export function EmptyPanel({ title, text }: { title: string; text: string }) {
  const ui = useOrganizationUi();
  return (
    <View style={[styles.panel, { backgroundColor: ui.org.card, borderColor: ui.fg(0.08) }]}>
      <Text style={[styles.title, { color: ui.fg() }]}>{title}</Text>
      <Text style={[styles.text, { color: ui.fg(0.5) }]}>{text}</Text>
    </View>
  );
}

export function EmptyArchive() {
  const ui = useOrganizationUi();
  return (
    <View style={[styles.archive, { backgroundColor: ui.org.card }]}>
      <OrganizationGlyph name="archive" size={32} color={ui.fg(0.55)} />
      <Text style={[styles.archiveTitle, { color: ui.fg() }]}>Архив пуст</Text>
      <Text style={[styles.archiveText, { color: ui.fg(0.63) }]}>Здесь появятся бизнес-центры, которые вы перенесёте в архив.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 8, borderWidth: 1, borderRadius: 15, padding: 22 },
  title: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  text: { fontSize: 14, lineHeight: 19 },
  archive: { alignItems: 'center', gap: 10, borderRadius: 12, padding: 24 },
  archiveTitle: { fontSize: 18, lineHeight: 21, fontWeight: '600' },
  archiveText: { fontSize: 14, lineHeight: 17, textAlign: 'center' },
});
