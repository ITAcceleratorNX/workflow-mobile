import { NEWS_ITEMS } from '@/constants/news';
import type { NewsDisplayItem } from '@/lib/news-api';
import { emptyReactionCounts } from '@/lib/news-reactions';

type NewsResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Новости демо-режима: их видит только гость. */
export function demoNewsItems(): NewsDisplayItem[] {
  return NEWS_ITEMS.map((item) => ({
    ...item,
    view_count: 0,
    reaction_counts: emptyReactionCounts(),
    my_reaction: null,
  }));
}

/** Одна новость демо-режима — по id из демо-ленты. */
export function demoNewsItem(id: number): NewsDisplayItem {
  const item = demoNewsItems().find((news) => news.id === String(id));
  if (!item) throw new Error('Новость не найдена');
  return item;
}

/**
 * Гость видит демо-новости, и без запроса: без входа сервер новостей не отдаёт. Вошедший получает ответ сервера
 * как есть — новости, пустой список или ошибку, но никогда не выдуманные новости.
 */
export async function loadNews<T>(
  isGuest: boolean,
  { demo, load }: { demo: () => T; load: () => Promise<NewsResult<T>> }
): Promise<T> {
  if (isGuest) return demo();
  const result = await load();
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
