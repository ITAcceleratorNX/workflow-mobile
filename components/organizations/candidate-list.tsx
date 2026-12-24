import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { keyboardDismissInputProps } from '@/components/ui';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useLoaded } from '@/hooks/use-loaded';
import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { organizationsApi } from '@/lib/organizations-api';
import type { AdministratorCandidate, CandidatesPage } from '@/lib/organizations/types';

import { OrganizationGlyph } from './organization-glyph';

interface CandidateListProps {
  organizationId: number;
  chosenId: number | null;
  error?: string;
  disabled: boolean;
  /** null — выбор снят: новый поиск мог убрать выбранного с экрана, а назначить того, кого не видно, нельзя. */
  onChoose: (candidate: AdministratorCandidate | null) => void;
}

/** Сотрудники организации с поиском по ФИО и телефону. */
export function CandidateList({ organizationId, chosenId, error, disabled, onChoose }: CandidateListProps) {
  const ui = useOrganizationUi();
  const [text, setText] = useState('');
  const query = text.trim();
  const settledQuery = useDebouncedValue(query);
  const { data, failure, loading, reload } = useLoaded(
    useCallback((signal: AbortSignal) => organizationsApi.candidates(organizationId, settledQuery, signal), [organizationId, settledQuery]),
    { keep: true },
  );
  const searching = loading || query !== settledQuery;
  const note = listNote({ page: data, failed: failure !== null, searching, query });

  return (
    <View style={styles.root}>
      <View style={[styles.search, { backgroundColor: ui.org.field }]}>
        <OrganizationGlyph name="search" color={ui.fg(0.65)} />
        <TextInput
          value={text}
          onChangeText={(next) => {
            setText(next);
            onChoose(null);
          }}
          editable={!disabled}
          placeholder="Поиск по ФИО или телефону"
          placeholderTextColor={ui.fg(0.65)}
          accessibilityLabel="Поиск по ФИО или телефону"
          autoCorrect={false}
          clearButtonMode="while-editing"
          maxLength={100}
          {...keyboardDismissInputProps({ returnKeyType: 'search' })}
          style={[styles.input, { color: ui.fg() }]}
        />
      </View>
      <View style={[styles.box, { backgroundColor: ui.fg(0.05) }]}>
        {data?.items.length ? (
          <ScrollView style={styles.scroll} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
            {data.items.map((candidate) => (
              <CandidateRow
                key={candidate.id}
                candidate={candidate}
                chosen={candidate.id === chosenId}
                disabled={disabled}
                onPress={() => onChoose(candidate)}
              />
            ))}
          </ScrollView>
        ) : null}
        {note ? (
          <Text accessibilityLiveRegion="polite" style={[styles.note, { color: ui.fg(0.7) }]}>
            {note}
            {failure && !searching ? (
              <Text accessibilityRole="button" onPress={reload} style={[styles.retry, { color: ui.org.link }]}>
                {' '}
                Повторить
              </Text>
            ) : null}
          </Text>
        ) : null}
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: ui.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

interface CandidateRowProps {
  candidate: AdministratorCandidate;
  chosen: boolean;
  disabled: boolean;
  onPress: () => void;
}

function CandidateRow({ candidate: { full_name, phone }, chosen, disabled, onPress }: CandidateRowProps) {
  const ui = useOrganizationUi();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen, disabled }}
      style={({ pressed }) => [styles.row, chosen ? { backgroundColor: ui.org.noticeSoft } : pressed && { backgroundColor: ui.fg(0.06) }]}
    >
      <View style={styles.contacts}>
        <Text style={[styles.name, { color: ui.fg() }]}>{full_name}</Text>
        <Text style={[styles.phone, { color: ui.fg(0.65) }]}>{phone}</Text>
      </View>
      {chosen ? <OrganizationGlyph name="chosen" color={ui.org.link} /> : null}
    </Pressable>
  );
}

interface ListNoteInput {
  page: CandidatesPage | null;
  failed: boolean;
  searching: boolean;
  query: string;
}

/** Строка под списком: идёт поиск, никого нет, показаны не все. */
function listNote({ page, failed, searching, query }: ListNoteInput): string | null {
  if (searching) return page?.items.length ? null : 'Ищем сотрудников…';
  if (failed) return 'Не удалось загрузить сотрудников.';
  if (!page) return null;
  if (!page.items.length) {
    return query ? 'Никого не нашли. Проверьте ФИО или телефон.' : 'В организации пока нет других сотрудников. Добавьте нового.';
  }
  return page.total > page.items.length ? `Показаны ${page.items.length} из ${page.total}. Уточните ФИО или телефон.` : null;
}

const styles = StyleSheet.create({
  root: { gap: 14 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 44, borderRadius: 12, paddingHorizontal: 12 },
  input: { flex: 1, minWidth: 0, height: '100%', padding: 0, fontSize: 15 },
  box: { borderRadius: 12 },
  // Четыре с половиной строки: видно, что список прокручивается.
  scroll: { maxHeight: 268 },
  list: { gap: 1, padding: 4 },
  row: { minHeight: 57, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 10 },
  contacts: { flex: 1, gap: 3 },
  name: { fontSize: 15, lineHeight: 18, fontWeight: '500' },
  phone: { fontSize: 13, lineHeight: 16 },
  note: { fontSize: 13, lineHeight: 18, paddingHorizontal: 14, paddingVertical: 12 },
  retry: { fontWeight: '600' },
  error: { fontSize: 13, lineHeight: 17, marginTop: -7 },
});
