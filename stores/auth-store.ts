import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { AccessSuspension } from '@/lib/access-suspension';
import type { User } from '@/lib/auth';
import { persistStorage } from '@/lib/storage';
import { actingAs, visitKey, type Workspace } from '@/lib/workspace';

export interface AuthState {
  token: string | null;
  /** Продлевает вход без пароля (lib/session.ts); null — вход до появления сессий. */
  refreshToken: string | null;
  /** Кто вошёл: свой профиль, какую бы организацию Руководитель ни выбрал. */
  account: User | null;
  /** В каком качестве он сейчас работает: в панели — Администратор её организации. По `role` и `user` открываются разделы. */
  role: string | null;
  user: User | null;
  /** С какой организацией работает Руководитель; null — со своей. Новый вход и выход сбрасывают выбор. */
  workspace: Workspace | null;
  /** Вход закрыт блокировкой организации: экран входа показывает «Доступ приостановлен», пока его не закроют. */
  suspension: AccessSuspension | null;
  setAuth: (token: string, role: string, user: User, refreshToken: string | null) => void;
  setTokens: (token: string, refreshToken: string | null) => void;
  setGuestAuth: () => void;
  clearAuth: () => void;
  suspend: (suspension: AccessSuspension) => void;
  dismissSuspension: () => void;
  /** Меняет свой профиль — `account`. */
  updateUser: (
    updater: Partial<User> | ((prev: User | null) => User | null)
  ) => void;
  /** Только запоминает выбор. Сменить организацию вместе с экранами — `workspaceSwitch` (lib/workspace-switch). */
  setWorkspace: (workspace: Workspace | null) => void;
  isGuest: boolean;
}

/** То, что остаётся на устройстве. `user` и `role` — вошедшего: в каком качестве он работает, решает `workspace`. */
type SavedAuth = Pick<AuthState, 'token' | 'refreshToken' | 'role' | 'user' | 'isGuest' | 'workspace' | 'suspension'>;

/** Никто не вошёл. Причину блокировки не трогает: выход, который завершился после неё, не должен её стереть. */
const SIGNED_OUT = { token: null, refreshToken: null, account: null, role: null, user: null, isGuest: false, workspace: null };

/** Вошедший и роль, в которой он работает с этой организацией. */
function signedIn(account: User | null, workspace: Workspace | null) {
  const user = account && actingAs(account, workspace);
  return { account, user, role: user?.role ?? null, workspace };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      ...SIGNED_OUT,
      suspension: null,
      setAuth: (token, role, user, refreshToken) =>
        set({ ...SIGNED_OUT, suspension: null, token, refreshToken, ...signedIn({ ...user, role }, null) }),
      setTokens: (token, refreshToken) => set({ token, refreshToken }),
      setGuestAuth: () =>
        set({
          ...SIGNED_OUT,
          suspension: null,
          token: 'guest-demo',
          ...signedIn(
            {
              id: 0,
              full_name: 'Гость (демо)',
              phone: '+7 000 000 00 00',
              email: 'guest@demo.kz',
              email_verified: false,
              office_id: 0,
              office: { name: 'Демо', photo: null },
              role: 'client',
              email_notifications: false,
              security_notifications: false,
              marketing_notifications: false,
              push_notifications: false,
            },
            null,
          ),
          isGuest: true,
        }),
      clearAuth: () => set(SIGNED_OUT),
      suspend: (suspension) => set({ ...SIGNED_OUT, suspension }),
      dismissSuspension: () => set({ suspension: null }),
      updateUser: (updater) =>
        set(({ account, workspace }) =>
          signedIn(typeof updater === 'function' ? updater(account) : account && { ...account, ...updater }, workspace),
        ),
      setWorkspace: (workspace) => set(({ account }) => signedIn(account, workspace)),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => persistStorage),
      partialize: ({ token, refreshToken, account, isGuest, workspace, suspension }): SavedAuth => ({
        token,
        refreshToken,
        role: account?.role ?? null,
        user: account,
        isGuest,
        workspace,
        suspension,
      }),
      merge: (saved, current) => {
        if (!saved) return current;
        const { user, workspace, ...rest } = saved as SavedAuth;
        return { ...current, ...rest, ...signedIn(user ?? null, workspace ?? null) };
      },
    }
  )
);

/** Чьи данные сейчас в приложении: вошедший и организация, с которой он работает. null — никто не вошёл. */
export const currentVisit = ({ token, account, workspace }: AuthState): string | null =>
  token ? visitKey(account, workspace) : null;
