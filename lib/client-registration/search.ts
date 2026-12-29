import type { RegistrationOffice } from './types';

/** Без регистра, кавычек и лишних пробелов: «парк» находит БЦ «Парк». */
const plain = (text: string) =>
  text.toLowerCase().replace(/ё/g, 'е').replace(/[«»"“”„']/g, '').replace(/\s+/g, ' ').trim();

export const officeAddress = ({ city, address }: RegistrationOffice) => `${city}, ${address}`;

/** Города, в которых есть доступные БЦ. */
export function citiesOf(offices: readonly RegistrationOffice[]): string[] {
  return [...new Set(offices.map(({ city }) => city))].sort((a, b) => a.localeCompare(b, 'ru'));
}

export function findCities(cities: readonly string[], query: string): string[] {
  return cities.filter((city) => plain(city).includes(plain(query)));
}

/** БЦ города, у которых запрос есть в названии или адресе. */
export function findOffices(offices: readonly RegistrationOffice[], city: string | null, query: string): RegistrationOffice[] {
  return offices.filter((office) => office.city === city && plain(`${office.name} ${office.address}`).includes(plain(query)));
}
