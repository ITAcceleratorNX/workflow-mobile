import { StyleSheet, Text } from 'react-native';

import { AccessScreen } from '@/components/auth/access-screen';
import { Button } from '@/components/ui';
import { useProductUi } from '@/hooks/use-product-ui';
import type { AccessSuspension } from '@/lib/access-suspension';

interface AccessSuspendedProps {
  suspension: AccessSuspension;
  onClose: () => void;
}

/** Организация заблокирована: войти или продолжить работу нельзя. */
export function AccessSuspended({ suspension, onClose }: AccessSuspendedProps) {
  const ui = useProductUi();
  return (
    <AccessScreen title="Доступ приостановлен" organizationName={suspension.organizationName} role={suspension.role}>
      <Text style={[styles.message, { color: ui.fg(0.7) }]} accessibilityRole="alert">
        {suspension.message}
      </Text>
      <Button title="Вернуться ко входу" variant="accent" size="block" onPress={onClose} />
    </AccessScreen>
  );
}

const styles = StyleSheet.create({
  message: { fontSize: 16, lineHeight: 23 },
});
