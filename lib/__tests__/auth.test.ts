import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { AccessSuspendedError, loginWithPhone, resetPassword } from '../auth';

const realFetch = globalThis.fetch;
const answer = (status: number, body: unknown) => {
  globalThis.fetch = async () => new Response(JSON.stringify(body), { status });
};

const blocked = {
  code: 'ORGANIZATION_BLOCKED',
  message: 'Организация заблокирована. Обратитесь к представителю Workflow.',
  details: { organization_name: 'Астана Парк', role: 'client' },
};

describe('refused sign-in', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('is told apart when the organization is blocked: at sign-in and at password reset', async () => {
    answer(403, blocked);
    for (const attempt of [() => loginWithPhone('+7 700 000 00 02', 'secret'), () => resetPassword('+7 700 000 00 02', '111111', 'secret')]) {
      await assert.rejects(attempt, (error) => {
        assert.ok(error instanceof AccessSuspendedError);
        assert.deepEqual(error.suspension, { organizationName: 'Астана Парк', role: 'client', message: blocked.message });
        return true;
      });
    }
  });

  it('keeps the reason given by the service in every other case', async () => {
    answer(401, { message: 'Неверный номер телефона или пароль' });
    await assert.rejects(loginWithPhone('+7', 'x'), { message: 'Неверный номер телефона или пароль' });
    answer(400, { message: 'Validation error', details: [{ message: 'Укажите телефон' }] });
    await assert.rejects(loginWithPhone('', 'x'), { message: 'Укажите телефон' });
    answer(502, null);
    await assert.rejects(resetPassword('+7', '1', 'x'), { message: 'Ошибка при сбросе пароля' });
  });
});
