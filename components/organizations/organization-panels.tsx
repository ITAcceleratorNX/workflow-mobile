import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { usageLabel } from '@/lib/organizations/registry';
import type { OrganizationCard, OrganizationOffice } from '@/lib/organizations/types';

import { OrganizationButton } from './organization-button';

function Note({ children }: { children: ReactNode }) {
  const ui = useOrganizationUi();
  return <Text style={[styles.secondary, { color: ui.fg(0.5) }]}>{children}</Text>;
}

interface AdministratorsPanelProps {
  organization: OrganizationCard;
  /** Нет — действие недоступно, и кнопки нет. */
  onReplace?: () => void;
  onIssuePassword?: () => void;
}

/** Администратор сторонней организации один. У TMK их несколько, и общей замены нет. */
export function AdministratorsPanel({ organization: { admins }, onReplace, onIssuePassword }: AdministratorsPanelProps) {
  const ui = useOrganizationUi();
  return (
    <View style={[styles.administrators, { backgroundColor: ui.org.card, borderColor: ui.fg(0.08) }]}>
      <Note>{admins.length > 1 ? 'Администраторы' : 'Администратор'}</Note>
      {admins.length ? (
        admins.map(({ id, full_name, phone }) => (
          <View key={id} style={styles.administrator}>
            <Text style={[styles.administratorName, { color: ui.fg() }]}>{full_name}</Text>
            {phone ? <Note>{phone}</Note> : null}
          </View>
        ))
      ) : (
        <Text style={[styles.administratorName, { color: ui.fg() }]}>Администратор не назначен</Text>
      )}
      {onIssuePassword ? <OrganizationButton tone="text" title="Выдать новый пароль" onPress={onIssuePassword} /> : null}
      {onReplace ? <OrganizationButton tone="text" title="Заменить Администратора" onPress={onReplace} /> : null}
    </View>
  );
}

/** БЦ организации и занятые места. */
export function OfficesPanel({ organization: { offices, usage } }: { organization: OrganizationCard }) {
  const ui = useOrganizationUi();
  return (
    <>
      <View style={styles.officesHeader}>
        <Text accessibilityRole="header" style={[styles.officesTitle, { color: ui.fg() }]}>
          Бизнес-центры
        </Text>
        <Text style={[styles.usage, { color: ui.org.link }]}>{usageLabel(usage)}</Text>
      </View>
      {offices.length ? offices.map((office) => <OfficeCard key={office.id} office={office} />) : <Note>БЦ ещё не добавлены</Note>}
    </>
  );
}

function OfficeCard({ office: { name, city, address, archived_at } }: { office: OrganizationOffice }) {
  const ui = useOrganizationUi();
  const place = [city, address].filter(Boolean).join(', ');
  return (
    <View accessible style={[styles.office, { backgroundColor: ui.org.card, borderColor: ui.fg(0.08) }]}>
      <View style={styles.officeInfo}>
        <Text style={[styles.officeName, { color: ui.fg(archived_at ? 0.6 : 1) }]}>{name}</Text>
        {place ? <Note>{place}</Note> : null}
      </View>
      {archived_at ? <Note>В архиве</Note> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  secondary: { fontSize: 14, lineHeight: 19 },
  administrators: { gap: 10, borderWidth: 1, borderRadius: 15, padding: 16 },
  administrator: { gap: 10 },
  administratorName: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  officesHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  officesTitle: { flex: 1, fontSize: 18, lineHeight: 24, fontWeight: '600' },
  usage: { fontSize: 16, lineHeight: 21 },
  office: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 17, padding: 16 },
  officeInfo: { flex: 1, gap: 5 },
  officeName: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
});
