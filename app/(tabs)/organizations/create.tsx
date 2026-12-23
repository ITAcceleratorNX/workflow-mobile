import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AdministratorAccess, ONE_TIME_PASSWORD } from '@/components/organizations/administrator-access';
import { OrganizationButton } from '@/components/organizations/organization-button';
import { OrganizationField } from '@/components/organizations/organization-field';
import { OrganizationNotice } from '@/components/organizations/organization-notice';
import { OrganizationScreen } from '@/components/organizations/organization-screen';
import { useOrganizationForm } from '@/hooks/use-organization-form';
import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { organizationsApi } from '@/lib/organizations-api';
import { newOrganizationForm } from '@/lib/organizations/form';
import type { CreatedOrganization } from '@/lib/organizations/types';
import { formatPhone } from '@/lib/registration';
import { newRequestId } from '@/lib/task-comments/request-id';

/** «Создать организацию»: форма, а после создания — доступ её первого Администратора. */
export default function CreateOrganizationScreen() {
  const router = useRouter();
  const [created, setCreated] = useState<CreatedOrganization | null>(null);
  const openRegistry = () => router.dismissTo('/organizations');

  return (
    <OrganizationScreen title={created ? 'Организация создана' : 'Создать организацию'} onBack={openRegistry}>
      {created ? (
        <CreatedAccess
          organization={created}
          onClose={openRegistry}
          onOpenCard={() => router.replace({ pathname: '/organizations/[id]', params: { id: created.id } })}
        />
      ) : (
        <CreateForm onCreated={setCreated} onCancel={openRegistry} />
      )}
    </OrganizationScreen>
  );
}

function CreateForm({ onCreated, onCancel }: { onCreated: (organization: CreatedOrganization) => void; onCancel: () => void }) {
  const ui = useOrganizationUi();
  const [formKey] = useState(() => newRequestId());
  const { change, field, message, saving, submit } = useOrganizationForm(newOrganizationForm, {
    send: (organization) => organizationsApi.create(organization, formKey),
    onDone: onCreated,
  });

  return (
    <>
      <OrganizationField label="Название организации" maxLength={255} {...field('name')} />
      <OrganizationField label="ФИО Администратора" maxLength={255} autoCapitalize="words" {...field('admin_full_name')} />
      <OrganizationField
        label="Телефон"
        keyboardType="phone-pad"
        {...field('admin_phone')}
        onChangeText={(value) => change('admin_phone', formatPhone(value))}
      />
      <OrganizationField label="Лимит БЦ" keyboardType="number-pad" {...field('office_limit')} />
      <Text style={[styles.note, { color: ui.fg(0.5) }]}>Город и адрес указываются при добавлении офиса.</Text>
      {message ? <OrganizationNotice tone="failed">{message}</OrganizationNotice> : null}
      <OrganizationButton title={saving ? 'Создание…' : 'Создать'} busy={saving} onPress={submit} />
      <OrganizationButton title="Отмена" tone="text" disabled={saving} onPress={onCancel} />
    </>
  );
}

interface CreatedAccessProps {
  organization: CreatedOrganization;
  onClose: () => void;
  onOpenCard: () => void;
}

function CreatedAccess({ organization: { name, admins, temporary_password }, onClose, onOpenCard }: CreatedAccessProps) {
  const ui = useOrganizationUi();
  const [administrator] = admins;
  return (
    <>
      <View style={[styles.card, { backgroundColor: ui.org.card, borderColor: ui.fg(0.08) }]}>
        <Text style={[styles.name, { color: ui.fg() }]}>{name}</Text>
        <Text style={[styles.note, { color: ui.fg(0.5) }]}>{administrator?.full_name}</Text>
        <AdministratorAccess phone={administrator?.phone} password={temporary_password} />
      </View>
      {temporary_password === undefined ? (
        <>
          <OrganizationNotice tone="warning">
            Организация уже создана этой формой, и временный пароль повторно не показывается. Выдайте новый в карточке организации.
          </OrganizationNotice>
          <OrganizationButton title="Открыть карточку" onPress={onOpenCard} style={styles.close} />
        </>
      ) : (
        <>
          <OrganizationNotice tone="warning">{ONE_TIME_PASSWORD}</OrganizationNotice>
          <OrganizationButton title="Закрыть" onPress={onClose} style={styles.close} />
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 14, lineHeight: 19 },
  card: { gap: 16, borderWidth: 1, borderRadius: 15, padding: 20 },
  name: { fontSize: 19, lineHeight: 25, fontWeight: '600' },
  close: { minHeight: 40, borderRadius: 10 },
});
