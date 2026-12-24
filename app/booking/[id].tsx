import { useAsyncResource } from '@/hooks/use-async-resource';
import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, Share, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageLoader } from '@/components/ui';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useGuestDemoStore } from '@/stores/guest-demo-store';
import { getBooking, type MeetingRoomBooking } from '@/lib/api';
import { getBookingConfirmationWebUrl } from '@/lib/booking-web-url';
import {
  formatBookingDurationRu,
  formatDisplayDateFromIso,
  formatTimeOnly,
} from '@/lib/dateTimeUtils';
import { bookingCardErrorMessage } from '@/lib/office-bookings';

export default function BookingQrScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'textMuted');
  const cardBackground = useThemeColor({}, 'cardBackground');

  const guestBookings = useGuestDemoStore((s) => s.bookings);

  const loadBooking = useCallback(async (): Promise<MeetingRoomBooking> => {
    const numId = id ? Number(id) : NaN;
    if (!Number.isInteger(numId) || numId === 0) throw new Error('Неверный id бронирования');
    if (numId < 0) {
      const guest = guestBookings.find((booking) => booking.id === numId);
      if (!guest) throw new Error('Бронирование не найдено (демо)');
      const room = guest.meetingRoom;
      return { ...guest, company_name: guest.company_name ?? null, meetingRoom: room, meeting_room: room, office: room?.office } as MeetingRoomBooking;
    }
    const response = await getBooking(numId);
    if (!response.ok) throw new Error(bookingCardErrorMessage(response.status, response.error));
    return response.data;
  }, [id, guestBookings]);
  const { data: booking, loading, error } = useAsyncResource<MeetingRoomBooking | null>(loadBooking, null);

  if (loading) {
    return (
      <ThemedView style={[styles.centered, { paddingTop: insets.top + 16 }]}>
        <PageLoader size={80} />
        <ThemedText style={[styles.loadingText, { color: mutedColor }]}>Загрузка...</ThemedText>
      </ThemedView>
    );
  }

  if (error || !booking) {
    return (
      <ThemedView style={[styles.container, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.backRow} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <MaterialIcons name="arrow-back" size={24} color={textColor} />
          <ThemedText style={[styles.backLabel, { color: textColor }]}>Назад</ThemedText>
        </Pressable>
        <View style={styles.centeredInner}>
          <ThemedText style={[styles.errorText, { color: mutedColor }]}>
            {error || 'Бронирование не найдено'}
          </ThemedText>
        </View>
      </ThemedView>
    );
  }

  const office = booking.office || booking.meetingRoom?.office || booking.meeting_room?.office;
  const room = booking.meetingRoom || booking.meeting_room;
  const durationLabel = formatBookingDurationRu(booking.start_time, booking.end_time);
  const confirmationWebUrl = booking.public_token
    ? getBookingConfirmationWebUrl({ id: booking.id, token: booking.public_token })
    : '';
  /** В демо-режиме токена нет, и бронь описана прямо в коде. Пусто — бронь оформил другой человек. */
  const qrPayload =
    booking.id > 0
      ? confirmationWebUrl
      : JSON.stringify({
          bookingId: booking.id,
          roomId: booking.meeting_room_id,
          tablesRemaining: booking.tables_remaining ?? room?.capacity ?? 0,
        });

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backRow} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <MaterialIcons name="arrow-back" size={24} color={textColor} />
          <ThemedText style={[styles.backLabel, { color: textColor }]}>Назад</ThemedText>
        </Pressable>
        <ThemedText style={[styles.headerTitle, { color: textColor }]}>
          Бронирование переговорной
        </ThemedText>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {office && (
          <View style={[styles.card, { backgroundColor: cardBackground }]}>
            <ThemedText style={[styles.cardTitle, { color: textColor }]}>
              {office.name}
            </ThemedText>
            {office.address && (
              <ThemedText style={[styles.cardSubtitle, { color: mutedColor }]}>
                {office.address}
              </ThemedText>
            )}
          </View>
        )}

        {room && (
          <View style={[styles.card, { backgroundColor: cardBackground }]}>
            <ThemedText style={[styles.cardLabel, { color: mutedColor }]}>
              Комната
            </ThemedText>
            <ThemedText style={[styles.cardTitle, { color: textColor }]}>
              {room.name}
            </ThemedText>
            {room.floor != null && (
              <ThemedText style={[styles.cardSubtitle, { color: mutedColor }]}>
                Этаж {room.floor}
              </ThemedText>
            )}
          </View>
        )}

        <View style={[styles.card, { backgroundColor: cardBackground }]}>
          <ThemedText style={[styles.cardLabel, { color: mutedColor }]}>
            Дата и время
          </ThemedText>
          <ThemedText style={[styles.cardSubtitle, { color: textColor }]}>
            {formatDisplayDateFromIso(booking.start_time)}
          </ThemedText>
          <ThemedText style={[styles.cardSubtitle, { color: textColor }]}>
            {formatTimeOnly(booking.start_time)} – {formatTimeOnly(booking.end_time)}
          </ThemedText>
          {durationLabel != null && (
            <ThemedText style={[styles.cardSubtitle, { color: mutedColor }]}>
              Продолжительность: {durationLabel}
            </ThemedText>
          )}
          {booking.tables_remaining != null && (
            <ThemedText style={[styles.tablesRemaining, { color: textColor }]}>
              Столов осталось: {booking.tables_remaining}
            </ThemedText>
          )}
        </View>

        {qrPayload ? (
          <>
            <View style={[styles.qrCard, { backgroundColor: cardBackground }]}>
              <View style={styles.qrStubOuter}>
                <View style={styles.qrStubInner}>
                  <QRCode
                    value={qrPayload}
                    size={180}
                    backgroundColor="#FFFFFF"
                    color="#000000"
                  />
                </View>
              </View>
              <ThemedText style={[styles.qrHint, { color: mutedColor }]}>
                Покажите этот QR-код на охране или ресепшене для подтверждения брони.
              </ThemedText>
            </View>

            <Pressable
              style={styles.shareButton}
              onPress={() =>
                Share.share(
                  confirmationWebUrl
                    ? {
                        title: 'Бронирование переговорной',
                        message: confirmationWebUrl,
                        url: confirmationWebUrl,
                      }
                    : {
                        title: 'Бронирование переговорной',
                        message: 'Бронирование в демо-режиме',
                      }
                )
              }
            >
              <MaterialIcons name="share" size={18} color="#FFFFFF" />
              <ThemedText style={styles.shareButtonText}>Поделиться ссылкой</ThemedText>
            </Pressable>
          </>
        ) : (
          <View style={[styles.card, { backgroundColor: cardBackground }]}>
            <ThemedText style={[styles.errorText, { color: mutedColor }]}>QR-код доступен только автору брони.</ThemedText>
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 44,
    minHeight: 44,
    marginBottom: 8,
  },
  backLabel: {
    fontSize: 16,
    marginLeft: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    gap: 12,
  },
  card: {
    borderRadius: 12,
    padding: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  cardSubtitle: {
    fontSize: 13,
    marginTop: 4,
  },
  cardLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  tablesRemaining: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  qrCard: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  qrStubOuter: {
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  qrStubInner: {
    width: 180,
    height: 180,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrStubText: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 4,
    color: '#111827',
  },
  qrHint: {
    marginTop: 12,
    fontSize: 13,
    textAlign: 'center',
  },
  shareButton: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#111827',
    gap: 8,
  },
  shareButtonText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centeredInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  loadingText: {
    fontSize: 14,
    marginTop: 8,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
});

