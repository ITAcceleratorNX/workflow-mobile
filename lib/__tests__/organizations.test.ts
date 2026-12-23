import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ApiRequestInit, ApiTransport } from '../api-transport';
import { createOrganizationsApi } from '../organizations/api';
import { appointmentNotice } from '../organizations/card';
import { initialFields, employeeForm, formProblem, newAdministratorForm, newOrganizationForm, parseForm, refusalText } from '../organizations/form';
import { administratorsLabel, filterOrganizations, NO_FILTER, officesLabel, registryTotals, usageLabel, type RegistryFilter } from '../organizations/registry';
import type { AppointedAdministrator, OrganizationAdmin, OrganizationAdminContact, OrganizationSummary } from '../organizations/types';
import { routeId } from '../route-id';

const usage = (active: number, limit: number | null) => ({ active, limit, unlimited: limit === null, available: limit === null ? null : limit - active });
const admin = (full_name: string) => ({ id: 1, full_name }) as OrganizationAdmin;
const organization = (fields: object) => fields as OrganizationSummary;
const PLATFORM = organization({ id: 1, name: 'TMK Limited', status: 'active', usage: usage(5, null), users_count: 248, admins: [admin('Алия Омарова'), admin('Илья Орлов'), admin('Мария Ким')] });
const PARK = organization({ id: 2, name: 'Астана Парк', status: 'active', usage: usage(2, 3), users_count: 54, admins: [admin('Алексей Садыков')] });
const ALATAU = organization({ id: 3, name: 'Алатау Девелопмент', status: 'blocked', usage: usage(1, 3), users_count: 28, admins: [] });
const ALL = [PLATFORM, PARK, ALATAU];

describe('organizations registry', () => {
  it('counts the whole platform, the blocked organizations included', () => {
    assert.deepEqual(registryTotals(ALL), { all: 3, active: 2, offices: 8, users: 330 });
    assert.deepEqual(registryTotals([]), { all: 0, active: 0, offices: 0, users: 0 });
  });

  it('finds organizations by the words of the name and by the status', () => {
    const found = (filter: Partial<RegistryFilter>) => filterOrganizations(ALL, { ...NO_FILTER, ...filter }).map(({ id }) => id);
    assert.deepEqual(found({}), [1, 2, 3]);
    assert.deepEqual(found({ query: ' парк  астана ' }), [2]);
    assert.deepEqual(found({ status: 'blocked' }), [3]);
    assert.deepEqual(found({ query: 'парк', status: 'blocked' }), []);
  });

  it('describes the limit and the administrators', () => {
    assert.deepEqual(ALL.map((item) => usageLabel(item.usage)), ['5 БЦ · Без лимита', '2 из 3', '1 из 3']);
    assert.deepEqual(ALL.map((item) => officesLabel(item.usage)), ['5 БЦ · Без лимита', '2 из 3 БЦ', '1 из 3 БЦ']);
    assert.deepEqual(ALL.map(({ admins }) => administratorsLabel(admins)), ['3 Администратора', 'А. Садыков', 'Администратор не назначен']);
    const several = (count: number) => administratorsLabel(Array.from({ length: count }, () => admin('Мария Ким')));
    assert.deepEqual([5, 11, 21, 22].map(several), ['5 Администраторов', '11 Администраторов', '21 Администратор', '22 Администратора']);
  });
});

describe('organization forms', () => {
  const FIELDS = { name: ' Астана Парк ', admin_full_name: 'Алексей Садыков', admin_phone: '+7 700 000 00 23', office_limit: ' 3 ' };

  it('send the limit as a number and the texts without spaces around', () => {
    assert.deepEqual(parseForm(newOrganizationForm, FIELDS), {
      value: { name: 'Астана Парк', admin_full_name: 'Алексей Садыков', admin_phone: '+7 700 000 00 23', office_limit: 3 },
    });
  });

  it('ask for every field that is empty or wrong', () => {
    assert.deepEqual(parseForm(newOrganizationForm, initialFields(newOrganizationForm)), {
      errors: {
        name: 'Укажите название организации',
        admin_full_name: 'Укажите ФИО Администратора',
        admin_phone: 'Укажите телефон',
        office_limit: 'Укажите целое число от 1',
      },
    });
    for (const office_limit of ['0', '-1', '1.5', '3 БЦ', '1234567890']) {
      assert.deepEqual(parseForm(newOrganizationForm, { ...FIELDS, office_limit }), { errors: { office_limit: 'Укажите целое число от 1' } }, office_limit);
    }
    assert.deepEqual(parseForm(newOrganizationForm, { ...FIELDS, admin_phone: '+7 700' }), { errors: { admin_phone: 'Укажите номер полностью: +7 XXX XXX XX XX' } });
    assert.deepEqual(parseForm(newOrganizationForm, { ...FIELDS, name: 'Я'.repeat(256) }), { errors: { name: 'Не длиннее 255 символов' } });
  });

  it('show a refusal next to its field, and anything else as one message', () => {
    const failure = (fields: object) => formProblem(newOrganizationForm, { ok: false, error: 'Причина', ...fields });
    const notCreated = 'Не удалось создать организацию. Данные сохранены в форме. Повторите попытку.';

    assert.deepEqual(failure({ status: 409, code: 'PHONE_UNAVAILABLE' }), { errors: { admin_phone: 'Причина' }, message: '' });
    assert.deepEqual(failure({
      status: 400,
      details: [{ field: 'name', message: 'Первая' }, { field: 'name', message: 'Вторая' }, { field: 'slug', message: 'Чужое поле' }],
    }), { errors: { name: 'Первая' }, message: '' });
    assert.deepEqual(failure({ status: 409, code: 'IDEMPOTENCY_CONFLICT' }), { errors: {}, message: 'Причина' });
    assert.deepEqual(failure({ status: 500 }), { errors: {}, message: notCreated });
    assert.deepEqual(failure({}), { errors: {}, message: notCreated });
  });

  it('appoint an employee by the number or a new person by the name and the phone', () => {
    assert.deepEqual(parseForm(employeeForm, { user_id: '' }), { errors: { user_id: 'Выберите сотрудника' } });
    assert.deepEqual(parseForm(employeeForm, { user_id: '7' }), { value: { user_id: 7 } });
    assert.deepEqual(parseForm(newAdministratorForm, initialFields(newAdministratorForm)), {
      errors: { full_name: 'Укажите ФИО Администратора', phone: 'Укажите телефон' },
    });
    assert.deepEqual(parseForm(newAdministratorForm, { full_name: ' София Белова ', phone: '+7 700 000 00 42' }), {
      value: { full_name: 'София Белова', phone: '+7 700 000 00 42' },
    });
  });

  it('tell a refusal, a failure of the server and a lost answer apart', () => {
    const problem = (failure: object) => formProblem(newAdministratorForm, { ok: false, error: 'Причина', ...failure });
    assert.deepEqual(problem({ status: 409, code: 'PHONE_UNAVAILABLE' }), { errors: { phone: 'Причина' }, message: '' });
    assert.deepEqual(problem({ status: 400 }), { errors: {}, message: 'Причина' });
    assert.match(problem({ status: 500 }).message, /остался доступ/);
    // Без ответа неизвестно, у кого доступ: обещать, что он остался прежним, нельзя.
    assert.doesNotMatch(problem({}).message, /остался доступ/);
    assert.equal(refusalText({ ok: false, error: 'Нет соединения' }, { failed: 'Не удалось' }), 'Не удалось');
  });
});

describe('organization card', () => {
  it('names the new administrator and says why there is no password for a new person', () => {
    const card = (fields: Partial<OrganizationAdminContact>, temporary_password?: string) => ({
      ...PARK, admins: [{ ...admin('София Белова'), must_change_password: false, ...fields }], ...(temporary_password && { temporary_password }),
    }) as unknown as AppointedAdministrator;
    const appointed = 'София Белова — новый Администратор организации «Астана Парк».';
    assert.equal(appointmentNotice(card({}), false), appointed);
    assert.equal(appointmentNotice(card({ must_change_password: true }, 'secret'), true), appointed);
    assert.match(appointmentNotice(card({ must_change_password: true }), true), /выдайте новый/);
    assert.match(appointmentNotice(card({}), true), /пароль остался прежним/);
  });

  it('is opened only by a record number', () => {
    assert.equal(routeId('7'), 7);
    for (const other of ['current', '0', '-1', '7x', '', ['7'], null, undefined]) assert.equal(routeId(other), null, String(other));
  });
});

describe('organizations api', () => {
  it('calls the service for every action', async () => {
    const calls: unknown[] = [];
    const transport = (async (path: string, init: ApiRequestInit = {}) => {
      calls.push([init.method ?? 'GET', path, init.body ?? init.params, init.headers]);
      return { ok: true, data: null };
    }) as ApiTransport;
    const api = createOrganizationsApi(transport);
    const created = { name: 'Астана Парк', admin_full_name: 'Алексей Садыков', admin_phone: '+7 700 000 00 23', office_limit: 3 };
    await api.list();
    await api.card(7);
    await api.current();
    // Ключ формы идёт с каждой попыткой: повтор не создаст вторую организацию.
    await api.create(created, 'form-key');
    await api.candidates(7, '');
    await api.candidates(7, 'ким');
    await api.replaceAdministrator(7, { user_id: 3 });
    await api.issuePassword(7);
    await api.select(7);
    await api.openPanel(7);
    await api.closePanel(7);
    assert.deepEqual(calls, [
      ['GET', '/organizations', undefined, undefined],
      ['GET', '/organizations/7', undefined, undefined],
      ['GET', '/organizations/current', undefined, undefined],
      ['POST', '/organizations', created, { 'Idempotency-Key': 'form-key' }],
      ['GET', '/organizations/7/admin/candidates', undefined, undefined],
      ['GET', '/organizations/7/admin/candidates', { q: 'ким' }, undefined],
      ['PUT', '/organizations/7/admin', { user_id: 3 }, undefined],
      ['POST', '/organizations/7/admin/temporary-password', undefined, undefined],
      ['POST', '/organizations/7/select', undefined, undefined],
      ['POST', '/organizations/7/panel/open', undefined, undefined],
      ['POST', '/organizations/7/panel/close', undefined, undefined],
    ]);
  });
});
