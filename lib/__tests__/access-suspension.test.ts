import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { suspensionOf } from '../access-suspension';

const answer = {
  code: 'ORGANIZATION_BLOCKED',
  message: 'Организация заблокирована. Обратитесь к представителю Workflow.',
  details: { organization_name: 'Астана Парк', role: 'admin-worker' },
};

describe('access suspension', () => {
  it('reads whose access is suspended from the refusal', () => {
    assert.deepEqual(suspensionOf(answer), { organizationName: 'Астана Парк', role: 'admin-worker', message: answer.message });
  });

  it('still explains the refusal when the answer has no details', () => {
    assert.deepEqual(suspensionOf({ code: 'ORGANIZATION_BLOCKED' }), { organizationName: '', role: '', message: answer.message });
  });

  it('takes no other refusal for a suspension', () => {
    for (const other of [null, undefined, '', 'ORGANIZATION_BLOCKED', { code: 'SESSION_INVALID' }, { ...answer, code: 'ACCOUNT_CLOSED' }]) {
      assert.equal(suspensionOf(other), null);
    }
  });
});
