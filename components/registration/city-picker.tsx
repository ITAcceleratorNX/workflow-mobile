import { Pressable, StyleSheet, Text } from 'react-native';

import { AuthGlyph } from '@/components/auth/auth-glyph';
import { useAuthUi } from '@/hooks/use-auth-ui';

import { AnchoredMenu, useMenuAnchor } from './anchored-menu';

interface CityPickerProps {
  city: string;
  cities: readonly string[];
  onChoose: (city: string) => void;
}

/** Выбранный город над списком БЦ: касание открывает остальные. */
export function CityPicker({ city, cities, onChoose }: CityPickerProps) {
  const ui = useAuthUi();
  const { trigger, anchor, open, close } = useMenuAnchor();
  return (
    <>
      <Pressable
        ref={trigger}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`Город: ${city}. Изменить`}
        accessibilityState={{ expanded: anchor !== null }}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <AuthGlyph name="city" color={ui.auth.link} />
        <Text style={[styles.name, { color: ui.fg() }]}>{city}</Text>
        <AuthGlyph name={anchor ? 'up' : 'down'} color={ui.auth.muted} />
      </Pressable>
      {anchor ? (
        <AnchoredMenu
          anchor={anchor}
          look="city"
          options={cities.map((name) => ({ id: name, name }))}
          chosenId={city}
          onChoose={({ name }) => onChoose(name)}
          onClose={close}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { alignSelf: 'flex-start', minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 8 },
  pressed: { opacity: 0.7 },
  name: { flexShrink: 1, fontSize: 16, lineHeight: 21, fontWeight: '500' },
});
