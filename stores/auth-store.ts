import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { AccessSuspension } from '@/lib/access-suspension';
import type { User } from '@/lib/auth';
import { persistStorage } from '@/lib/storage';
import type { Workspace } from '@/lib/workspace';

export interface AuthState {
  token: string | null;
  /** Продлевает вход без пароля (lib/session.ts); null — вход до появления сессий. */
  refreshToken: string | null;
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
  updateUser: (
    updater: Partial<User> | ((prev: User | null) => User | null)
  ) => void;
  isGuest: boolean;
}

/** Никто не вошёл. Причину блокировки не трогает: выход, который завершился после неё, не должен её стереть. */
const SIGNED_OUT = { token: null, refreshToken: null, role: null, user: null, isGuest: false, workspace: null };

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      ...SIGNED_OUT,
      suspension: null,
      setAuth: (token, role, user, refreshToken) =>
        set({ ...SIGNED_OUT, suspension: null, token, refreshToken, role, user }),
      setTokens: (token, refreshToken) => set({ token, refreshToken }),
      setGuestAuth: () =>
        set({
          ...SIGNED_OUT,
          suspension: null,
          token: 'guest-demo',
          role: 'client',
          user: {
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
          isGuest: true,
        }),
      clearAuth: () => set(SIGNED_OUT),
      suspend: (suspension) => set({ ...SIGNED_OUT, suspension }),
      dismissSuspension: () => set({ suspension: null }),
      updateUser: (updater) =>
        set((state) => {
          if (typeof updater === 'function') {
            return { user: updater(state.user) };
          }
          return {
            user: state.user ? { ...state.user, ...updater } : null,
          };
        }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => persistStorage),
    }
  )
);
