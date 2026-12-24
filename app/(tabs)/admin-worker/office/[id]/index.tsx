import { useState } from 'react';

import { OfficeExtraFields } from '@/components/offices/office-extra-fields';
import { OfficeFields } from '@/components/offices/office-fields';
import { OfficesState, useOffices, useRouteOffice } from '@/components/offices/offices-provider';
import { FormActions } from '@/components/organizations/form-actions';
import { OrganizationScreen } from '@/components/organizations/organization-screen';
import { useBackToOffices } from '@/hooks/use-back-to-offices';
import { useOrganizationForm } from '@/hooks/use-organization-form';
import { officesApi } from '@/lib/offices-api';
import { changeOfficeForm } from '@/lib/offices/form';
import type { ManagedOffice } from '@/lib/offices/types';

/** «Редактировать офис». */
export default function ChangeOfficeScreen() {
  const { back } = useBackToOffices();
  const office = useRouteOffice();
  return (
    <OrganizationScreen title="Редактировать офис" onBack={back}>
      {office ? <ChangeForm key={office.id} office={office} /> : <OfficesState />}
    </OrganizationScreen>
  );
}

function ChangeForm({ office }: { office: ManagedOffice }) {
  const { back, backIfHere } = useBackToOffices();
  const { refresh, thenRefresh } = useOffices();
  // Форма помнит значения, с которыми открылась: БЦ под ней может обновиться.
  const [form] = useState(() => changeOfficeForm(office));
  const { change, field, fields, message, saving, submit } = useOrganizationForm(form, {
    send: async (changed) => (Object.keys(changed).length ? thenRefresh(await officesApi.change(office.id, changed)) : { ok: true, data: office }),
    onDone: backIfHere,
    onRefused: refresh,
  });

  return (
    <>
      <OfficeFields field={field} />
      <OfficeExtraFields fields={fields} field={field} change={change} />
      <FormActions label="Сохранить изменения" savingLabel="Сохранение…" saving={saving} message={message} onSubmit={submit} onCancel={back} />
    </>
  );
}
