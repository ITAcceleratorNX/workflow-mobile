import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { newPasswordProblem } from '../new-password';

describe('new password', () => {
  it('names the first thing to fix, and nothing when it can be saved', () => {
    assert.equal(newPasswordProblem('', ''), 'Пароль должен содержать минимум 6 символов');
    assert.equal(newPasswordProblem('12345', '12345'), 'Пароль должен содержать минимум 6 символов');
    assert.equal(newPasswordProblem('123456', '1234567'), 'Пароли не совпадают');
    assert.equal(newPasswordProblem('123456', '123456'), null);
  });
});
