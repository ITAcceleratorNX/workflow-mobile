import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useProductUi } from '@/hooks/use-product-ui';

type Props = {
  title: string;
  description?: string;
  /** «Повторить» под ошибкой загрузки. */
  onRetry?: () => void;
};

/** Карточка на месте ленты новостей на главной: новостей нет или они не загрузились. Вид — как у «Мои задачи». */
export function HomeNewsNotice({ title, description, onRetry }: Props) {
  const ui = useProductUi();
  return (
    <View style={[styles.card, { backgroundColor: ui.surface, borderColor: ui.fg(0.06) }]}>
      <Text style={[styles.title, { color: ui.fg(0.78) }]}>{title}</Text>
      {description ? <Text style={[styles.description, { color: ui.fg(0.5) }]}>{description}</Text> : null}
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Повторить загрузку новостей"
          onPress={onRetry}
          style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
        >
          <Text style={[styles.retryText, { color: ui.accent }]}>Повторить</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Высота — как у заглушки загрузки: блок не прыгает, когда приходит пустой ответ.
  card: { minHeight: 104, marginHorizontal: 16, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 16, justifyContent: 'center' },
  title: { fontSize: 17, lineHeight: 23 },
  description: { marginTop: 2, fontSize: 15, lineHeight: 21 },
  retry: { minHeight: 44, marginTop: 4, alignSelf: 'flex-start', justifyContent: 'center' },
  retryText: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  pressed: { opacity: 0.78 },
});
