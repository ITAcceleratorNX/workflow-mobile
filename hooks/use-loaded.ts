import { useCallback, useEffect, useRef, useState } from 'react';

import type { RequestFailure } from '@/lib/api-errors';
import type { ApiResponse } from '@/lib/api-transport';

interface Loaded<T> {
  data: T | null;
  /** Последняя загрузка не удалась; `data` — от прежней, если она была. Код и статус нужны экрану: 404 — не сбой. */
  failure: RequestFailure | null;
  loading: boolean;
}

type Load<T> = (signal: AbortSignal) => Promise<ApiResponse<T>>;

/**
 * Данные экрана из одного запроса. `load` — useCallback: другой `load` — другие данные, прежние сразу исчезают, а
 * опоздавший ответ на прежний запрос отбрасывается. С `keep` прежние остаются до новых: так не мигает список под поиском.
 * `reload` оставляет данные на экране до новых и завершается вместе с загрузкой, `replace` ставит те, что вернуло действие.
 */
export function useLoaded<T>(load: Load<T>, { keep = false } = {}) {
  const [state, setState] = useState<Loaded<T>>({ data: null, failure: null, loading: true });
  const [shown, setShown] = useState(() => load);
  if (shown !== load) {
    setShown(() => load);
    setState(({ data }) => ({ data: keep ? data : null, failure: null, loading: true }));
  }

  const request = useRef<AbortController | null>(null);
  const fetchData = useCallback(() => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    return load(controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setState(({ data }) =>
        result.ok ? { data: result.data, failure: null, loading: false } : { data, failure: result, loading: false },
      );
    });
  }, [load]);

  useEffect(() => {
    void fetchData();
    return () => request.current?.abort();
  }, [fetchData]);

  const reload = useCallback(() => {
    setState((current) => ({ ...current, failure: null, loading: true }));
    return fetchData();
  }, [fetchData]);
  const replace = useCallback((data: T) => {
    request.current?.abort();
    setState({ data, failure: null, loading: false });
  }, []);
  return { ...state, reload, replace };
}
