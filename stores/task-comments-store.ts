import { createTaskComments, type CommentSession } from '@/lib/task-comments/store';
import { userTaskCommentsApi } from '@/lib/user-task-comments-api';
import { currentVisit, useAuthStore } from '@/stores/auth-store';

/**
 * Кэш комментариев принадлежит вошедшей учётной записи и организации, с которой она работает. Демо-режим — не учётная запись:
 * его токен сервер не принимает, комментариев в нём нет.
 */
const authSession: CommentSession = {
  current() {
    const auth = useAuthStore.getState();
    return auth.isGuest ? null : currentVisit(auth);
  },
  subscribe: (listener) => useAuthStore.subscribe(listener),
};

/** Комментарии задач: ленты, неотправленные сообщения и правки. Выход, смена пользователя и организации очищают всё. */
export const taskComments = createTaskComments({ api: userTaskCommentsApi, session: authSession });
