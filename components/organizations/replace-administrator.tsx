import { useState } from 'react';

import { useOrganizationForm } from '@/hooks/use-organization-form';
import { organizationsApi } from '@/lib/organizations-api';
import { employeeForm, newAdministratorForm } from '@/lib/organizations/form';
import type { AppointedAdministrator, NextAdministrator, OrganizationCard } from '@/lib/organizations/types';
import { formatPhone } from '@/lib/registration';

import { CandidateList } from './candidate-list';
import { FormActions } from './form-actions';
import { OrganizationField } from './organization-field';
import { OrganizationNotice } from './organization-notice';
import { OrganizationSegments } from './organization-segments';
import { useSheetLock } from './organization-sheet';

const PEOPLE = [
  { value: 'employee', label: 'Выбрать сотрудника' },
  { value: 'new', label: 'Добавить нового' },
] as const;

interface ReplaceAdministratorProps {
  organization: OrganizationCard;
  onCancel: () => void;
  /** `isNewPerson` — назначали по ФИО и телефону, а не выбирали сотрудника. */
  onReplaced: (organization: AppointedAdministrator, isNewPerson: boolean) => void;
  onRefused: () => void;
}

/** «Заменить Администратора»: на сотрудника организации или на нового человека. Никто не выбран заранее. */
export function ReplaceAdministrator({ organization, onCancel, onReplaced, onRefused }: ReplaceAdministratorProps) {
  const [person, setPerson] = useState<(typeof PEOPLE)[number]['value']>('employee');
  const isNew = person === 'new';

  const handlers = {
    send: (administrator: NextAdministrator) => organizationsApi.replaceAdministrator(organization.id, administrator),
    onDone: (replaced: AppointedAdministrator) => onReplaced(replaced, isNew),
    onRefused,
  };
  const employee = useOrganizationForm(employeeForm, handlers);
  const newcomer = useOrganizationForm(newAdministratorForm, handlers);
  const { message, saving, submit } = isNew ? newcomer : employee;
  useSheetLock(saving);

  return (
    <>
      <OrganizationSegments kind="choice" accessibilityLabel="Кого назначить" options={PEOPLE} value={person} disabled={saving} onChange={setPerson} />
      {isNew ? (
        <>
          <OrganizationField label="ФИО нового Администратора" maxLength={255} autoCapitalize="words" {...newcomer.field('full_name')} />
          <OrganizationField
            label="Номер телефона"
            keyboardType="phone-pad"
            {...newcomer.field('phone')}
            onChangeText={(value) => newcomer.change('phone', formatPhone(value))}
          />
        </>
      ) : (
        <CandidateList
          organizationId={organization.id}
          chosenId={Number(employee.fields.user_id) || null}
          error={employee.errors.user_id}
          disabled={saving}
          onChoose={(candidate) => employee.change('user_id', candidate ? String(candidate.id) : '')}
        />
      )}
      {organization.admins.length ? (
        <OrganizationNotice tone="warning">Все сеансы прежнего Администратора завершатся. История работы сохранится.</OrganizationNotice>
      ) : null}
      <FormActions label="Подтвердить замену" savingLabel="Замена…" saving={saving} message={message} onSubmit={submit} onCancel={onCancel} />
    </>
  );
}
