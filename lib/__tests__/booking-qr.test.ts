import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bookingConfirmationUrl, readBookingTicket } from '../booking-qr';

const TOKEN = '0123456789abcdef0123456789abcdef';
const LINK = `https://app.tmk-workflow.kz/confirm?token=${TOKEN}&id=15`;

test('the QR and the guest link name the booking by its token', () => {
  assert.equal(bookingConfirmationUrl('https://app.tmk-workflow.kz/', { id: 15, token: TOKEN }), LINK);
  assert.deepEqual(readBookingTicket(` ${LINK}\n`), { token: TOKEN });
  assert.deepEqual(readBookingTicket(`?id=15&token=${TOKEN}`), { token: TOKEN });
});

test('the scanner of the previous app versions still finds the number in the new QR', () => {
  assert.equal(/(?:^|[?&#])(?:bookingId|booking_id|id)=(\d+)/i.exec(LINK)?.[1], '15');
  assert.equal(/booking\/(\d+)/i.exec(LINK), null);
});

test('QR codes of the previous app versions and of the demo mode are read by number', () => {
  assert.deepEqual(readBookingTicket('https://app.tmk-workflow.kz/confirm?id=15'), { bookingId: 15 });
  assert.deepEqual(readBookingTicket('https://app.tmk-workflow.kz/booking/15'), { bookingId: 15 });
  assert.deepEqual(readBookingTicket('{"bookingId":-3,"roomId":1,"tablesRemaining":4}'), { bookingId: -3 });
  assert.deepEqual(readBookingTicket('{"booking_id":"15"}'), { bookingId: 15 });
  assert.deepEqual(readBookingTicket('15'), { bookingId: 15 });
});

test('a damaged token is not replaced by the number', () => {
  for (const token of ['', 'abc', TOKEN.slice(1), `${TOKEN}0`, TOKEN.toUpperCase()]) {
    assert.equal(readBookingTicket(`https://app.tmk-workflow.kz/confirm?token=${token}&id=15`), null, token);
  }
});

test('anything else is not a booking', () => {
  for (const payload of ['', '  ', 'null', '{}', '[]', 'https://app.tmk-workflow.kz/', 'WIFI:S:office;;']) {
    assert.equal(readBookingTicket(payload), null, payload);
  }
});
