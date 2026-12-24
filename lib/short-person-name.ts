/** Фамилия по окончанию: «Омарова», «Садыков», «Вишневский». Короткие имена вроде «Лев» и «Яков» — не она. */
const SURNAME = /^.{3,}(?:[оеё]ва?|[сц]к(?:ий|ая))$/i;

/**
 * Имя для узкого места: «Алия Омарова» и «Омарова Алия Маратовна» → «А. Омарова». ФИО записывают в любом порядке, поэтому
 * фамилию ищем по окончанию, а без него оставляем первое слово: «Ким Мария» → «Ким М.».
 */
export function shortPersonName(fullName: string | null | undefined): string {
  const words = (fullName ?? '').trim().split(/\s+/);
  const initial = (word: string) => `${word[0].toUpperCase()}.`;
  if (words.length < 2) return words[0];
  const surname = words.findIndex((word) => SURNAME.test(word));
  if (surname === -1) return `${words[0]} ${initial(words[1])}`;
  return `${initial(words[surname === 0 ? 1 : 0])} ${words[surname]}`;
}
