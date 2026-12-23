import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';

const PEOPLE = [
  { value: 'employee', label: 'Выбрать сотрудника' },
  { value: 'new', label: 'Добавить нового' },
] as const;

export type Person = (typeof PEOPLE)[number]['value'];

interface PersonSwitchProps {
  value: Person;
  disabled: boolean;
  onChange: (person: Person) => void;
}

/** Кого назначить: выбранный способ залит оранжевым. */
export function PersonSwitch({ value, disabled, onChange }: PersonSwitchProps) {
  const ui = useOrganizationUi();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Кого назначить" style={[styles.track, { backgroundColor: ui.fg(0.09) }]}>
      {PEOPLE.map((person) => {
        const chosen = person.value === value;
        return (
          <Pressable
            key={person.value}
            onPress={() => onChange(person.value)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen, disabled }}
            style={[styles.option, chosen && { backgroundColor: ui.accent }]}
          >
            <Text style={[styles.label, { color: chosen ? ui.onAccent : ui.fg(0.7) }, chosen && styles.chosen]}>{person.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: 12, padding: 3 },
  option: { flex: 1, minHeight: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 10, paddingHorizontal: 6 },
  label: { fontSize: 14, lineHeight: 17, fontWeight: '500', textAlign: 'center' },
  chosen: { fontWeight: '600' },
});
