import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';

interface OrganizationNoticeProps {
  /** `warning` — последствия и пароль на один показ, `limit` — нет мест, `failed` — отказ, `done` и `added` — действие выполнено. */
  tone: 'warning' | 'limit' | 'failed' | 'done' | 'added';
  children: ReactNode;
}

/** Сообщение на цветном фоне. Отказ и итог действия экранный диктор читает сразу. */
export function OrganizationNotice({ tone, children }: OrganizationNoticeProps) {
  const { org } = useOrganizationUi();
  const [color, backgroundColor] = {
    warning: [org.notice, org.noticeSoft],
    limit: [org.link, org.limitSoft],
    failed: [org.danger, org.dangerSoft],
    done: [org.success, org.successSoft],
    added: [org.added, org.addedSoft],
  }[tone];
  return (
    <View style={[styles.notice, { backgroundColor }]} accessibilityRole={tone === 'failed' ? 'alert' : undefined} accessibilityLiveRegion={tone === 'warning' || tone === 'limit' ? 'none' : 'polite'}>
      <Text style={[styles.text, { color }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { borderRadius: 10, padding: 14 },
  text: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
});
