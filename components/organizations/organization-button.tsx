import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';

interface OrganizationButtonProps {
  title: string;
  onPress: () => void;
  /** `accent` — главное действие, `text` — без заливки, `neutral` — на баннере. */
  tone?: 'accent' | 'text' | 'neutral';
  /** `sheet` — в шторке: крупнее подпись и меньше скругление. */
  look?: 'screen' | 'sheet';
  /** Значок слева; функция получает цвет подписи. */
  icon?: ReactNode | ((color: string) => ReactNode);
  disabled?: boolean;
  /** Действие выполняется: вместо значка — ожидание, повторное нажатие не сработает. */
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function OrganizationButton({ title, onPress, tone = 'accent', look = 'screen', icon, disabled = false, busy = false, style }: OrganizationButtonProps) {
  const ui = useOrganizationUi();
  const locked = disabled || busy;
  // Недоступное главное действие — серое: полупрозрачный оранжевый выглядел бы нажимаемым.
  const muted = tone === 'accent' && disabled && !busy;
  const color = muted ? ui.fg(0.63) : { accent: ui.onAccent, text: ui.org.link, neutral: ui.fg() }[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={locked}
      accessibilityRole="button"
      accessibilityState={{ disabled: locked, busy }}
      style={({ pressed }) => [
        styles.button,
        tone === 'text' ? styles.text : styles[look],
        tone === 'accent' && { backgroundColor: muted ? ui.org.line : ui.accent },
        tone === 'neutral' && { backgroundColor: ui.fg(0.1), borderWidth: 1, borderColor: ui.fg(0.3) },
        style,
        muted ? null : locked ? styles.locked : pressed && styles.pressed,
      ]}
    >
      {busy ? <ActivityIndicator size="small" color={color} /> : typeof icon === 'function' ? icon(color) : icon}
      <Text style={[styles.label, look === 'sheet' && styles.sheetLabel, { color }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  screen: { minHeight: 50, borderRadius: 14 },
  sheet: { minHeight: 48, borderRadius: 12 },
  text: { minHeight: 40, borderRadius: 10 },
  label: { flexShrink: 1, fontSize: 14, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
  sheetLabel: { fontSize: 15, lineHeight: 18 },
  pressed: { opacity: 0.8 },
  locked: { opacity: 0.6 },
});
