/**
 * QR-код брони и ссылка для гостя. Бронь в них названа случайным токеном автора: по нему её открывают без входа, а по
 * порядковому номеру подобрали бы чужую (workflow-service, docs/organizations-plan.md §3.14).
 * Зеркало kcell-service-front/lib/booking-qr.ts.
 */

/** Чем сервис узнаёт бронь из QR. Номер — у QR из прежних версий приложения и у броней демо-режима. */
export type BookingTicket = { token: string } | { bookingId: number };

const TOKEN_IN_LINK = /[?&#]token=([^&#\s]*)/i;
const TOKEN = /^[0-9a-f]{32}$/;

/** `{origin}/confirm?token=…&id=…`. Номер читает сканер прежних версий приложения: токена он не знает. */
export function bookingConfirmationUrl(origin: string, { id, token }: { id: number; token: string }): string {
  return `${origin.replace(/\/+$/, '')}/confirm?token=${token}&id=${id}`;
}

function bookingNumber(value: unknown): number | undefined {
  const id = typeof value === 'string' ? parseInt(value.trim(), 10) : value;
  return typeof id === 'number' && Number.isInteger(id) ? id : undefined;
}

/** Номер брони из JSON, адреса или строки цифр. */
function readBookingNumber(payload: string): number | undefined {
  try {
    const parsed = JSON.parse(payload) as { bookingId?: unknown; booking_id?: unknown; id?: unknown } | null;
    const id = bookingNumber(parsed?.bookingId ?? parsed?.booking_id ?? parsed?.id);
    if (id !== undefined) return id;
  } catch {
    // Не JSON: адрес или номер.
  }
  const inAddress = /booking\/(\d+)/i.exec(payload) ?? /(?:^|[?&#])(?:bookingId|booking_id|id)=(\d+)/i.exec(payload);
  if (inAddress) return bookingNumber(inAddress[1]);
  return /^-?\d+$/.test(payload) ? bookingNumber(payload) : undefined;
}

/** Бронь из считанного QR или адреса; null — это не бронь. Испорченный токен номером не заменяют. */
export function readBookingTicket(scanned: string): BookingTicket | null {
  const payload = scanned.trim();
  const token = TOKEN_IN_LINK.exec(payload)?.[1];
  if (token !== undefined) return TOKEN.test(token) ? { token } : null;
  const bookingId = readBookingNumber(payload);
  return bookingId === undefined ? null : { bookingId };
}
