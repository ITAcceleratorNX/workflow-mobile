import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ApiRequestInit, ApiTransport } from '../api-transport';
import { createOfficesApi } from '../offices/api';
import { pointOnMap, splitCoordinatesPair } from '../offices/coordinates';
import { changeOfficeForm, newOfficeForm, type OfficeField } from '../offices/form';
import { createRoomsApi, roomForm, roomPlace } from '../offices/rooms';
import { archiveConsequences, asSentence, officeAddress, officeTitle, placeTaken, restoreConsequences } from '../offices/texts';
import type { ManagedOffice, NewOffice } from '../offices/types';
import { officeHours, timeOfDay } from '../offices/working-hours';
import { formProblem, initialFields, parseForm } from '../organizations/form';

const usage = (active: number, limit: number | null) => ({ active, limit, unlimited: limit === null, available: limit === null ? null : limit - active });
const OFFICE: ManagedOffice = {
  id: 7, name: 'БЦ «Самал»', city: 'Алматы', address: 'ул. Садовая, 7', block: 'А', floor: 3, lat: '43.214868', lon: '76.872067',
  working_hours_start: '09:00:00', working_hours_end: '18:00:00', auto_track_enabled: false, archived_at: null,
};
const NEW = { name: ' БЦ «Орбита» ', city: 'Алматы', address: 'ул. Весенняя, 12', working_hours_start: '9', working_hours_end: '1800' };

/** Транспорт, который отвечает по адресу и помнит, что отправили. */
function transportWith(answers: Record<string, unknown> = {}) {
  const calls: [string, ApiRequestInit][] = [];
  const transport = (async (path: string, { signal: _signal, ...init }: ApiRequestInit = {}) => {
    calls.push([path, init]);
    return answers[`${path}${init.params ? `?${new URLSearchParams(init.params)}` : ''}`] ?? { ok: true, data: { id: 7 } };
  }) as ApiTransport;
  return { calls, transport };
}

describe('working hours of an office', () => {
  it('are read the way people type them, and nothing else is', () => {
    for (const text of ['9', '09', '900', '0900', '9:00', '09.00', ' 09:00 ', '09:00:00']) assert.equal(timeOfDay(text), '09:00', text);
    assert.equal(timeOfDay('2359'), '23:59');
    for (const text of ['', '24', '9:5', '09:60', '12345', 'утром', '9 утра']) assert.equal(timeOfDay(text), null, text);
    assert.deepEqual(officeHours(OFFICE), { start: '09:00', end: '18:00' });
    assert.deepEqual(officeHours({ working_hours_start: null, working_hours_end: null }), { start: '08:00', end: '18:00' });
  });
});

describe('form of a new office', () => {
  const errors = (fields: Partial<Record<keyof NewOffice, string>>) => parseForm(newOfficeForm, { ...NEW, ...fields });

  it('starts with the usual hours and asks for the rest', () => {
    assert.deepEqual(parseForm(newOfficeForm, initialFields(newOfficeForm)), {
      errors: { name: 'Укажите название офиса', city: 'Укажите город', address: 'Укажите адрес' },
    });
    assert.deepEqual(parseForm(newOfficeForm, NEW), {
      value: { name: 'БЦ «Орбита»', city: 'Алматы', address: 'ул. Весенняя, 12', working_hours_start: '09:00', working_hours_end: '18:00' },
    });
  });

  it('checks the hours one by one and then together', () => {
    assert.deepEqual(errors({ working_hours_start: '', working_hours_end: '25' }), {
      errors: { working_hours_start: 'Укажите начало работы', working_hours_end: 'Укажите время, например 09:00' },
    });
    // Пока начало не время, сравнивать его с концом рано.
    assert.deepEqual(errors({ working_hours_start: 'утром' }), { errors: { working_hours_start: 'Укажите время, например 09:00' } });
    for (const end of ['8', '9:00']) {
      assert.deepEqual(errors({ working_hours_end: end }), { errors: { working_hours_end: 'Конец работы должен быть позже начала' } });
    }
  });

  it('shows the refusals of the service next to the fields they are about', () => {
    const refused = (code: string | undefined, error: string, status = 409) => formProblem(newOfficeForm, { ok: false, status, code, error });
    assert.deepEqual(refused('OFFICE_NAME_TAKEN', 'Название занято'), { errors: { name: 'Название занято' }, message: '' });
    assert.deepEqual(refused('OFFICE_ADDRESS_TAKEN', 'Адрес занят'), { errors: { address: 'Адрес занят' }, message: '' });
    assert.deepEqual(refused('OFFICE_LIMIT_REACHED', 'Достигнут лимит БЦ'), { errors: {}, message: 'Достигнут лимит БЦ' });
    assert.match(refused(undefined, 'Internal Server Error', 500).message, /Не удалось добавить офис/);
    assert.match(formProblem(newOfficeForm, { ok: false, error: 'Нет соединения' }).message, /второй не появится/);
  });
});

describe('form of an existing office', () => {
  const sent = (office: ManagedOffice, fields: Partial<Record<OfficeField, string>> = {}) => {
    const form = changeOfficeForm(office);
    return parseForm(form, { ...initialFields(form), ...fields });
  };

  it('sends only what was changed', () => {
    assert.deepEqual(sent(OFFICE), { value: {} });
    // Те же значения, записанные иначе.
    assert.deepEqual(sent(OFFICE, { name: ' БЦ «Самал» ', working_hours_start: '9', lat: '43,214868' }), { value: {} });
    assert.deepEqual(sent(OFFICE, { address: 'ул. Садовая, 9', working_hours_end: '19:30' }), { value: { address: 'ул. Садовая, 9', working_hours_end: '19:30' } });
    assert.deepEqual(sent(OFFICE, { block: '', floor: '', lat: '', lon: '', auto_track_enabled: 'true' }), {
      value: { block: null, floor: null, lat: null, lon: null, auto_track_enabled: true },
    });
  });

  it('keeps empty what the office does not have', () => {
    const bare = { ...OFFICE, block: null, floor: null, lat: null, lon: null, working_hours_start: null, working_hours_end: null };
    const { block, floor, lat, working_hours_start } = initialFields(changeOfficeForm(bare));
    assert.deepEqual([block, floor, lat, working_hours_start], ['', '', '', '08:00']);
    assert.deepEqual(sent(bare), { value: {} });
    assert.deepEqual(sent(bare, { floor: '0' }), { value: { floor: 0 } });
  });

  it('checks the floor and the point', () => {
    for (const floor of ['-1', '1.5', 'первый']) assert.deepEqual(sent(OFFICE, { floor }), { errors: { floor: 'Укажите целое число от 0' } }, floor);
    assert.deepEqual(sent(OFFICE, { lat: '143.2' }), { errors: { lat: 'Широта — число от −90 до 90' } });
    assert.deepEqual(sent(OFFICE, { lon: 'Алматы' }), { errors: { lon: 'Долгота — число от −180 до 180' } });
    assert.deepEqual(sent(OFFICE, { lon: '' }), { errors: { lat: 'Укажите широту и долготу вместе или очистите обе' } });
  });
});

describe('point of an office', () => {
  it('copied from Google Maps or 2GIS fills both fields at once', () => {
    assert.deepEqual(splitCoordinatesPair('43.214868, 76.872067'), { lat: '43.214868', lon: '76.872067' });
    assert.deepEqual(splitCoordinatesPair(' 43.2149 76.8721 '), { lat: '43.2149', lon: '76.8721' });
    // Десятичная запятая в одном поле — не пара.
    for (const text of ['43,2', '43.2149']) assert.equal(splitCoordinatesPair(text), null);
  });

  it('opens on the map only when it is whole', () => {
    assert.match(pointOnMap({ lat: '43,2', lon: '76.9' }) ?? '', /query=43\.2,76\.9$/);
    assert.match(pointOnMap({ lat: '0', lon: '0' }) ?? '', /query=0,0$/);
    for (const point of [{ lat: '', lon: '' }, { lat: '43.2', lon: '' }, { lat: '143', lon: '76.9' }]) assert.equal(pointOnMap(point), null);
  });
});

describe('texts about offices', () => {
  it('name the business centre once, whatever its name is', () => {
    for (const name of ['БЦ «Самал»', 'бц Самал', 'Бизнес-центр «Самал»']) assert.equal(officeTitle(` ${name} `), name);
    assert.equal(officeTitle('Venus'), 'БЦ «Venus»');
    assert.equal(officeTitle('БЦентр'), 'БЦ «БЦентр»');
    assert.equal(officeAddress(OFFICE), 'Алматы, ул. Садовая, 7');
    assert.equal(officeAddress({ city: 'Алматы', address: null }), 'Алматы');
  });

  it('tell what the archive and the restoration will change', () => {
    assert.match(archiveConsequences(usage(3, 3)), /История сохранится\. Освободится одно место\.$/);
    assert.match(archiveConsequences(usage(5, null)), /История сохранится\.$/);
    const next = (active: number, limit: number | null) => restoreConsequences(usage(active, limit)).split('настройками.')[1].trim();
    assert.deepEqual(
      [next(2, 3), next(0, 3), next(10, 30), next(20, 30), next(5, null)],
      ['Будут подключены 3 из 3 БЦ.', 'Будет подключён 1 из 3 БЦ.', 'Будут подключены 11 из 30 БЦ.', 'Будет подключён 21 из 30 БЦ.', ''],
    );
    assert.equal(
      placeTaken('Самал', 'Достигнут лимит БЦ. Обратитесь к представителю Workflow'),
      'Свободное место уже занято. БЦ «Самал» остался в архиве. Достигнут лимит БЦ. Обратитесь к представителю Workflow.',
    );
    assert.equal(asSentence('Готово.'), 'Готово.');
  });
});

describe('offices API', () => {
  it('loads both lists and the places together, and one failure is a failure', async () => {
    const refusal = { code: 'OFFICE_LIMIT_REACHED', message: 'Достигнут лимит БЦ' };
    const answers = {
      '/offices': { ok: true, data: [OFFICE] },
      '/offices?status=archived': { ok: true, data: [{ ...OFFICE, id: 8, archived_at: '2026-12-23T10:00:00Z' }] },
      '/organizations/current': { ok: true, data: { id: 2, name: 'Астана Парк', status: 'active', usage: usage(1, 1), office_refusal: refusal } },
    };
    const board = await createOfficesApi(transportWith(answers).transport).board();
    assert.ok(board.ok);
    assert.deepEqual([board.data.active.map(({ id }) => id), board.data.archived.map(({ id }) => id), board.data.usage, board.data.refusal], [[7], [8], usage(1, 1), refusal]);
    for (const path of Object.keys(answers)) {
      const failure = { ok: false, status: 500, error: 'Сбой' };
      assert.deepEqual(await createOfficesApi(transportWith({ ...answers, [path]: failure }).transport).board(), failure, path);
    }
  });

  it('archives and restores instead of deleting', async () => {
    const { calls, transport } = transportWith();
    const api = createOfficesApi(transport);
    await api.create({ ...NEW, name: 'Орбита' });
    await api.change(7, { floor: null });
    await api.archive(7);
    await api.restore(7);
    assert.deepEqual(calls, [
      ['/offices', { method: 'POST', body: { ...NEW, name: 'Орбита' } }],
      ['/offices/7', { method: 'PUT', body: { floor: null } }],
      ['/offices/7/archive', { method: 'POST' }],
      ['/offices/7/restore', { method: 'POST' }],
    ]);
  });
});

describe('meeting rooms of an office', () => {
  const ROOM = { id: 4, name: 'Алатау', floor: 0, capacity: 21, equipment: ['ТВ'] };

  it('need a name, a floor and a capacity', () => {
    const form = roomForm();
    assert.deepEqual(parseForm(form, initialFields(form)), {
      errors: { name: 'Укажите название', floor: 'Укажите целое число от 0', capacity: 'Укажите целое число от 1' },
    });
    assert.deepEqual(parseForm(form, { name: ' Алатау ', floor: '0', capacity: '8' }), { value: { name: 'Алатау', floor: 0, capacity: 8 } });
    assert.deepEqual(parseForm(form, { name: 'Алатау', floor: '-1', capacity: '0' }), {
      errors: { floor: 'Укажите целое число от 0', capacity: 'Укажите целое число от 1' },
    });
  });

  it('open with their own values', () => {
    assert.deepEqual(initialFields(roomForm(ROOM)), { name: 'Алатау', floor: '0', capacity: '21' });
    assert.deepEqual(initialFields(roomForm({ ...ROOM, floor: null, capacity: null })), { name: 'Алатау', floor: '0', capacity: '1' });
    assert.equal(roomPlace(ROOM), 'Этаж 0 · до 21 человека');
    assert.equal(roomPlace({ floor: 3, capacity: 11 }), 'Этаж 3 · до 11 человек');
    assert.equal(roomPlace({ floor: null, capacity: null }), 'Этаж 0');
  });

  it('do not invite to add the same room twice after a lost answer', () => {
    const lost = { ok: false, error: 'Нет соединения' } as const;
    assert.match(formProblem(roomForm(), lost).message, /могла уже добавиться/);
    assert.match(formProblem(roomForm(ROOM), lost).message, /Повторите попытку/);
  });

  it('are saved in their office', async () => {
    const { calls, transport } = transportWith();
    const api = createRoomsApi(transport);
    const draft = { name: 'Алатау', floor: 3, capacity: 8, equipment: ['ТВ'] };
    await api.list(7);
    await api.create(7, draft);
    await api.change(4, draft);
    await api.remove(4);
    assert.deepEqual(calls, [
      ['/offices/7/rooms', {}],
      ['/meeting-rooms', { method: 'POST', body: { ...draft, office_id: 7 } }],
      ['/meeting-rooms/4', { method: 'PUT', body: draft }],
      ['/meeting-rooms/4', { method: 'DELETE' }],
    ]);
  });
});
