/** Номер записи из адреса экрана: «7» → 7. Всё остальное — null, спрашивать сервис не о чем. */
export function routeId(value: string | string[] | null | undefined): number | null {
  return typeof value === 'string' && /^[1-9]\d{0,9}$/.test(value) ? Number(value) : null;
}
