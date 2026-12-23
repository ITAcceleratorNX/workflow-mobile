import { useLocalSearchParams } from 'expo-router';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { OrganizationState } from '@/components/organizations/organization-screen';
import { useLoaded } from '@/hooks/use-loaded';
import { useReturnEffect } from '@/hooks/use-return-effect';
import type { ApiResponse } from '@/lib/api-transport';
import { officesApi } from '@/lib/offices-api';
import type { ManagedOffice, OfficeBoard } from '@/lib/offices/types';
import { routeId } from '@/lib/route-id';

/** Итог последнего действия над списком. */
type Outcome = 'added' | { failed: string };

interface Offices {
  /** null — ещё не загружены. */
  board: OfficeBoard | null;
  /** Последняя загрузка не удалась: `board` — прежний, если он был. */
  failed: boolean;
  refresh: () => Promise<void>;
  /** Экран или шторка закрываются уже над новым списком и счётчиком: их отдаёт сервис, приложение ничего не считает само. */
  thenRefresh: <T>(result: ApiResponse<T>) => Promise<ApiResponse<T>>;
  outcome: Outcome | null;
  setOutcome: (outcome: Outcome | null) => void;
}

const OfficesContext = createContext<Offices | null>(null);

/** БЦ организации — общие для списка, форм и переговорных. Перечитываются, когда в раздел вернулись. */
export function OfficesProvider({ children }: { children: ReactNode }) {
  const { data: board, failure, reload } = useLoaded(officesApi.board);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  useReturnEffect(
    useCallback(() => {
      setOutcome(null);
      void reload();
    }, [reload]),
  );

  const value = useMemo<Offices>(
    () => ({
      board,
      failed: failure !== null,
      refresh: reload,
      thenRefresh: async (result) => {
        if (result.ok) await reload();
        return result;
      },
      outcome,
      setOutcome,
    }),
    [board, failure, reload, outcome],
  );
  return <OfficesContext.Provider value={value}>{children}</OfficesContext.Provider>;
}

export function useOffices(): Offices {
  const offices = useContext(OfficesContext);
  if (!offices) throw new Error('useOffices works only inside OfficesProvider');
  return offices;
}

/** Действующий БЦ из адреса экрана. */
export function useRouteOffice(): ManagedOffice | undefined {
  const { board } = useOffices();
  const id = routeId(useLocalSearchParams<{ id: string }>().id);
  return board?.active.find((office) => office.id === id);
}

/** Вместо БЦ: они загружаются, не загрузились или такого среди действующих нет. */
export function OfficesState() {
  const { board, failed, refresh } = useOffices();
  if (board) return <OrganizationState failed title="Офис не найден" />;
  if (failed) return <OrganizationState failed title="Не удалось загрузить офисы" action={{ label: 'Повторить', onPress: refresh }} />;
  return <OrganizationState loading title="Загружаем офисы…" />;
}
