import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useAuthUi } from '@/hooks/use-auth-ui';

import { AuthGlyph } from './auth-glyph';

interface AuthButtonProps {
  title: string;
  onPress: () => void;
  /** `accent` — главное действие, `link` — без заливки, `result` — ответ на месте кнопки. */
  tone?: 'accent' | 'link' | 'result';
  /** `login` — кнопка экрана входа: меньше скругление, крупнее подпись. */
  look?: 'step' | 'login';
  disabled?: boolean;
  /** Как выглядит недоступная: `dim` — ждёт, пока заполнят поля, `neutral` — действовать пока не с чем. */
  idle?: 'dim' | 'neutral';
  /** Действие выполняется: слева крутится значок, повторное нажатие не сработает. */
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function AuthButton({ title, onPress, tone = 'accent', look = 'step', disabled = false, idle = 'dim', busy = false, style }: AuthButtonProps) {
  const ui = useAuthUi();
  const locked = disabled || busy;
  const state = busy ? 'busy' : tone !== 'accent' ? tone : disabled ? idle : 'accent';
  const [background, color] = {
    busy: [ui.auth.neutral, ui.fg()],
    link: ['transparent', ui.auth.link],
    result: [ui.auth.result, ui.auth.onResult],
    accent: [ui.accent, ui.onAccent],
    dim: [ui.auth.dim, ui.auth.onDim],
    neutral: [ui.auth.neutral, ui.auth.onNeutral],
  }[state];
  return (
    <Pressable
      onPress={onPress}
      disabled={locked}
      accessibilityRole="button"
      accessibilityState={{ disabled: locked, busy }}
      style={({ pressed }) => [
        styles.button,
        tone === 'link' && styles.link,
        (busy || look === 'login') && styles.square,
        { backgroundColor: background },
        pressed && styles.pressed,
        style,
      ]}
    >
      {busy ? <Spinner color={color} /> : null}
      <Text style={[styles.label, look === 'login' && styles.loginLabel, { color }]}>{title}</Text>
    </Pressable>
  );
}

function Spinner({ color }: { color: string }) {
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.linear }), -1));
    return () => cancelAnimation(turn);
  }, [turn]);
  const spinning = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 360}deg` }] }));
  return (
    <Animated.View style={spinning}>
      <AuthGlyph name="busy" color={color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 8 },
  link: { minHeight: 44 },
  square: { borderRadius: 8 },
  pressed: { opacity: 0.8 },
  label: { flexShrink: 1, fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  loginLabel: { fontSize: 16, lineHeight: 21 },
});
