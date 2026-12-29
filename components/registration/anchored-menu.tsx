import { useRef, useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthGlyph } from '@/components/auth/auth-glyph';
import { useAuthUi } from '@/hooks/use-auth-ui';

export interface MenuOption {
  id: string | number;
  name: string;
}

interface Anchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Меню у кнопки. Клавиатуру сначала прячет: вместе с ней кнопка возвращается на своё место. */
export function useMenuAnchor() {
  const trigger = useRef<View>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);

  const measure = () => trigger.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  const open = () => {
    if (!Keyboard.isVisible()) return measure();
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      hidden.remove();
      measure();
    });
    Keyboard.dismiss();
  };

  return { trigger, anchor, open, close: () => setAnchor(null) };
}

interface AnchoredMenuProps<Option extends MenuOption> {
  anchor: Anchor;
  /** `form` — над полем и во всю его ширину, `city` — под названием города. */
  look: 'form' | 'city';
  options: readonly Option[];
  chosenId?: Option['id'];
  onChoose: (option: Option) => void;
  onClose: () => void;
}

/** Отступ меню от поля и от края экрана. */
const GAP = 8;
/** Меньше двух с половиной строк показывать нет смысла: меню откроется с другой стороны поля. */
const MIN_HEIGHT = 130;

export function AnchoredMenu<Option extends MenuOption>({ anchor, look, options, chosenId, onChoose, onClose }: AnchoredMenuProps<Option>) {
  const ui = useAuthUi();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const form = look === 'form';
  const roomAbove = anchor.y - insets.top - 2 * GAP;
  const below = anchor.y + anchor.height + (form ? GAP : 0);
  const place =
    form && roomAbove >= MIN_HEIGHT
      ? { bottom: screen - anchor.y + GAP, maxHeight: roomAbove }
      : { top: below, maxHeight: screen - below - insets.bottom - GAP };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable
        style={[StyleSheet.absoluteFill, form && styles.scrim]}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Закрыть список"
      />
      <View
        accessibilityViewIsModal
        style={[
          styles.menu,
          form ? { width: anchor.width, borderRadius: 12, borderColor: ui.auth.selectLine } : { width: 218, borderRadius: 14, borderColor: ui.auth.menuLine },
          { left: anchor.x, backgroundColor: ui.auth.menu },
          place,
        ]}
      >
        <ScrollView contentContainerStyle={styles.list} bounces={false} keyboardShouldPersistTaps="handled">
          {options.map((option) => {
            const chosen = option.id === chosenId;
            return (
              <Pressable
                key={option.id}
                onPress={() => {
                  onClose();
                  onChoose(option);
                }}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: chosen }}
                style={({ pressed }) => [styles.row, (chosen || pressed) && { backgroundColor: ui.auth.menuChosen }]}
              >
                <Text style={[styles.label, !form && styles.cityLabel, { color: chosen ? ui.auth.onMenuChosen : ui.fg() }]}>{option.name}</Text>
                {chosen ? <AuthGlyph name="check" color={ui.auth.onMenuChosen} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(0, 0, 0, 0.15)' },
  menu: {
    position: 'absolute',
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  list: { padding: 5 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderRadius: 10, paddingLeft: 11, paddingRight: 13, paddingVertical: 8 },
  label: { flexShrink: 1, fontSize: 16, lineHeight: 21 },
  cityLabel: { fontWeight: '500' },
});
