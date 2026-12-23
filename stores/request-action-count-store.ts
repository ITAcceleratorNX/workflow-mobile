import { create } from 'zustand';

import { request } from '@/lib/api';
import { REQUEST_ACTION_COUNT_PATH } from '@/lib/request-action-count';

interface RequestActionCountState {
  /** Число для бейджа «Заявки»; 0 — бейджа нет. */
  count: number;
  /** Чей это счёт (`visitKey`): при смене пользователя или организации старое число не показывается. */
  owner: string | null;
  refresh: (visit: string) => Promise<void>;
  reset: () => void;
}

let inFlight: { visit: string; promise: Promise<void> } | null = null;

export const useRequestActionCountStore = create<RequestActionCountState>((set, get) => ({
  count: 0,
  owner: null,
  refresh: (visit) => {
    if (inFlight?.visit === visit) return inFlight.promise;
    if (get().owner !== visit) set({ count: 0, owner: visit });
    const promise = request<{ count: number }>(REQUEST_ACTION_COUNT_PATH)
      .then((result) => {
        // Сбой сети не сбрасывает бейдж: при следующем обновлении число придёт снова.
        if (result.ok && get().owner === visit) set({ count: Number(result.data?.count) || 0 });
      })
      .finally(() => {
        if (inFlight?.promise === promise) inFlight = null;
      });
    inFlight = { visit, promise };
    return promise;
  },
  reset: () => set({ count: 0, owner: null }),
}));
