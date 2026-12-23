/** Часы БЦ, у которого своих нет: так же считает сервис. */
const DEFAULT_HOURS = { start: '08:00', end: '18:00' } as const;

/**
 * Время, как его набирают: «9», «900», «9:30», «09.30», «09:00:00» → «09:00». null — это не время. Поле принимает
 * любую из этих записей, потому что у цифровой клавиатуры телефона нет двоеточия.
 */
export function timeOfDay(text: string): string | null {
  const match = /^(\d{1,2})(?:[:.\-\s]?([0-5]\d))?(?::[0-5]\d)?$/.exec(text.trim());
  if (!match || Number(match[1]) > 23) return null;
  return `${match[1].padStart(2, '0')}:${match[2] ?? '00'}`;
}

export function officeHours(office: { working_hours_start: string | null; working_hours_end: string | null }) {
  return {
    start: timeOfDay(office.working_hours_start ?? '') ?? DEFAULT_HOURS.start,
    end: timeOfDay(office.working_hours_end ?? '') ?? DEFAULT_HOURS.end,
  };
}
