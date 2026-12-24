import { useRef, useState } from 'react';

import type { ApiResponse } from '@/lib/api-transport';

/** Одна отправка за раз: пока ответа нет, повторное нажатие ничего не делает. */
export function useSubmission() {
  const pending = useRef(false);
  const [saving, setSaving] = useState(false);

  /** null — прежняя отправка ещё идёт, эта не началась. */
  const submit = async <T,>(send: () => Promise<ApiResponse<T>>): Promise<ApiResponse<T> | null> => {
    if (pending.current) return null;
    pending.current = true;
    setSaving(true);
    const result = await send();
    pending.current = false;
    setSaving(false);
    return result;
  };

  return { saving, submit };
}
