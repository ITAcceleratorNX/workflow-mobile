import { StyleSheet, View } from 'react-native';

import { OrganizationField } from '@/components/organizations/organization-field';
import type { NewOffice } from '@/lib/offices/types';
import { timeOfDay } from '@/lib/offices/working-hours';

/** Свойства поля из `useOrganizationForm`. */
export interface FieldState {
  value: string;
  error?: string;
  onChangeText: (value: string) => void;
  editable: boolean;
}

/** Поля обеих форм БЦ. */
export function OfficeFields({ field }: { field: (name: keyof NewOffice) => FieldState }) {
  return (
    <>
      <OrganizationField label="Название офиса" maxLength={255} {...field('name')} />
      <OrganizationField label="Город" maxLength={255} autoCapitalize="words" {...field('city')} />
      <OrganizationField label="Адрес" maxLength={255} {...field('address')} />
      <View style={styles.row}>
        <TimeField label="Начало работы" {...field('working_hours_start')} />
        <TimeField label="Конец работы" {...field('working_hours_end')} />
      </View>
    </>
  );
}

/** Время в любой привычной записи; когда из поля уходят, «930» становится «09:30». */
function TimeField({ label, ...field }: FieldState & { label: string }) {
  const { value, error, onChangeText } = field;
  const tidy = () => {
    const time = timeOfDay(value);
    if (time !== null && time !== value && !error) onChangeText(time);
  };
  return (
    <View style={styles.column}>
      <OrganizationField label={label} keyboardType="number-pad" maxLength={8} selectTextOnFocus onBlur={tidy} {...field} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  column: { flex: 1 },
});
