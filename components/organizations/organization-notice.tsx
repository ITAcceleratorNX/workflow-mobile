import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useOrganizationUi } from '@/hooks/use-organization-ui';

interface OrganizationNoticeProps {
  /** `warning` — последствия и пароль на один показ, `failed` — отказ, `done` — действие выполнено. */
  tone: 'warning' | 'failed' | 'done';
  children: ReactNode;
}

/** Сообщение на цветном фоне. Отказ и итог действия экранный диктор читает сразу. */
export function OrganizationNotice({ tone, children }: OrganizationNoticeProps) {
  const { org } = useOrganizationUi();
  const [color, backgroundColor] = {
    warning: [org.notice, org.noticeSoft],
    failed: [org.danger, org.dangerSoft],
    done: [org.success, org.successSoft],
  }[tone];
  return (
    <View style={[styles.notice, { backgroundColor }]} accessibilityRole={tone === 'failed' ? 'alert' : undefined} accessibilityLiveRegion={tone === 'warning' ? 'none' : 'polite'}>
      <Text style={[styles.text, { color }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { borderRadius: 10, padding: 14 },
  text: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
});
