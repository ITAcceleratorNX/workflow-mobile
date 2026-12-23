import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { keyboardDismissInputProps } from '@/components/ui';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { OptionList } from '@/components/ui/option-list';
import { useOrganizationUi } from '@/hooks/use-organization-ui';
import type { RegistryFilter } from '@/lib/organizations/registry';

import { OrganizationGlyph } from './organization-glyph';

const STATUSES = [
  { value: 'all', label: 'Все статусы' },
  { value: 'active', label: 'Активные' },
  { value: 'blocked', label: 'Заблокированные' },
] as const;

interface RegistryFiltersProps {
  filter: RegistryFilter;
  onFilter: (filter: RegistryFilter) => void;
}

/** Поиск по названию и статус над списком. */
export function RegistryFilters({ filter, onFilter }: RegistryFiltersProps) {
  const ui = useOrganizationUi();
  const [choosing, setChoosing] = useState(false);
  const chosen = STATUSES.find(({ value }) => value === filter.status);
  return (
    <View style={styles.row}>
      <TextInput
        value={filter.query}
        onChangeText={(query) => onFilter({ ...filter, query })}
        placeholder="Поиск по названию"
        placeholderTextColor={ui.fg(0.5)}
        accessibilityLabel="Поиск по названию"
        autoCorrect={false}
        clearButtonMode="while-editing"
        maxLength={255}
        {...keyboardDismissInputProps({ returnKeyType: 'search' })}
        style={[styles.search, { backgroundColor: ui.surface, borderColor: ui.fg(0.08), color: ui.fg() }]}
      />
      <Pressable
        onPress={() => setChoosing(true)}
        accessibilityRole="button"
        accessibilityLabel={`Статус: ${chosen?.label ?? 'Все статусы'}`}
        style={({ pressed }) => [styles.status, { backgroundColor: ui.raised, borderColor: ui.fg(0.08) }, pressed && styles.pressed]}
      >
        <Text numberOfLines={1} style={[styles.statusLabel, { color: chosen ? ui.org.link : ui.fg() }]}>
          {chosen?.label ?? 'Статус'}
        </Text>
        <OrganizationGlyph name="down" color={ui.fg()} />
      </Pressable>
      <BottomSheet visible={choosing} onClose={() => setChoosing(false)} title="Статус организации">
        <OptionList
          accessibilityLabel="Статус организации"
          options={STATUSES}
          value={filter.status ?? 'all'}
          onChange={(status) => {
            onFilter({ ...filter, status: status === 'all' ? null : status });
            setChoosing(false);
          }}
        />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  search: { flex: 1, minWidth: 0, height: 43, borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 0, fontSize: 14 },
  status: { height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderRadius: 10, paddingHorizontal: 16 },
  statusLabel: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
  pressed: { opacity: 0.7 },
});
