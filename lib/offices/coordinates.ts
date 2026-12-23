/** Широта и долгота БЦ, как они набраны в форме. По ним «Определить ближайший офис» находит БЦ рядом с человеком. */
export type OfficeCoordinatesInput = { lat: string; lon: string };

const COORDINATE_LIMITS = { lat: { label: 'Широта', max: 90 }, lon: { label: 'Долгота', max: 180 } } as const;

/** Одна координата из поля: пусто — null, не число — NaN. */
export function coordinateOf(text: string): number | null {
  const typed = text.trim().replace(',', '.');
  return typed === '' ? null : Number(typed);
}

/** Чем плоха координата; null — подходит, пустая тоже. */
export function coordinateProblem(field: keyof OfficeCoordinatesInput, text: string): string | null {
  const value = coordinateOf(text);
  const { label, max } = COORDINATE_LIMITS[field];
  return value === null || Math.abs(value) <= max ? null : `${label} — число от −${max} до ${max}`;
}

/**
 * «43.214868, 76.872067» — так точку копируют Google Maps и 2ГИС: широта и долгота одной строкой.
 * Оба числа с точкой: «43,2» в одном поле — это десятичная запятая, а не пара.
 */
export function splitCoordinatesPair(text: string): OfficeCoordinatesInput | null {
  const match = /^\s*(-?\d{1,3}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*$/.exec(text);
  return match ? { lat: match[1], lon: match[2] } : null;
}

/** Набранная точка на карте: по ссылке проверяют, что это здание БЦ. null — точки пока нет. */
export function pointOnMap({ lat, lon }: OfficeCoordinatesInput): string | null {
  if (coordinateProblem('lat', lat) || coordinateProblem('lon', lon)) return null;
  const point = [coordinateOf(lat), coordinateOf(lon)];
  return point.includes(null) ? null : `https://www.google.com/maps/search/?api=1&query=${point.join(',')}`;
}
