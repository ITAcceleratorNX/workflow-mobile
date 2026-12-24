import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';

interface OrganizationSegmentsProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  /** `tabs` — что показать на экране, `choice` — ответ в форме. */
  kind: 'tabs' | 'choice';
  disabled?: boolean;
}

/** Одно из нескольких: выбранное залито оранжевым. */
export function OrganizationSegments<T extends string>({ options, value, onChange, accessibilityLabel, kind, disabled = false }: OrganizationSegmentsProps<T>) {
  const ui = useOrganizationUi();
  const tabs = kind === 'tabs';
  return (
    <View
      accessibilityRole={tabs ? 'tablist' : 'radiogroup'}
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, { backgroundColor: tabs ? ui.org.card : ui.fg(0.09) }]}
    >
      {options.map((option) => {
        const chosen = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            disabled={disabled}
            accessibilityRole={tabs ? 'tab' : 'radio'}
            accessibilityState={tabs ? { selected: chosen, disabled } : { checked: chosen, disabled }}
            style={[styles.option, chosen && { backgroundColor: ui.accent }]}
          >
            <Text style={[styles.label, { color: chosen ? ui.onAccent : ui.fg(0.7) }, chosen && styles.chosen]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: 12, padding: 3 },
  option: { flex: 1, minHeight: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 10, paddingHorizontal: 6 },
  label: { fontSize: 14, lineHeight: 19, fontWeight: '500', textAlign: 'center' },
  chosen: { fontWeight: '600' },
});
