/**
 * Сколько уход со страницы ждёт ответа сервиса. Выход из аккаунта и из панели сервис только записывает, поэтому на
 * плохой связи человек уходит, не дождавшись.
 */
export const LEAVING_WAIT_MS = 1500;

/** Ждёт работу, но не дольше `ms`. */
export async function waitAtMost(work: Promise<unknown>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([work, new Promise((resolve) => { timer = setTimeout(resolve, ms); })]);
  clearTimeout(timer);
}
