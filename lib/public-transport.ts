import { failureFromResponse, networkFailure } from '@/lib/api-errors';
import type { ApiTransport } from '@/lib/api-transport';
import { config } from '@/lib/config';

/** Запросы того, кто ещё не вошёл: без сессии, её продления и подмены данных в демо-режиме, которые делает `request`. */
export const publicTransport: ApiTransport = async (path, { body, params, headers, ...init } = {}) => {
  const query = params ? `?${new URLSearchParams(params)}` : '';
  try {
    const response = await fetch(`${config.apiBaseUrl}${path}${query}`, {
      ...init,
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    // У 204 и у ответа прокси вместо сервиса тела JSON нет.
    const data = await response.json().catch(() => undefined);
    return response.ok ? { ok: true, data } : failureFromResponse(response.status, data, response.headers.get('Retry-After'));
  } catch (error) {
    if (init.signal?.aborted) return { ok: false, error: 'Запрос отменён', aborted: true };
    return networkFailure(path, error);
  }
};
