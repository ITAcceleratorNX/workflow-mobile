import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { createStore } from 'zustand/vanilla';

import type { ApiRequestInit, ApiTransport } from '../api-transport';
import type { RequestFailure } from '../api-errors';
import { createClientRegistrationApi } from '../client-registration/api';
import { checkStatusProblem, confirmCodeProblem, sendCodeProblem, submitProblem } from '../client-registration/problems';
import { EMPTY_PROFILE, isComplete, OTHER_COMPANY, registrationForm, sameGroup, type RegistrationProfile } from '../client-registration/profile';
import { confirmedToken, hasOpenRequest, registrationProgress, savedProgress } from '../client-registration/progress';
import { citiesOf, findCities, findOffices, officeAddress } from '../client-registration/search';
import type { RegistrationOffice } from '../client-registration/types';

const office = (id: number, name: string, city: string, address: string): RegistrationOffice => ({ id, name, city, address, photo: null });
const PARK = office(1, 'БЦ «Зелёный Парк»', 'Алматы', 'ул. Абая, 10');
const TOWER = office(2, 'Tower', 'Алматы', 'пр. Достык, 5');
const EXPO = office(3, 'Экспо', 'Астана', 'ул. Абая, 1');
const PHONE = '+7 701 000 00 01';
const refused = (status: number | undefined, extra: Partial<RequestFailure> = {}): RequestFailure => ({ ok: false, error: 'Текст сервиса', status, ...extra });

/** Транспорт, который отвечает по адресу и помнит, что отправили. */
function apiWith(answers: Record<string, unknown> = {}) {
  const calls: [string, ApiRequestInit | undefined][] = [];
  const transport = (async (path: string, init?: ApiRequestInit) => {
    calls.push([path, init]);
    return answers[path] ?? { ok: true, data: {} };
  }) as ApiTransport;
  return { calls, api: createClientRegistrationApi(transport) };
}

describe('registration API', () => {
  it('confirms the phone without a token and sends the rest with it', async () => {
    const { api, calls } = apiWith();
    await api.sendCode(PHONE);
    await api.confirmPhone(PHONE, '123456');
    await api.status('token');
    const form = registrationForm({ ...EMPTY_PROFILE, fullName: ' Айдос ', password: 'secret1' }, 1, { id: 4, name: 'Альфа' });
    await api.submit('token', form);
    const headers = { Authorization: 'Bearer token' };
    assert.deepEqual(calls, [
      ['/v2/registration/code', { method: 'POST', body: { phone: PHONE } }],
      ['/v2/registration/phone', { method: 'POST', body: { phone: PHONE, code: '123456' } }],
      ['/v2/registration/status', { headers }],
      ['/v2/registration/requests', { headers, method: 'POST', body: { full_name: 'Айдос', office_id: 1, role: 'client', password: 'secret1', company_id: 4 } }],
    ]);
  });

  it('keeps the invitation code one part of the path', async () => {
    const { api, calls } = apiWith();
    await api.invitation('../offices?x=1');
    assert.equal(calls[0][0], '/v2/registration/invitations/..%2Foffices%3Fx%3D1');
  });

  it('gives companies as a list and hides the categories an executor cannot take', async () => {
    const { api } = apiWith({
      '/v2/registration/offices/1/companies': { ok: true, data: { companies: [{ id: 4, name: 'Альфа' }] } },
      '/service-categories/public': { ok: true, data: [{ id: 1, name: 'Администрация' }, { id: 2, name: 'Клининг', subcategories: [] }] },
    });
    assert.deepEqual(await api.companies('token', 1), { ok: true, data: [{ id: 4, name: 'Альфа' }] });
    const categories = await api.categories(1);
    assert.ok(categories.ok);
    assert.deepEqual(categories.data.map(({ id }) => id), [2]);
    assert.deepEqual(Object.keys(categories.data[0]), ['id', 'name']);
  });

  it('passes a failure on as it is', async () => {
    const failure = refused(404);
    const { api } = apiWith({ '/v2/registration/offices/1/companies': failure, '/service-categories/public': failure });
    assert.equal(await api.companies('token', 1), failure);
    assert.equal(await api.categories(1), failure);
  });
});

describe('search of an office', () => {
  const offices = [EXPO, TOWER, PARK];

  it('lists each city once, in alphabetical order', () => {
    assert.deepEqual(citiesOf(offices), ['Алматы', 'Астана']);
    assert.deepEqual(findCities(citiesOf(offices), ' АСТ '), ['Астана']);
    assert.deepEqual(findCities(citiesOf(offices), 'Шымкент'), []);
  });

  it('looks in the name and the address, only in the chosen city', () => {
    const found = (query: string, city: string | null = 'Алматы') => findOffices(offices, city, query).map(({ id }) => id);
    assert.deepEqual(found(''), [2, 1]);
    assert.deepEqual(found('зеленый  парк'), [1]);
    assert.deepEqual(found('абая'), [1]);
    assert.deepEqual(found('tower'), [2]);
    assert.deepEqual(found('экспо'), []);
    assert.deepEqual(found('', null), []);
    assert.equal(officeAddress(PARK), 'Алматы, ул. Абая, 10');
  });
});

describe('profile', () => {
  const alpha = { id: 4, name: 'Альфа' };
  const filled: RegistrationProfile = { ...EMPTY_PROFILE, fullName: 'Айдос', group: alpha, password: 'secret1', repeatedPassword: 'secret1' };

  it('is complete when every shown field is filled', () => {
    assert.equal(isComplete(filled, alpha), true);
    assert.equal(isComplete(filled, null), false);
    for (const field of ['fullName', 'password', 'repeatedPassword'] as const) assert.equal(isComplete({ ...filled, [field]: '' }, alpha), false, field);
    assert.equal(isComplete({ ...filled, fullName: '   ' }, alpha), false);
    assert.equal(isComplete(filled, OTHER_COMPANY), false);
    assert.equal(isComplete({ ...filled, companyName: 'Бета' }, OTHER_COMPANY), true);
  });

  it('sends the group the role needs', () => {
    const base = { full_name: 'Айдос', office_id: 7, password: 'secret1' };
    assert.deepEqual(registrationForm(filled, 7, alpha), { ...base, role: 'client', company_id: 4 });
    assert.deepEqual(registrationForm({ ...filled, companyName: ' Бета ' }, 7, OTHER_COMPANY), { ...base, role: 'client', company_other_name: 'Бета' });
    assert.deepEqual(registrationForm({ ...filled, role: 'executor' }, 7, { id: 2, name: 'Клининг' }), { ...base, role: 'executor', service_category_id: 2 });
  });

  it('keeps the chosen company in another office only if it is there too', () => {
    assert.equal(sameGroup(null, [alpha]), null);
    assert.deepEqual(sameGroup(alpha, [{ id: 9, name: 'Альфа' }]), { id: 9, name: 'Альфа' });
    assert.equal(sameGroup(alpha, [{ id: 9, name: 'Бета' }, OTHER_COMPANY]), null);
    assert.equal(sameGroup(OTHER_COMPANY, [alpha, OTHER_COMPANY]), OTHER_COMPANY);
  });
});

describe('what the client reads when a step fails', () => {
  it('names the wait after too many attempts', () => {
    assert.equal(sendCodeProblem(refused(429, { retryAfterSeconds: 42 })), 'Слишком много попыток. Повторите через 42 сек.');
    assert.equal(sendCodeProblem(refused(422, { code: 'SMS_DESTINATION_UNAVAILABLE' })), 'На этот номер нельзя отправить SMS. Укажите другой номер.');
    assert.equal(sendCodeProblem(refused(503, { code: 'SMS_SEND_FAILED' })), 'Не удалось отправить код');
  });

  it('tells a wrong code from an expired one and from a lost connection', () => {
    assert.equal(confirmCodeProblem(refused(400, { code: 'VERIFICATION_CODE_INVALID' })).kind, 'invalid');
    assert.equal(confirmCodeProblem(refused(400, { code: 'VERIFICATION_CODE_EXPIRED' })).kind, 'expired');
    assert.deepEqual(confirmCodeProblem(refused(undefined)), { kind: 'failed', text: 'Не удалось проверить код. Проверьте подключение к интернету.' });
    assert.deepEqual(confirmCodeProblem(refused(500)), { kind: 'failed', text: 'Не удалось проверить код. Попробуйте ещё раз чуть позже.' });
  });

  it('offers the way out that fits the refusal', () => {
    const next = (status: number | undefined, code?: string) => submitProblem(refused(status, { code })).next;
    assert.equal(next(404), 'office');
    assert.equal(next(409, 'OFFICE_ARCHIVED'), 'office');
    assert.equal(next(401, 'REGISTRATION_TOKEN_INVALID'), 'phone');
    assert.equal(next(403, 'PHONE_NOT_VERIFIED'), 'phone');
    assert.deepEqual(submitProblem(refused(400)), { next: 'edit', text: 'Текст сервиса' });
    for (const status of [429, 500, undefined]) assert.equal(next(status), 'retry', String(status));
    assert.equal(checkStatusProblem(refused(undefined)), 'Не удалось проверить статус. Проверьте подключение к интернету.');
  });
});

describe('registration in progress', () => {
  let registration = createStore(registrationProgress);
  const store = () => registration.getState();
  const confirm = (status: 'none' | 'pending' | 'approved' | 'rejected') => {
    store().setPhone(PHONE);
    store().confirmPhone({ registration_token: 'token', status, office: status === 'none' ? null : PARK });
  };
  beforeEach(() => {
    registration = createStore(registrationProgress);
  });

  it('starts from the office of the invitation', () => {
    store().openInvitation('1', PARK);
    assert.deepEqual([store().office, store().city, store().invitation], [PARK, 'Алматы', { code: '1', lost: false }]);
    store().openInvitation('1', null);
    assert.deepEqual([store().office, store().city, store().invitation], [null, null, { code: '1', lost: true }]);
  });

  it('forgets the office when the city changes and keeps the profile', () => {
    store().chooseOffice(PARK);
    store().setProfile({ fullName: 'Айдос' });
    store().chooseCity('Алматы');
    assert.equal(store().office, PARK);
    store().chooseCity('Астана');
    assert.deepEqual([store().office, store().profile.fullName], [null, 'Айдос']);
  });

  it('trusts the confirmation only for the phone it was given for', () => {
    confirm('none');
    assert.equal(confirmedToken(store()), 'token');
    store().setPhone('+7 701 000 00 02');
    assert.equal(confirmedToken(store()), null);
  });

  it('opens on a request that waits or was just decided, and not on an old refusal', () => {
    for (const [status, open] of [['none', false], ['rejected', false], ['pending', true], ['approved', true]] as const) {
      confirm(status);
      assert.equal(hasOpenRequest(store()), open, status);
    }
    store().receiveStatus({ status: 'rejected', office: PARK });
    assert.equal(hasOpenRequest(store()), true);
    store().markSeen();
    assert.equal(hasOpenRequest(store()), false);
  });

  it('remembers the office and drops the password once the request is sent', () => {
    confirm('pending');
    store().setProfile({ password: 'secret1' });
    store().receiveStatus({ status: 'pending', office: null });
    assert.deepEqual([store().request?.office, store().profile], [PARK, EMPTY_PROFILE]);
    // Сервис удалил обработанный запрос, а аккаунта нет: это отказ.
    store().receiveStatus({ status: 'none', office: null });
    assert.equal(store().request?.status, 'rejected');
  });

  it('survives a new start, but not an expired confirmation', () => {
    confirm('pending');
    store().start();
    assert.equal(hasOpenRequest(store()), true);
    store().expireConfirmation();
    assert.deepEqual([store().phone, store().confirmation, store().request], [PHONE, null, null]);
  });

  it('saves on the device neither the profile nor its password', () => {
    store().setProfile({ password: 'secret1' });
    confirm('pending');
    assert.deepEqual(Object.keys(savedProgress(store())), ['confirmation', 'request']);
  });
});
