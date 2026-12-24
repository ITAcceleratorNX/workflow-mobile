import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { OrganizationButton } from '@/components/organizations/organization-button';
import { OrganizationGlyph } from '@/components/organizations/organization-glyph';
import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { officeAddress } from '@/lib/offices/texts';
import type { ManagedOffice } from '@/lib/offices/types';
import { officeHours } from '@/lib/offices/working-hours';

function OfficeSummary({ office, children }: { office: ManagedOffice; children?: ReactNode }) {
  const ui = useOrganizationUi();
  return (
    <View style={styles.summary}>
      <Text style={[styles.name, { color: ui.fg() }]}>{office.name}</Text>
      <Text style={[styles.address, { color: ui.fg(0.5) }]}>{officeAddress(office)}</Text>
      {children}
    </View>
  );
}

/** Кнопка внутри раскрытой карточки. */
function CardAction({ title, icon, wide = false, onPress }: { title: string; icon: 'edit' | 'archive'; wide?: boolean; onPress: () => void }) {
  const ui = useOrganizationUi();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.action,
        wide && styles.wide,
        { backgroundColor: ui.org.control, borderColor: ui.org.controlLine },
        pressed && styles.pressed,
      ]}
    >
      <OrganizationGlyph name={icon} color={ui.fg(0.8)} />
      <Text style={[styles.actionLabel, { color: ui.fg() }]}>{title}</Text>
    </Pressable>
  );
}

interface ActiveOfficeCardProps {
  office: ManagedOffice;
  open: boolean;
  onToggle: () => void;
  onChange: () => void;
  onRooms: () => void;
  onArchive: () => void;
}

/** Действующий БЦ: по касанию — часы работы, переговорные и действия. */
export function ActiveOfficeCard({ office, open, onToggle, onChange, onRooms, onArchive }: ActiveOfficeCardProps) {
  const ui = useOrganizationUi();
  const { start, end } = officeHours(office);
  const quiet = ui.fg(0.63);
  return (
    <View style={[styles.card, open && styles.opened, { backgroundColor: ui.org.card, borderColor: ui.fg(0.08) }]}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.head, open ? styles.openedHead : styles.closedHead, pressed && styles.pressed]}
      >
        <OfficeSummary office={office} />
        {open ? <OrganizationGlyph name="up" size={18} color={ui.fg(0.8)} /> : <OrganizationGlyph name="forward" color={ui.fg(0.55)} />}
      </Pressable>
      {open ? (
        <View style={styles.details}>
          <View accessible style={styles.row}>
            <OrganizationGlyph name="clock" color={quiet} />
            <Text style={[styles.rowLabel, { color: quiet }]}>Часы работы</Text>
            <Text style={[styles.hours, { color: ui.fg() }]}>
              {start}–{end}
            </Text>
          </View>
          <Pressable
            onPress={onRooms}
            hitSlop={{ top: 5, bottom: 5 }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <OrganizationGlyph name="people" size={18} color={quiet} />
            <Text style={[styles.rowLabel, { color: quiet }]}>Переговорные</Text>
            <OrganizationGlyph name="forward" color={ui.fg(0.55)} />
          </Pressable>
          <View style={styles.actions}>
            <CardAction wide title="Редактировать" icon="edit" onPress={onChange} />
            <CardAction title="В архив" icon="archive" onPress={onArchive} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

interface ArchivedOfficeCardProps {
  office: ManagedOffice;
  /** Нет — места для него сейчас нет. */
  onRestore?: () => void;
}

/** БЦ в архиве: его можно только вернуть. */
export function ArchivedOfficeCard({ office, onRestore }: ArchivedOfficeCardProps) {
  const ui = useOrganizationUi();
  return (
    <View style={styles.archived}>
      <Pressable
        onPress={onRestore}
        disabled={!onRestore}
        accessibilityRole={onRestore ? 'button' : 'text'}
        style={({ pressed }) => [
          styles.card,
          styles.head,
          styles.closedHead,
          { backgroundColor: ui.org.card, borderColor: ui.fg(0.08) },
          pressed && styles.pressed,
        ]}
      >
        <OfficeSummary office={office}>
          <Text style={[styles.status, { color: ui.org.link }]}>В архиве</Text>
        </OfficeSummary>
        {onRestore ? <OrganizationGlyph name="forward" color={ui.fg(0.55)} /> : null}
      </Pressable>
      <OrganizationButton title="Восстановить БЦ" disabled={!onRestore} onPress={() => onRestore?.()} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 17 },
  opened: { borderRadius: 15 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  closedHead: { padding: 16 },
  openedHead: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12 },
  summary: { flex: 1, gap: 5 },
  name: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  address: { fontSize: 14, lineHeight: 19 },
  status: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
  details: { gap: 12, paddingHorizontal: 16, paddingBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  rowLabel: { flex: 1, fontSize: 14, lineHeight: 18, fontWeight: '500' },
  hours: { fontSize: 15, lineHeight: 18, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 10 },
  action: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderRadius: 10, paddingHorizontal: 11 },
  wide: { flex: 1 },
  actionLabel: { fontSize: 14, lineHeight: 17, fontWeight: '500' },
  archived: { gap: 15 },
  pressed: { opacity: 0.7 },
});
