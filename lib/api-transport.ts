import { request } from '@/lib/api';
import type { RequestFailure } from '@/lib/api-errors';

export type ApiResponse<T> = { ok: true; data: T } | RequestFailure;
export type ApiRequestInit = Omit<RequestInit, 'body'> & { body?: unknown; params?: Record<string, string> };
export type ApiTransport = <T>(path: string, init?: ApiRequestInit) => Promise<ApiResponse<T>>;

/** Транспорт поверх общего `request`: тот же вход и разбор ошибок, а тело — объектом. Модули API получают его параметром. */
export const apiTransport: ApiTransport = (path, { body, ...init } = {}) =>
  request(path, { ...init, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
