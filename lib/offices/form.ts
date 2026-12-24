import { matching, optionalText, requiredText, type Check, type FieldErrors, type FormFields, type OrganizationForm } from '@/lib/organizations/form';

import { coordinateOf, coordinateProblem } from './coordinates';
import type { ManagedOffice, NewOffice, OfficeChange } from './types';
import { officeHours, timeOfDay } from './working-hours';

/** Все поля БЦ; в форме создания есть только первые пять. */
export type OfficeField = keyof OfficeChange;

const time = (required: string): Check => (text) =>
  !text ? required : timeOfDay(text) === null ? 'Укажите время, например 09:00' : null;

const OFFICE_CHECKS: Record<keyof NewOffice, Check> = {
  name: requiredText('Укажите название офиса'),
  city: requiredText('Укажите город'),
  address: requiredText('Укажите адрес'),
  working_hours_start: time('Укажите начало работы'),
  working_hours_end: time('Укажите конец работы'),
};

/** Проверенные поля в том виде, в каком их ждёт сервис. */
const officeOf = ({ name, city, address, working_hours_start, working_hours_end }: FormFields<keyof NewOffice>): NewOffice => ({
  name,
  city,
  address,
  working_hours_start: timeOfDay(working_hours_start) ?? '',
  working_hours_end: timeOfDay(working_hours_end) ?? '',
});

function hoursInOrder(fields: FormFields<keyof NewOffice>): FieldErrors<keyof NewOffice> {
  const { working_hours_start: start, working_hours_end: end } = officeOf(fields);
  return start < end ? {} : { working_hours_end: 'Конец работы должен быть позже начала' };
}

const TAKEN = { OFFICE_NAME_TAKEN: 'name', OFFICE_ADDRESS_TAKEN: 'address' } as const;

export const newOfficeForm: OrganizationForm<keyof NewOffice, NewOffice> = {
  initial: { working_hours_start: '09:00', working_hours_end: '18:00' },
  checks: OFFICE_CHECKS,
  together: hoursInOrder,
  body: officeOf,
  codes: TAKEN,
  failed: 'Не удалось добавить офис. Данные сохранены в форме. Повторите попытку.',
  lost: 'Сервер не ответил. Повторите попытку: если офис уже добавлен, второй не появится.',
};

const numberOf = (value: string | number | null) => (value === null || value === '' ? null : Number(value));

/** Прежние значения в том же виде, в каком их читает форма. */
function valuesOf(office: ManagedOffice): Required<OfficeChange> {
  const { start, end } = officeHours(office);
  return {
    name: office.name,
    city: office.city,
    address: office.address,
    working_hours_start: start,
    working_hours_end: end,
    block: office.block || null,
    floor: office.floor,
    lat: numberOf(office.lat),
    lon: numberOf(office.lon),
    auto_track_enabled: office.auto_track_enabled,
  };
}

/** Отправляет только изменённое, чтобы не вернуть назад то, что тем временем поменял другой человек. */
export function changeOfficeForm(office: ManagedOffice): OrganizationForm<OfficeField, OfficeChange> {
  const before = valuesOf(office);
  return {
    initial: Object.fromEntries(Object.entries(before).map(([field, value]) => [field, value === null ? '' : String(value)])),
    checks: {
      ...OFFICE_CHECKS,
      block: optionalText,
      floor: matching(/^\d{0,3}$/, 'Укажите целое число от 0'),
      lat: (text) => coordinateProblem('lat', text),
      lon: (text) => coordinateProblem('lon', text),
      auto_track_enabled: () => null,
    },
    together: (fields) => ({
      ...hoursInOrder(fields),
      ...(!fields.lat === !fields.lon ? {} : { lat: 'Укажите широту и долготу вместе или очистите обе' }),
    }),
    body: (fields) => {
      const next: Required<OfficeChange> = {
        ...officeOf(fields),
        block: fields.block || null,
        floor: numberOf(fields.floor),
        lat: coordinateOf(fields.lat),
        lon: coordinateOf(fields.lon),
        auto_track_enabled: fields.auto_track_enabled === 'true',
      };
      return Object.fromEntries(Object.entries(next).filter(([field, value]) => value !== before[field as OfficeField]));
    },
    codes: TAKEN,
    failed: 'Не удалось сохранить изменения. Данные остались в форме. Повторите попытку.',
  };
}
