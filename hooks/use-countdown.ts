import { useEffect } from 'react';

import { useScopedState } from '@/hooks/use-scoped-state';

/** Сколько секунд осталось до момента `time` (мс). Считает по часам, поэтому не отстаёт, пока приложение свёрнуто. */
export function useCountdown(time: number): number {
  const [now, setNow] = useScopedState(time, Date.now);
  const left = Math.max(0, Math.ceil((time - now) / 1000));
  const running = left > 0;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running, setNow]);

  return left;
}
