import { useSyncExternalStore } from 'react';

interface PersistedStore {
  persist: { hasHydrated: () => boolean; onFinishHydration: (listener: () => void) => () => void };
}

/** Хранилище уже прочитано с устройства: до этого «никто не вошёл» ещё ничего не значит. */
export function useHydrated({ persist }: PersistedStore): boolean {
  return useSyncExternalStore(persist.onFinishHydration, persist.hasHydrated, () => false);
}
