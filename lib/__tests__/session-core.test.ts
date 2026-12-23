import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createSession, isSessionToken, tokenExpiresAt, type SessionTokens } from '../session-core';

const NOW = 1_800_000_000_000;

/** JWT без подписи: клиент читает только exp и sid. */
function jwt(claims: Record<string, unknown>): string {
  const part = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
  return `${part({ alg: 'HS256' })}.${part(claims)}.sig`;
}

const sessionToken = (sid: number, minutesLeft: number) => jwt({ id: 1, sid, exp: (NOW + minutesLeft * 60_000) / 1000 });

function setup(initial: { token: string | null; refreshToken: string | null }, respond: (url: string, init: RequestInit) => Response | Promise<Response>) {
  let state = { ...initial };
  const calls: { url: string; body: unknown; auth?: string }[] = [];
  let ended = 0;
  let endedWith: unknown;
  let passwordChanges = 0;
  const session = createSession({
    apiBaseUrl: 'https://api.test',
    now: () => NOW,
    store: {
      read: () => state,
      save: (tokens: SessionTokens) => {
        state = { ...tokens };
      },
      end: (answer) => {
        ended += 1;
        endedWith = answer;
        state = { token: null, refreshToken: null };
      },
      requirePasswordChange: () => {
        passwordChanges += 1;
      },
    },
    fetch: async (url, init) => {
      const headers = init.headers as Record<string, string>;
      calls.push({ url, body: JSON.parse(String(init.body)), auth: headers.Authorization });
      return respond(url, init);
    },
  });
  return {
    session,
    calls,
    state: () => state,
    ended: () => ended,
    endedWith: () => endedWith,
    passwordChanges: () => passwordChanges,
    set: (next: typeof state) => (state = next),
  };
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe('session tokens', () => {
  it('reads the expiry and the session of a JWT, and nothing from other strings', () => {
    assert.equal(tokenExpiresAt(sessionToken(7, 10)), NOW + 10 * 60_000);
    assert.equal(isSessionToken(sessionToken(7, 10)), true);
    assert.equal(isSessionToken(jwt({ id: 1, exp: 1 })), false);
    for (const token of ['guest-demo', '', 'a.b.c']) {
      assert.equal(tokenExpiresAt(token), null);
      assert.equal(isSessionToken(token), false);
    }
  });
});

describe('session renewal', () => {
  it('keeps a fresh token without asking the server', async () => {
    const token = sessionToken(1, 10);
    const t = setup({ token, refreshToken: 'r1' }, () => assert.fail('no request expected'));
    assert.equal(await t.session.accessToken(), token);
  });

  it('renews a token that is about to expire and stores the new pair', async () => {
    const renewed = sessionToken(1, 15);
    const t = setup({ token: sessionToken(1, 0.5), refreshToken: 'r1' }, () => json(200, { token: renewed, refresh_token: 'r2' }));
    assert.equal(await t.session.accessToken(), renewed);
    assert.deepEqual(t.calls.map((c) => [c.url, c.body]), [['https://api.test/auth/refresh', { refresh_token: 'r1' }]]);
    assert.deepEqual(t.state(), { token: renewed, refreshToken: 'r2' });
  });

  it('sends one renewal for many requests that got 401 at once', async () => {
    const old = sessionToken(1, -1);
    const renewed = sessionToken(1, 15);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const t = setup({ token: old, refreshToken: 'r1' }, async () => {
      await gate;
      return json(200, { token: renewed, refresh_token: 'r2' });
    });
    const waiting = Promise.all([1, 2, 3].map(() => t.session.afterUnauthorized(old)));
    release();
    for (const result of await waiting) assert.deepEqual(result, { token: renewed, ended: false });
    assert.equal(t.calls.length, 1);
  });

  it('retries with the token another request already renewed', async () => {
    const renewed = sessionToken(1, 15);
    const t = setup({ token: renewed, refreshToken: 'r2' }, () => assert.fail('no request expected'));
    assert.deepEqual(await t.session.afterUnauthorized(sessionToken(1, -1)), { token: renewed, ended: false });
  });

  it('signs the user out when the server ended the session', async () => {
    const t = setup({ token: sessionToken(1, -1), refreshToken: 'r1' }, () => json(401, { code: 'SESSION_INVALID' }));
    assert.deepEqual(await t.session.afterUnauthorized(t.state().token!), { token: null, ended: true });
    assert.equal(t.ended(), 1);
    assert.equal(await t.session.accessToken(), null);
  });

  it('passes on why the server ended the session, so a blocked organization is not a plain sign-out', async () => {
    const refusal = { code: 'ORGANIZATION_BLOCKED', details: { organization_name: 'Астана Парк', role: 'client' } };
    const t = setup({ token: sessionToken(1, -1), refreshToken: 'r1' }, () => json(401, refusal));
    await t.session.accessToken();
    assert.deepEqual(t.endedWith(), refusal);

    const wordless = setup({ token: sessionToken(1, -1), refreshToken: 'r1' }, () => new Response('', { status: 401 }));
    await wordless.session.accessToken();
    assert.deepEqual([wordless.ended(), wordless.endedWith()], [1, null]);
  });

  it('keeps the user signed in while the network or the server is down', async () => {
    const token = sessionToken(1, 0.5);
    for (const respond of [() => Promise.reject(new TypeError('Network request failed')), () => json(503, {})]) {
      const t = setup({ token, refreshToken: 'r1' }, respond);
      assert.equal(await t.session.accessToken(), token);
      assert.deepEqual(await t.session.afterUnauthorized(token), { token: null, ended: false });
      assert.equal(t.ended(), 0);
      assert.deepEqual(t.state(), { token, refreshToken: 'r1' });
    }
  });

  it('does not bring back a user who signed out while the renewal was in flight', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const t = setup({ token: sessionToken(1, 0.5), refreshToken: 'r1' }, async () => {
      await gate;
      return json(200, { token: sessionToken(1, 15), refresh_token: 'r2' });
    });
    const pending = t.session.accessToken();
    t.set({ token: null, refreshToken: null });
    release();
    assert.equal(await pending, null);
    assert.deepEqual(t.state(), { token: null, refreshToken: null });
  });

  it('moves a sign-in from before sessions to a session using its old token', async () => {
    const legacy = jwt({ id: 1, exp: (NOW + 60 * 60_000) / 1000 });
    const renewed = sessionToken(9, 15);
    const t = setup({ token: legacy, refreshToken: null }, () => json(200, { token: renewed, refresh_token: 'r1' }));
    assert.equal(await t.session.accessToken(), renewed);
    assert.deepEqual(t.calls, [{ url: 'https://api.test/auth/session', body: {}, auth: `Bearer ${legacy}` }]);
    assert.deepEqual(t.state(), { token: renewed, refreshToken: 'r1' });
  });

  it('does not ask again with every request while the server cannot renew', async () => {
    const legacy = jwt({ id: 1, exp: (NOW + 60 * 60_000) / 1000 });
    const t = setup({ token: legacy, refreshToken: null }, () => json(404, {}));
    assert.equal(await t.session.accessToken(), legacy);
    assert.equal(await t.session.accessToken(), legacy);
    assert.equal(t.calls.length, 1);
  });

  it('ends the session on the server at sign-out, and signs out even offline', async () => {
    const t = setup({ token: null, refreshToken: null }, () => json(200, {}));
    await t.session.signOutOnServer('r1');
    assert.deepEqual(t.calls.map((c) => [c.url, c.body]), [['https://api.test/auth/logout', { refresh_token: 'r1' }]]);
    const offline = setup({ token: null, refreshToken: null }, () => Promise.reject(new TypeError('offline')));
    await offline.session.signOutOnServer('r1');
  });
});

describe('requests to the API', () => {
  const API = 'https://api.test/offices';
  const old = sessionToken(1, 10);
  const renewed = sessionToken(1, 15);

  /** Сервис: `answers` — ответы на запросы экрана по порядку, продление сессии всегда удаётся. */
  function client(answers: (() => Response)[], options: { organization?: () => string; renewal?: () => Response } = {}) {
    let state: { token: string | null; refreshToken: string | null } = { token: old, refreshToken: 'r1' };
    const sent: Record<string, string>[] = [];
    let passwordChanges = 0;
    const session = createSession({
      apiBaseUrl: 'https://api.test',
      now: () => NOW,
      requestHeaders: () => (options.organization ? { 'X-Organization-Id': options.organization() } : ({} as Record<string, string>)),
      store: {
        read: () => state,
        save: (tokens) => (state = { ...tokens }),
        end: () => (state = { token: null, refreshToken: null }),
        requirePasswordChange: () => (passwordChanges += 1),
      },
      fetch: async (url, init) => {
        if (url !== API) return options.renewal?.() ?? json(200, { token: renewed, refresh_token: 'r2' });
        sent.push(init.headers as Record<string, string>);
        return answers.shift()!();
      },
    });
    return { session, sent, passwordChanges: () => passwordChanges, set: (next: typeof state) => (state = next) };
  }

  it('names the chosen organization next to the token and keeps the headers of the request', async () => {
    const t = client([() => json(200, [])], { organization: () => '7' });
    await t.session.send(API, { headers: { Accept: 'application/json' } }, old);
    assert.deepEqual(t.sent, [{ Accept: 'application/json', 'X-Organization-Id': '7', Authorization: `Bearer ${old}` }]);
  });

  it('repeats a request once with the renewed token, in the organization it was made for', async () => {
    let organization = '7';
    const t = client(
      [
        () => {
          organization = '8';
          return json(401, {});
        },
        () => json(401, {}),
      ],
      { organization: () => organization }
    );
    assert.equal((await t.session.send(API, {}, old)).status, 401);
    assert.deepEqual(t.sent.map((headers) => [headers['X-Organization-Id'], headers.Authorization]), [
      ['7', `Bearer ${old}`],
      ['7', `Bearer ${renewed}`],
    ]);
  });

  it('returns the 401 when the session is over and fails like a lost connection when it cannot be renewed', async () => {
    const over = client([() => json(401, { message: 'x' })], { renewal: () => json(401, {}) });
    assert.equal((await over.session.send(API, {}, old)).status, 401);
    const offline = client([() => json(401, {})], { renewal: () => json(503, {}) });
    await assert.rejects(offline.session.send(API, {}, old), /Не удалось продлить сессию/);
  });

  it('sends a request without a sign-in as it is', async () => {
    const t = client([() => json(401, {})]);
    assert.equal((await t.session.send(API, {}, null)).status, 401);
    assert.deepEqual(t.sent, [{}]);
  });

  it('asks for a new password when the service refuses the temporary one, and leaves the answer readable', async () => {
    const refusal = { code: 'PASSWORD_CHANGE_REQUIRED', message: 'Сначала смените временный пароль.' };
    const t = client([() => json(403, refusal), () => json(403, { code: 'FORBIDDEN' }), () => new Response('', { status: 403 })]);
    const res = await t.session.send(API, {}, old);
    assert.deepEqual([t.passwordChanges(), await res.json()], [1, refusal]);
    await t.session.send(API, {}, old);
    await t.session.send(API, {}, old);
    assert.equal(t.passwordChanges(), 1, 'Other refusals say nothing about the password');
  });

  it('ignores that refusal once the password has been changed', async () => {
    const t = client([
      () => {
        t.set({ token: renewed, refreshToken: 'r1' });
        return json(403, { code: 'PASSWORD_CHANGE_REQUIRED' });
      },
    ]);
    await t.session.send(API, {}, old);
    assert.equal(t.passwordChanges(), 0);
  });
});
