/**
 * API новостей по спецификации бэкенда.
 *
 * Публичные (без авторизации):
 * - GET /news/main — для главного экрана (status=active)
 * - GET /news/all — для «Все новости» (status in active, hidden)
 * - GET /news/:id — одна новость
 *
 * Админские (Bearer token):
 * - POST /news — создание (multipart: title, content, notification_type, publish_mode, published_at?, image)
 * - GET /news/admin/list?status= — админская история
 * - PATCH /news/admin/:id/hide
 * - PATCH /news/admin/:id/archive
 * - PATCH /news/admin/:id/unhide
 */

import { networkFailure } from '@/lib/api-errors';
import { config } from '@/lib/config';
import type { NewsReactionKind } from '@/lib/news-reactions';
import { normalizeReactionCounts } from '@/lib/news-reactions';
import { fetchWithSession, getAccessToken } from '@/lib/session';
import { formDataFile } from '@/lib/form-data-file';

const { apiBaseUrl } = config;

/** Модель новости с бэкенда */
export interface ApiNewsItem {
  id: number;
  title: string;
  content: string;
  status: 'active' | 'hidden' | 'archived' | 'scheduled';
  image_url?: string | null;
  image?: string | null;
  published_at: string;
  created_at?: string;
  created_by?: number;
  view_count?: number;
  reaction_counts?: Partial<Record<NewsReactionKind, number>> | null;
  my_reaction?: NewsReactionKind | null;
}

type NewsListResponse = { news: ApiNewsItem[] };
type NewsItemResponse = ApiNewsItem;

/** Нормализованная новость для UI (совместимость с tag, desc, image) */
export interface NewsDisplayItem {
  id: string;
  tag: string;
  title: string;
  desc: string;
  image: string;
  date?: string;
  /** ISO 8601 с сервера (для сортировки и отображения времени публикации) */
  publishedAtIso?: string;
  status?: 'active' | 'hidden' | 'archived' | 'scheduled';
  /** Статистика (из API) */
  view_count?: number;
  reaction_counts?: import('@/lib/news-reactions').NewsReactionCounts;
  my_reaction?: NewsReactionKind | null;
}

function toDisplayItem(item: ApiNewsItem): NewsDisplayItem {
  const imageUrl = item.image_url ?? item.image ?? '';
  const publishedRaw = item.published_at ?? '';
  const date = publishedRaw ? publishedRaw.slice(0, 10) : item.created_at?.slice(0, 10) ?? '';
  return {
    id: String(item.id),
    tag: 'Новость',
    title: item.title,
    desc: item.content ?? '',
    image: imageUrl,
    date,
    publishedAtIso: publishedRaw || undefined,
    status: item.status,
    view_count: item.view_count ?? 0,
    reaction_counts: normalizeReactionCounts(item.reaction_counts),
    my_reaction: item.my_reaction ?? null,
  };
}

/** Токен вошедшего. Гость читает новости без токена: на `guest-demo` сервис ответил бы 401. */
async function memberToken(): Promise<string | null> {
  const token = await getAccessToken();
  return token === 'guest-demo' ? null : token;
}

async function newsRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ data: T; ok: true } | { error: string; ok: false }> {
  try {
    const headers = { 'Content-Type': 'application/json' };
    const res = await fetchWithSession(`${apiBaseUrl}${path}`, { ...options, headers }, await memberToken());
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = (data as { error?: string })?.error ?? (data as { message?: string })?.message ?? 'Ошибка';
      return { ok: false, error: err };
    }
    return { ok: true, data: data as T };
  } catch (e) {
    return networkFailure(path, e);
  }
}

// ==================== Публичные ====================

/** Список для главного экрана (status=active) */
export async function getNewsMain(): Promise<
  { ok: true; data: NewsDisplayItem[] } | { ok: false; error: string }
> {
  const result = await newsRequest<NewsListResponse>('/news/main');
  if (!result.ok) return result;
  const items = (result.data.news ?? []).map(toDisplayItem);
  return { ok: true, data: items };
}

/** Список для «Все новости» (status in active, hidden) */
export async function getNewsAll(): Promise<
  { ok: true; data: NewsDisplayItem[] } | { ok: false; error: string }
> {
  const result = await newsRequest<NewsListResponse>('/news/all');
  if (!result.ok) return result;
  const items = (result.data.news ?? []).map(toDisplayItem);
  return { ok: true, data: items };
}

/** Одна новость по id */
export async function getNewsById(
  id: number
): Promise<{ ok: true; data: NewsDisplayItem } | { ok: false; error: string }> {
  const result = await newsRequest<NewsItemResponse>(`/news/${id}`);
  if (!result.ok) return result;
  return { ok: true, data: toDisplayItem(result.data) };
}

/** Засчитать просмотр (авторизованный клиент; уникально на пользователя) */
export async function recordNewsView(
  id: number
): Promise<{ ok: true } | { ok: false; error: string }> {
  const token = await memberToken();
  if (!token) return { ok: false, error: 'Нет авторизации' };
  try {
    const res = await fetchWithSession(`${apiBaseUrl}/news/${id}/view`, { method: 'POST' }, token);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const err = (data as { error?: string })?.error ?? (data as { message?: string })?.message ?? 'Ошибка';
      return { ok: false, error: err };
    }
    return { ok: true };
  } catch (e) {
    return networkFailure(`/news/${id}/view`, e);
  }
}

/** Поставить или сменить реакцию (одна на пользователя) */
export async function setNewsReaction(
  id: number,
  reaction: NewsReactionKind
): Promise<{ ok: true; data: ApiNewsItem } | { ok: false; error: string }> {
  const result = await newsRequest<ApiNewsItem>(`/news/${id}/reaction`, {
    method: 'PUT',
    body: JSON.stringify({ reaction }),
  });
  return result;
}

export type { NewsReactionKind };

// ==================== Админские ====================

export type NotificationType = 'none' | 'push_sound' | 'push_silent';

export type NewsPublishMode = 'now' | 'schedule';

/** Извлечь текст ошибки из ответа бэкенда */
function extractError(data: unknown): string {
  if (!data || typeof data !== 'object') return 'Ошибка создания';
  const d = data as Record<string, unknown>;
  if (typeof d.error === 'string') return d.error;
  if (typeof d.message === 'string') return d.message;
  if (Array.isArray(d.details)) {
    const first = d.details[0] as { message?: string } | undefined;
    if (first && typeof first.message === 'string') return first.message;
  }
  if (Array.isArray(d.errors)) {
    const first = d.errors[0] as string | { msg?: string };
    if (typeof first === 'string') return first;
    if (first && typeof (first as { msg?: string }).msg === 'string') return (first as { msg: string }).msg;
  }
  return 'Ошибка создания';
}

/** Создание новости (multipart/form-data) */
export async function createNews(params: {
  title: string;
  content: string;
  notification_type?: NotificationType;
  publish_mode?: NewsPublishMode;
  published_at?: string;
  image?: { uri: string; name?: string; type?: string } | null;
}): Promise<{ ok: true; data: ApiNewsItem } | { ok: false; error: string }> {
  const formData = new FormData();
  formData.append('title', params.title.trim());
  formData.append('content', params.content.trim());
  formData.append('notification_type', params.notification_type ?? 'none');
  const mode = params.publish_mode ?? 'now';
  formData.append('publish_mode', mode);
  if (mode === 'schedule' && params.published_at) {
    formData.append('published_at', params.published_at);
  }

  if (params.image?.uri) {
    const img = params.image;
    const fileName = img.name ?? `image_${Date.now()}.jpg`;
    const mimeType = img.type ?? 'image/jpeg';
    formData.append('image', formDataFile({ uri: img.uri, name: fileName, type: mimeType }));
  }

  try {
    // Content-Type не ставим: fetch сам добавит multipart/form-data с boundary.
    const res = await fetchWithSession(`${apiBaseUrl}/news`, { method: 'POST', body: formData }, await memberToken());
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = extractError(data);
      console.warn('[news-api] createNews error:', res.status, data);
      return { ok: false, error: err };
    }
    return { ok: true, data: data as ApiNewsItem };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Сетевая ошибка';
    console.warn('[news-api] createNews exception:', e);
    return { ok: false, error: msg };
  }
}

/** Админская история: status = active | hidden | archived или без параметра (все) */
export async function getNewsAdminList(status?: 'active' | 'hidden' | 'archived' | 'scheduled'): Promise<
  { ok: true; data: NewsDisplayItem[] } | { ok: false; error: string }
> {
  const path = status ? `/news/admin/list?status=${status}` : '/news/admin/list';
  const result = await newsRequest<NewsListResponse>(path);
  if (!result.ok) return result;
  const items = (result.data.news ?? []).map(toDisplayItem);
  return { ok: true, data: items };
}

/** Скрыть новость (status = hidden) */
export async function hideNews(id: number): Promise<
  { ok: true; data: ApiNewsItem } | { ok: false; error: string }
> {
  return newsRequest<ApiNewsItem>(`/news/admin/${id}/hide`, { method: 'PATCH' });
}

/** Архивировать (status = archived) */
export async function archiveNews(id: number): Promise<
  { ok: true; data: ApiNewsItem } | { ok: false; error: string }
> {
  return newsRequest<ApiNewsItem>(`/news/admin/${id}/archive`, { method: 'PATCH' });
}

/** Вернуть в активные */
export async function unhideNews(id: number): Promise<
  { ok: true; data: ApiNewsItem } | { ok: false; error: string }
> {
  return newsRequest<ApiNewsItem>(`/news/admin/${id}/unhide`, { method: 'PATCH' });
}

/** Редактирование новости (multipart/form-data) */
export async function updateNews(
  id: number,
  params: {
    title: string;
    content: string;
    notification_type?: NotificationType;
    publish_mode?: NewsPublishMode;
    published_at?: string;
    image?: { uri: string; name?: string; type?: string } | null;
  }
): Promise<{ ok: true; data: ApiNewsItem } | { ok: false; error: string }> {
  const formData = new FormData();
  formData.append('title', params.title.trim());
  formData.append('content', params.content.trim());
  formData.append('notification_type', params.notification_type ?? 'none');
  if (params.publish_mode) {
    formData.append('publish_mode', params.publish_mode);
    if (params.publish_mode === 'schedule' && params.published_at) {
      formData.append('published_at', params.published_at);
    }
  }

  if (params.image?.uri) {
    const img = params.image;
    const fileName = img.name ?? `image_${Date.now()}.jpg`;
    const mimeType = img.type ?? 'image/jpeg';
    formData.append('image', formDataFile({ uri: img.uri, name: fileName, type: mimeType }));
  }

  try {
    const res = await fetchWithSession(`${apiBaseUrl}/news/admin/${id}`, { method: 'PATCH', body: formData }, await memberToken());
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = extractError(data);
      console.warn('[news-api] updateNews error:', res.status, data);
      return { ok: false, error: err };
    }
    return { ok: true, data: data as ApiNewsItem };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Сетевая ошибка';
    return { ok: false, error: msg };
  }
}

/** Удаление новости */
export async function deleteNews(id: number): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const result = await newsRequest<unknown>(`/news/admin/${id}`, { method: 'DELETE' });
  if (!result.ok) return result;
  return { ok: true };
}
