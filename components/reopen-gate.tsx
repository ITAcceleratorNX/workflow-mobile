import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { PageLoader } from '@/components/ui';
import { useProductUi } from '@/hooks/use-product-ui';
import { useReopenStore } from '@/stores/reopen-store';

/** Столько экраны закрыты: навигатор успевает забыть прежнюю историю, иначе новый продолжил бы её. */
const CLOSED_MS = 100;

/**
 * После смены рабочей организации приложение начинается заново: все экраны размонтируются вместе с данными прежней
 * организации, а вкладки затем открывают нужный раздел.
 */
export function ReopenGate({ children }: { children: ReactNode }) {
  const ui = useProductUi();
  const closed = useReopenStore((state) => state.closed);

  useEffect(() => {
    if (!closed) return;
    const timer = setTimeout(() => useReopenStore.getState().open(), CLOSED_MS);
    return () => clearTimeout(timer);
  }, [closed]);

  if (!closed) return children;
  return (
    <View accessibilityLabel="Открываем организацию" style={[styles.closed, { backgroundColor: ui.canvas }]}>
      <PageLoader />
    </View>
  );
}

const styles = StyleSheet.create({ closed: { flex: 1, alignItems: 'center', justifyContent: 'center' } });
