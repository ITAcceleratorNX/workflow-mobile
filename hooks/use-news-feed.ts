import { useCallback } from 'react';

import { useAsyncResource } from '@/hooks/use-async-resource';
import type { getNewsAll, getNewsMain, NewsDisplayItem } from '@/lib/news-api';
import { demoNewsItems, loadNews } from '@/lib/news-feed';
import { useAuthStore } from '@/stores/auth-store';

/** Лента новостей: `load` — getNewsMain для главной или getNewsAll для «Все новости». У каждого пользователя своя. */
export function useNewsFeed(load: typeof getNewsMain | typeof getNewsAll) {
  const isGuest = useAuthStore((s) => s.isGuest);
  const userId = useAuthStore((s) => s.user?.id);
  const loadFeed = useCallback(() => loadNews(isGuest, { demo: demoNewsItems, load }), [isGuest, load]);
  return useAsyncResource<NewsDisplayItem[]>(loadFeed, [], true, userId);
}
