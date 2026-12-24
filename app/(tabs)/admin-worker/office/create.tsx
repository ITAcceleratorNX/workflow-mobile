import { OfficeFields } from '@/components/offices/office-fields';
import { useOffices } from '@/components/offices/offices-provider';
import { FormActions } from '@/components/organizations/form-actions';
import { OrganizationScreen } from '@/components/organizations/organization-screen';
import { useBackToOffices } from '@/hooks/use-back-to-offices';
import { useOrganizationForm } from '@/hooks/use-organization-form';
import { officesApi } from '@/lib/offices-api';
import { newOfficeForm } from '@/lib/offices/form';

/** «Добавить офис». Категории услуг к нему добавляет сервис. */
export default function CreateOfficeScreen() {
  const { back, backIfHere } = useBackToOffices();
  const { refresh, thenRefresh, setOutcome } = useOffices();
  const { field, message, saving, submit } = useOrganizationForm(newOfficeForm, {
    send: async (office) => thenRefresh(await officesApi.create(office)),
    onDone: () => {
      setOutcome('added');
      backIfHere();
    },
    onRefused: refresh,
  });

  return (
    <OrganizationScreen title="Добавить офис" onBack={back}>
      <OfficeFields field={field} />
      <FormActions label="Сохранить офис" savingLabel="Сохранение…" saving={saving} message={message} onSubmit={submit} onCancel={back} />
    </OrganizationScreen>
  );
}
