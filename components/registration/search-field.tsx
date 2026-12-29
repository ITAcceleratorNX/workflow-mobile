import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import { AuthGlyph } from '@/components/auth/auth-glyph';
import { useAuthUi } from '@/hooks/use-auth-ui';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  style?: StyleProp<ViewStyle>;
}

export function SearchField({ value, onChange, placeholder, style }: SearchFieldProps) {
  const ui = useAuthUi();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.box, { backgroundColor: ui.auth.field, borderColor: focused ? ui.accent : ui.auth.field }, style]}>
      <AuthGlyph name="search" color={ui.auth.muted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        placeholderTextColor={ui.auth.muted}
        selectionColor={ui.auth.link}
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.input, { color: ui.fg() }]}
      />
      {value ? (
        <Pressable onPress={() => onChange('')} accessibilityRole="button" accessibilityLabel="Очистить поиск" style={styles.clear}>
          <AuthGlyph name="clear" color={ui.auth.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: 46, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10, paddingLeft: 11 },
  input: { flex: 1, minWidth: 0, height: '100%', paddingHorizontal: 10, paddingVertical: 0, fontSize: 15 },
  clear: { width: 44, height: '100%', alignItems: 'center', justifyContent: 'center' },
});
