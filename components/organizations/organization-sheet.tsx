import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSheetPanDismiss } from '@/components/requests/use-sheet-pan-dismiss';
import { KeyboardDoneAccessory } from '@/components/ui';
import { useKeyboardHeight } from '@/hooks/use-keyboard-height';
import { useOrganizationUi } from '@/hooks/use-organization-ui';

import { InSheet } from './organization-field';

const Lock = createContext<(locked: boolean) => void>(() => {});

/** Пока `locked`, шторку не закрывают ни жест, ни касание фона, ни «Назад»: идёт отправка или показан пароль на один показ. */
export function useSheetLock(locked: boolean): void {
  const lock = useContext(Lock);
  useEffect(() => {
    lock(locked);
    return () => lock(false);
  }, [lock, locked]);
}

interface OrganizationSheetProps {
  title: string;
  /** Заголовок по центру — у выбора, слева — у результата. */
  centered?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Шторка карточки организации: открыта, пока смонтирована. Следующий шаг меняет содержимое, а не открывает вторую шторку:
 * iOS не показывает новое окно, пока закрывается прежнее.
 */
export function OrganizationSheet({ title, centered = false, onClose, children }: OrganizationSheetProps) {
  const ui = useOrganizationUi();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight(true);
  const [locked, setLocked] = useState(false);
  const { panGesture, sheetAnimatedStyle } = useSheetPanDismiss({ visible: true, onClose, dismissAllowed: !locked });
  const dismiss = () => {
    if (!locked) onClose();
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={dismiss} statusBarTranslucent navigationBarTranslucent>
      <GestureHandlerRootView style={[styles.root, { paddingBottom: keyboardHeight }]}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: ui.scrim }]}
          onPress={dismiss}
          accessibilityRole="button"
          accessibilityLabel="Закрыть"
          accessibilityElementsHidden={locked}
          importantForAccessibility={locked ? 'no' : 'auto'}
        />
        <Animated.View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: ui.surface }, sheetAnimatedStyle]}>
          <GestureDetector gesture={panGesture}>
            <View style={styles.header}>
              <View style={[styles.grabber, { backgroundColor: ui.fg(0.35) }]} />
              <Text accessibilityRole="header" style={[styles.title, centered && styles.centered, { color: ui.fg() }]}>
                {title}
              </Text>
            </View>
          </GestureDetector>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.content, { paddingBottom: keyboardHeight ? 12 : Math.max(insets.bottom, 22) }]}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            bounces={false}
          >
            <Lock.Provider value={setLocked}>
              <InSheet.Provider value>{children}</InSheet.Provider>
            </Lock.Provider>
          </ScrollView>
          <KeyboardDoneAccessory />
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '92%' },
  header: { gap: 14, paddingTop: 9, paddingHorizontal: 16, paddingBottom: 14 },
  grabber: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3 },
  title: { fontSize: 21, lineHeight: 25, fontWeight: '700' },
  centered: { textAlign: 'center' },
  scroll: { flexGrow: 0 },
  content: { gap: 14, paddingHorizontal: 16 },
});
