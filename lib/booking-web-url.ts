import { bookingConfirmationUrl } from '@/lib/booking-qr';
import { config } from '@/lib/config';

/**
 * Публичная страница подтверждения брони: её открывает камера телефона или гость по ссылке, без приложения и входа.
 *
 * Приоритет: EXPO_PUBLIC_BOOKING_WEB_URL, иначе webAppBaseUrl из config.
 */
export function getBookingConfirmationWebUrl(booking: { id: number; token: string }): string {
  return bookingConfirmationUrl(process.env.EXPO_PUBLIC_BOOKING_WEB_URL || config.webAppBaseUrl, booking);
}
