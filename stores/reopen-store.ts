import { create } from 'zustand';

import { endLaunch } from '@/lib/launch';

interface ReopenState {
  /** Экраны закрыты: ReopenGate вот-вот смонтирует их заново. */
  closed: boolean;
  /** Экран, который вкладки откроют, когда смонтируются. */
  href: string | null;
  /** Закрыть все экраны и открыть приложение заново на `href`. */
  reopen: (href: string) => void;
  open: () => void;
  /** Экран, который пора открыть; второй раз не отдаётся. */
  takeHref: () => string | null;
}

/** Приложение начинает заново после смены рабочей организации — как страница в вебе после полной загрузки. */
export const useReopenStore = create<ReopenState>((set, get) => ({
  closed: false,
  href: null,
  reopen: (href) => {
    // Ссылка или push, с которых приложение запустили, уже открывались и относятся к прежней организации.
    endLaunch();
    set({ closed: true, href });
  },
  open: () => set({ closed: false }),
  takeHref: () => {
    const { href } = get();
    if (href !== null) set({ href: null });
    return href;
  },
}));
