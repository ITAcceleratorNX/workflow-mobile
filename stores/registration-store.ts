import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { registrationProgress, savedProgress, type RegistrationProgress } from '@/lib/client-registration/progress';
import { persistStorage } from '@/lib/storage';

export const useRegistrationStore = create<RegistrationProgress>()(
  persist(registrationProgress, {
    name: 'client-registration',
    storage: createJSONStorage(() => persistStorage),
    partialize: savedProgress,
  }),
);
