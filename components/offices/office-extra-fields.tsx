import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { OrganizationField } from '@/components/organizations/organization-field';
import { OrganizationGlyph } from '@/components/organizations/organization-glyph';
import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { pointOnMap, splitCoordinatesPair, type OfficeCoordinatesInput } from '@/lib/offices/coordinates';
import type { OfficeField } from '@/lib/offices/form';

import type { FieldState } from './office-fields';

interface OfficeExtraFieldsProps {
  fields: Record<OfficeField, string>;
  field: (name: OfficeField) => FieldState;
  change: (name: OfficeField, value: string) => void;
}

/**
 * «Дополнительно»: блок, этаж, координаты и авто-трекер. В макете формы их нет, но без координат БЦ не предложат как
 * ближайший, а по авто-трекеру отмечают рабочее время, поэтому они остаются здесь, свёрнутыми.
 */
export function OfficeExtraFields({ fields, field, change }: OfficeExtraFieldsProps) {
  const ui = useOrganizationUi();
  const [opened, setOpened] = useState(false);
  const extra = { block: field('block'), floor: field('floor'), lat: field('lat'), lon: field('lon') };
  // Ошибку в свёрнутом поле не увидеть.
  const open = opened || Object.values(extra).some(({ error }) => error);
  const map = pointOnMap(fields);

  // Точку из карт вставляют одной строкой в любое из двух полей: вставка приходит одним изменением на много символов.
  const type = (name: keyof OfficeCoordinatesInput) => (text: string) => {
    const point = text.length - fields[name].length > 1 ? splitCoordinatesPair(text) : null;
    if (!point) return change(name, text);
    change('lat', point.lat);
    change('lon', point.lon);
  };

  return (
    <>
      <Pressable
        onPress={() => setOpened(!open)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
      >
        <Text style={[styles.label, { color: ui.fg() }]}>Дополнительно</Text>
        {open || map ? null : <Text style={[styles.text, { color: ui.fg(0.5) }]}>нет координат</Text>}
        <OrganizationGlyph name={open ? 'up' : 'down'} color={ui.fg(0.55)} />
      </Pressable>
      {open ? (
        <>
          <View style={styles.row}>
            <View style={styles.column}>
              <OrganizationField label="Блок" maxLength={255} {...extra.block} />
            </View>
            <View style={styles.column}>
              <OrganizationField label="Этаж" keyboardType="number-pad" {...extra.floor} />
            </View>
          </View>
          <View style={styles.row}>
            <View style={styles.column}>
              <OrganizationField label="Широта" keyboardType="numbers-and-punctuation" {...extra.lat} onChangeText={type('lat')} />
            </View>
            <View style={styles.column}>
              <OrganizationField label="Долгота" keyboardType="numbers-and-punctuation" {...extra.lon} onChangeText={type('lon')} />
            </View>
          </View>
          {map ? (
            <Text accessibilityRole="link" onPress={() => void Linking.openURL(map)} style={[styles.label, { color: ui.org.link }]}>
              Проверить точку на карте
            </Text>
          ) : (
            <Text style={[styles.text, { color: ui.fg(0.5) }]}>
              Скопируйте точку здания в Google Maps или 2ГИС и вставьте в любое из двух полей. Без координат офис не
              предлагается как ближайший.
            </Text>
          )}
          <View style={styles.tracker}>
            <Text style={[styles.label, styles.column, { color: ui.fg() }]}>Авто-трекер по рабочим часам</Text>
            <Switch
              value={fields.auto_track_enabled === 'true'}
              onValueChange={(enabled) => change('auto_track_enabled', String(enabled))}
              disabled={!extra.lat.editable}
              trackColor={{ false: ui.org.controlLine, true: ui.accent }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Авто-трекер по рабочим часам"
            />
          </View>
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  toggle: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
  text: { fontSize: 14, lineHeight: 19 },
  row: { flexDirection: 'row', gap: 12 },
  column: { flex: 1 },
  tracker: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.6 },
});
