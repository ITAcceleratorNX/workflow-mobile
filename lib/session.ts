import { router } from 'expo-router';

import { suspensionOf } from '@/lib/access-suspension';
import { config } from '@/lib/config';
import { endLaunch } from '@/lib/launch';
import { createSession } from '@/lib/session-core';
import { workspaceHeaders } from '@/lib/workspace';
import { useAuthStore } from '@/stores/auth-store';

/** Сессия входа приложения: токены лежат в auth-store, он же — единственное место, куда пишется refresh-токен. */
const session = createSession({
  apiBaseUrl: config.apiBaseUrl,
  fetch: (url, init) => fetch(url, init),
  requestHeaders: () => workspaceHeaders(useAuthStore.getState().workspace),
  store: {
    read: () => {
      const { token, refreshToken, isGuest } = useAuthStore.getState();
      // Демо-вход не настоящий: продлевать нечего.
      return isGuest ? { token: null, refreshToken: null } : { token, refreshToken };
    },
    save: ({ token, refreshToken }) => useAuthStore.getState().setTokens(token, refreshToken),
    requirePasswordChange: () => useAuthStore.getState().updateUser({ must_change_password: true }),
    end: (answer) => {
      endLaunch();
      const { clearAuth, suspend } = useAuthStore.getState();
      const suspension = suspensionOf(answer);
      if (suspension) suspend(suspension);
      else clearAuth();
      try {
        router.replace('/login');
      } catch {
        // Фоновая задача без открытого экрана: вход попросят при следующем запуске.
      }
    },
  },
});

/**
 * Состояние входа из хранилища. Фоновые задачи запускаются раньше, чем стор его прочтёт:
 * без ожидания они бы решили, что пользователь не вошёл.
 */
export function authHydrated(): Promise<void> {
  if (useAuthStore.persist.hasHydrated()) return Promise.resolve();
  return new Promise((resolve) => {
    const unsubscribe = useAuthStore.persist.onFinishHydration(() => {
      unsubscribe();
      resolve();
    });
  });
}

/** Токен для запроса к API: продлённый, если старый истекает. В демо-режиме — 'guest-demo'. */
export async function getAccessToken(): Promise<string | null> {
  await authHydrated();
  if (useAuthStore.getState().isGuest) return useAuthStore.getState().token;
  return session.accessToken();
}

/** Что показать, когда запрос вернулся с 401 и сессии больше нет: блокировку организации называем прямо. */
export function sessionEndedMessage(): string {
  return useAuthStore.getState().suspension?.message ?? 'Сессия истекла. Войдите снова.';
}

/** Ручной выход: завершает сессию на сервере и выходит на устройстве. */
export async function signOut(): Promise<void> {
  const { refreshToken } = useAuthStore.getState();
  endLaunch();
  useAuthStore.getState().clearAuth();
  await session.signOutOnServer(refreshToken);
}

/**
 * Запрос к API с access-токеном `token` (null — без входа) и выбранной организацией. Через него идут все запросы после
 * входа: так ни один не уйдёт в чужую организацию и любой 401 продлевает сессию (`send` в session-core).
 */
export function fetchWithSession(url: string, init: RequestInit, token: string | null): Promise<Response> {
  return session.send(url, init, token);
}

/**
 * Те же вход и организация — для файла, который скачивает сама система, мимо `fetchWithSession`. null — никто не вошёл.
 */
export async function downloadHeaders(): Promise<Record<string, string> | null> {
  const token = await getAccessToken();
  return token ? { ...workspaceHeaders(useAuthStore.getState().workspace), Authorization: `Bearer ${token}` } : null;
}
